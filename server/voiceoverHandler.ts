import { Type } from '@google/genai';
import {
  formatGeminiError,
  GEMINI_MODEL_NAME,
  GEMINI_TTS_FALLBACK_MODEL_NAME,
  GEMINI_TTS_MODEL_NAME,
  generateWithRetry,
  getGeminiClient,
  getGeminiTtsClient,
  isModelInQuotaCooldown,
  isQuotaExceededError,
  isTransientGeminiError,
  logGeminiHandlerError,
  markModelQuotaExhausted,
  parseModelJson,
} from './geminiService.ts';
import type { HandlerResult } from './handlers.ts';

type VoiceoverLanguage = 'ur';
type VoiceoverVoicePreset = 'Charon' | 'Fenrir';

const VALID_MALE_URDU_VOICES = new Set<VoiceoverVoicePreset>(['Charon', 'Fenrir']);
const SCENES_PER_TTS_BATCH = 8;

interface InputScene {
  sceneNumber: number;
  title?: string;
  captionText: string;
  captionLines?: string[];
  urduCaptionText?: string;
  attribution?: string;
  urduAttribution?: string;
}

interface SpokenLineTiming {
  lineIndex: number;
  text: string;
  spokenText: string;
  startSec: number;
  endSec: number;
}

interface GeneratedSceneVoiceover {
  sceneNumber: number;
  language: VoiceoverLanguage;
  voiceName: VoiceoverVoicePreset;
  audioBase64: string;
  mimeType: 'audio/wav';
  durationSec: number;
  lines: SpokenLineTiming[];
}

interface ParsedWavPcm {
  pcmData: Buffer;
  sampleRate: number;
  numChannels: number;
  bitsPerSample: number;
  byteRate: number;
  durationSec: number;
}

/**
 * Requires genuine Urdu script letters without Devanagari characters so Hindi sentences
 * containing a single honorific ligature (like ﷺ) are always properly translated to pure Urdu.
 */
function hasUrduArabic(text: string): boolean {
  if (/[\u0900-\u097F]/.test(text)) return false;
  const urduLetters = text.match(/[\u0621-\u064A\u0671-\u06D3]/g);
  return Boolean(urduLetters && urduLetters.length >= 6);
}

function parseWavToPcm(wavBuffer: Buffer): ParsedWavPcm {
  let sampleRate = 24000;
  let numChannels = 1;
  let bitsPerSample = 16;
  let byteRate = 48000;

  if (wavBuffer.length < 44) {
    return {
      pcmData: Buffer.alloc(0),
      sampleRate,
      numChannels,
      bitsPerSample,
      byteRate,
      durationSec: 0,
    };
  }

  const riff = wavBuffer.subarray(0, 4).toString('ascii');
  const wave = wavBuffer.subarray(8, 12).toString('ascii');
  if (riff !== 'RIFF' || wave !== 'WAVE') {
    const durationSec = Math.max(0.4, wavBuffer.length / byteRate);
    return {
      pcmData: wavBuffer,
      sampleRate,
      numChannels,
      bitsPerSample,
      byteRate,
      durationSec,
    };
  }

  let pcmData = wavBuffer.subarray(44);
  let offset = 12;

  while (offset + 8 <= wavBuffer.length) {
    const chunkId = wavBuffer.subarray(offset, offset + 4).toString('ascii');
    const chunkSize = wavBuffer.readUInt32LE(offset + 4);
    const dataStart = offset + 8;

    if (chunkId === 'fmt ' && chunkSize >= 16 && dataStart + 16 <= wavBuffer.length) {
      const parsedChannels = wavBuffer.readUInt16LE(dataStart + 2);
      const parsedRate = wavBuffer.readUInt32LE(dataStart + 4);
      const parsedByteRate = wavBuffer.readUInt32LE(dataStart + 8);
      const parsedBits = wavBuffer.readUInt16LE(dataStart + 14);
      if (parsedChannels > 0) numChannels = parsedChannels;
      if (parsedRate > 0) sampleRate = parsedRate;
      if (parsedBits > 0) bitsPerSample = parsedBits;
      if (parsedByteRate > 0) {
        byteRate = parsedByteRate;
      } else {
        byteRate = sampleRate * numChannels * (bitsPerSample / 8);
      }
    } else if (chunkId === 'data') {
      const safeSize = Math.min(chunkSize, Math.max(0, wavBuffer.length - dataStart));
      pcmData = wavBuffer.subarray(dataStart, dataStart + safeSize);
      break;
    }

    offset = dataStart + chunkSize + (chunkSize % 2);
  }

  const durationSec = Math.max(0.4, Number((pcmData.length / Math.max(1, byteRate)).toFixed(3)));
  return {
    pcmData,
    sampleRate,
    numChannels,
    bitsPerSample,
    byteRate,
    durationSec,
  };
}

function encodePcmSliceToWav(
  pcmSlice: Buffer,
  sampleRate: number,
  numChannels: number,
  bitsPerSample: number
): Buffer {
  const blockAlign = numChannels * (bitsPerSample / 8);
  const byteRate = sampleRate * blockAlign;
  const totalPcmBytes = pcmSlice.length;

  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + totalPcmBytes, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(totalPcmBytes, 40);

  return Buffer.concat([header, pcmSlice], 44 + totalPcmBytes);
}

/**
 * Splits an Urdu scene caption into 2–3 short, natural, meaningful spoken Urdu lines
 * suitable for synchronized Urdu subtitle highlighting.
 */
function splitUrduIntoMeaningfulLines(rawUrduText: string): string[] {
  const cleaned = rawUrduText.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];

  const rawClauses = cleaned
    .split(/(?<=[۔؛،؟!—])\s+/u)
    .map((s) => s.trim())
    .filter(Boolean);

  const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;

  const merged: string[] = [];
  for (const clause of rawClauses) {
    if (merged.length > 0 && (clause.length < 16 || wordCount(clause) <= 2)) {
      merged[merged.length - 1] = `${merged[merged.length - 1]} ${clause}`.trim();
    } else if (
      merged.length > 0 &&
      (merged[merged.length - 1].length < 16 || wordCount(merged[merged.length - 1]) <= 2)
    ) {
      merged[merged.length - 1] = `${merged[merged.length - 1]} ${clause}`.trim();
    } else {
      merged.push(clause);
    }
  }

  const splitEvenlyByChars = (sentence: string): [string, string] => {
    const words = sentence.split(/\s+/).filter(Boolean);
    const targetLen = sentence.length / 2;
    let acc = 0;
    let splitIdx = Math.max(2, Math.floor(words.length / 2));
    let bestDiff = Infinity;
    for (let i = 2; i <= words.length - 2; i++) {
      acc += words[i - 1].length + 1;
      const diff = Math.abs(acc - targetLen);
      if (diff < bestDiff) {
        bestDiff = diff;
        splitIdx = i;
      }
    }
    return [
      words.slice(0, splitIdx).join(' ').trim(),
      words.slice(splitIdx).join(' ').trim(),
    ];
  };

  if (merged.length === 1) {
    const words = merged[0].split(/\s+/).filter(Boolean);
    if (words.length >= 7) {
      return splitEvenlyByChars(merged[0]).filter(Boolean);
    }
    return merged;
  }

  // If we have 2 lines and one is overly long (>56 chars & >=8 words), balance into up to 3 crisp lines
  if (merged.length === 2) {
    const expanded: string[] = [];
    for (const part of merged) {
      if (part.length > 56 && wordCount(part) >= 8 && expanded.length < 2) {
        expanded.push(...splitEvenlyByChars(part));
      } else {
        expanded.push(part);
      }
    }
    return expanded.slice(0, 3);
  }

  if (merged.length <= 3) {
    return merged;
  }

  const out: string[] = [];
  const perBucket = Math.ceil(merged.length / 3);
  for (let i = 0; i < merged.length; i += perBucket) {
    out.push(merged.slice(i, i + perBucket).join(' ').trim());
  }
  return out.slice(0, 3);
}

function normalizeUrduLineEnding(line: string): string {
  const trimmed = line.trim();
  if (!trimmed) return '';
  if (/[۔؟!]$/.test(trimmed)) return trimmed;
  return `${trimmed}۔`;
}

/**
 * Computes smoothed 20ms normalized RMS energy envelope over a 16-bit PCM buffer
 * to find genuine acoustic silence/breath valleys between spoken Urdu sentences & scenes.
 */
function computeSmoothedRmsEnvelope(parsedWav: ParsedWavPcm): {
  smoothed: Float32Array;
  windowSec: number;
} {
  const pcm = parsedWav.pcmData;
  const bytesPerSample = Math.max(2, Math.floor(parsedWav.bitsPerSample / 8));
  const stepSamples = Math.max(160, Math.round(parsedWav.sampleRate * 0.02));
  const frameBytes = stepSamples * parsedWav.numChannels * bytesPerSample;
  const windowCount = frameBytes > 0 ? Math.floor(pcm.length / frameBytes) : 0;

  if (windowCount < 10 || parsedWav.bitsPerSample !== 16) {
    return { smoothed: new Float32Array(0), windowSec: 0.02 };
  }

  const rmsValues = new Float32Array(windowCount);
  let maxRms = 1e-6;
  for (let w = 0; w < windowCount; w++) {
    const startByte = w * frameBytes;
    let sumSq = 0;
    let count = 0;
    for (let off = startByte; off + 1 < startByte + frameBytes && off + 1 < pcm.length; off += 2) {
      const sample = pcm.readInt16LE(off) / 32768;
      sumSq += sample * sample;
      count += 1;
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    rmsValues[w] = rms;
    if (rms > maxRms) maxRms = rms;
  }

  const smoothed = new Float32Array(windowCount);
  for (let w = 0; w < windowCount; w++) {
    const prev = w > 0 ? rmsValues[w - 1] : rmsValues[w];
    const next = w < windowCount - 1 ? rmsValues[w + 1] : rmsValues[w];
    smoothed[w] = (prev + rmsValues[w] + next) / (3 * maxRms);
  }

  return {
    smoothed,
    windowSec: parsedWav.durationSec / windowCount,
  };
}

/**
 * Given proportional expected split points inside a PCM waveform, snaps each split
 * to the deepest real acoustic breath pause valley within a safe radius.
 */
function snapSplitTimestampsToAcousticValleys(
  expectedSplits: number[],
  durationSec: number,
  parsedWav: ParsedWavPcm,
  minSegmentSec: number,
  maxRadiusSec: number
): number[] {
  if (expectedSplits.length === 0) return [];
  const { smoothed, windowSec } = computeSmoothedRmsEnvelope(parsedWav);
  if (smoothed.length < 15) {
    return expectedSplits.map((t) => Number(t.toFixed(3)));
  }

  const snapped: number[] = [];
  for (let i = 0; i < expectedSplits.length; i++) {
    const expectedT = expectedSplits[i];
    const prevBoundary = i === 0 ? 0 : snapped[i - 1];
    const remainingSegments = expectedSplits.length - i;
    const minT = Math.max(prevBoundary + minSegmentSec, expectedT - maxRadiusSec);
    const maxT = Math.min(
      durationSec - remainingSegments * minSegmentSec,
      expectedT + maxRadiusSec
    );

    if (maxT <= minT) {
      snapped.push(Number(Math.max(prevBoundary + 0.35, expectedT).toFixed(3)));
      continue;
    }

    const startW = Math.max(1, Math.floor(minT / windowSec));
    const endW = Math.min(smoothed.length - 2, Math.ceil(maxT / windowSec));

    let bestW = Math.round(expectedT / windowSec);
    let bestScore = Infinity;

    for (let w = startW; w <= endW; w++) {
      const t = (w + 0.5) * windowSec;
      const distPenalty = (Math.abs(t - expectedT) / Math.max(0.4, maxRadiusSec)) * 0.14;
      const score = smoothed[w] + distPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestW = w;
      }
    }

    if (smoothed[bestW] <= 0.24) {
      snapped.push(Number(((bestW + 0.5) * windowSec).toFixed(3)));
    } else {
      snapped.push(Number(expectedT.toFixed(3)));
    }
  }

  return snapped;
}

function detectAcousticLineTimings(
  lines: string[],
  parsedWav: ParsedWavPcm
): SpokenLineTiming[] {
  const durationSec = Math.max(0.4, parsedWav.durationSec);
  if (lines.length === 0) return [];
  if (lines.length === 1) {
    return [
      {
        lineIndex: 0,
        text: lines[0],
        spokenText: lines[0],
        startSec: 0,
        endSec: Number(durationSec.toFixed(3)),
      },
    ];
  }

  const weights = lines.map((line) => {
    const charWeight = Math.max(8, line.replace(/\s+/g, '').length);
    const pauseBonus = /[۔؟!؛—]/.test(line) ? 4 : 2;
    return charWeight + pauseBonus;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
  const expectedSplits: number[] = [];
  let accW = 0;
  for (let i = 0; i < lines.length - 1; i++) {
    accW += weights[i];
    expectedSplits.push((accW / totalWeight) * durationSec);
  }

  const snappedSplits = snapSplitTimestampsToAcousticValleys(
    expectedSplits,
    durationSec,
    parsedWav,
    0.55,
    Math.min(1.6, durationSec * 0.24)
  );

  let cursor = 0;
  return lines.map((line, idx) => {
    const startSec = Number(cursor.toFixed(3));
    const endSec =
      idx === lines.length - 1
        ? Number(durationSec.toFixed(3))
        : Number(
            Math.max(startSec + 0.35, Math.min(durationSec - 0.35, snappedSplits[idx])).toFixed(3)
          );
    cursor = endSec;
    return {
      lineIndex: idx,
      text: line,
      spokenText: line,
      startSec,
      endSec,
    };
  });
}

function getUrduMaleSpeechStyleDirective(
  contentMode: 'story' | 'quotes',
  voiceName: VoiceoverVoicePreset
): string {
  const persona =
    voiceName === 'Fenrir'
      ? 'Deep, rich, soulful Pakistani/Indian Urdu male Islamic storyteller with warm resonant baritone voice'
      : 'Beautiful, deep, dignified Pakistani/Indian Urdu male Islamic documentary narrator with velvety emotional baritone voice';

  const modeNuance =
    contentMode === 'quotes'
      ? 'reflective devotional Urdu recitation cadence, heartfelt emotional depth, gentle calm breath pause at every line break and slightly longer contemplative pause between paragraphs'
      : 'cinematic Islamic history storytelling tone, moving emotional expression, natural human breath pause at every line break and slightly longer contemplative pause between paragraphs';

  return `${persona}; speak strictly in pure natural Pakistani/Indian Urdu with impeccable diction and crisp Urdu/Arabic pronunciation (distinct ق، خ، غ، ز، ف، ع، ح، ط، ذ); ${modeNuance}; unhurried respectful human delivery, absolutely never robotic, never rushed, never Hindi or English accent.`;
}

function sceneNeedsUrduTranslation(scene: InputScene): boolean {
  const urduText = (scene.urduCaptionText || '').trim();
  if (urduText && hasUrduArabic(urduText)) return false;
  return !hasUrduArabic(scene.captionText || '');
}

async function translateScenesToPureUrdu(
  scenes: InputScene[]
): Promise<Map<number, string>> {
  const ai = getGeminiClient();
  const translated = new Map<number, string>();
  if (!ai) return translated;

  const sourcePayload = scenes.map((s) => ({
    sceneNumber: s.sceneNumber,
    title: (s.title || '').trim(),
    text: (s.captionText || '').trim(),
  }));

  try {
    const response = await generateWithRetry(ai, {
      model: GEMINI_MODEL_NAME,
      contents: `Translate each Islamic video scene faithfully into pure, eloquent, emotionally moving Pakistani/Indian Urdu script (اردو) suitable for a deep male documentary voiceover.
Rules:
- Use authentic, grammatically correct Urdu script ONLY (never Roman Urdu, never Devanagari, never English words).
- Use respectful Islamic Urdu vocabulary (e.g., اللہ تعالیٰ، حضور اکرم ﷺ، صبر، حکمت، رحمت، شکر).
- Keep each scene concise (1–2 natural rhythmic Urdu sentences, 12–24 words total) with proper Urdu punctuation (، and ۔) so it splits cleanly into 2 spoken subtitle lines.
- Preserve exact Quranic, Hadith, and historical meaning without inventing facts.

Input scenes:
${JSON.stringify(sourcePayload)}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sceneNumber: { type: Type.INTEGER },
                  urduSpokenText: { type: Type.STRING },
                },
                required: ['sceneNumber', 'urduSpokenText'],
              },
            },
          },
          required: ['items'],
        },
      },
    });

    const parsed = parseModelJson<{
      items?: Array<{ sceneNumber: number; urduSpokenText: string }>;
    }>(response.text);

    for (const item of parsed.items || []) {
      if (
        typeof item.sceneNumber === 'number' &&
        typeof item.urduSpokenText === 'string' &&
        hasUrduArabic(item.urduSpokenText)
      ) {
        translated.set(item.sceneNumber, item.urduSpokenText.trim());
      }
    }
  } catch (err) {
    console.warn('Urdu voiceover translation failed:', err);
  }

  return translated;
}

/**
 * Calls Gemini 3.8 TTS with automatic quota-aware fallback from
 * gemini-3.8-flash-lite-tts to gemini-3.8-flash-tts.
 */
async function callGeminiUrduTts(params: {
  text: string;
  style: string;
  voiceName: VoiceoverVoicePreset;
}): Promise<Buffer> {
  const ttsAi = getGeminiTtsClient();
  if (!ttsAi) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const allTtsModels = [GEMINI_TTS_MODEL_NAME, GEMINI_TTS_FALLBACK_MODEL_NAME];
  const readyTtsModels = allTtsModels.filter((m) => !isModelInQuotaCooldown(m));
  const modelOrder = readyTtsModels.length > 0 ? readyTtsModels : allTtsModels;

  let lastError: unknown;
  for (let idx = 0; idx < modelOrder.length; idx++) {
    const model = modelOrder[idx];
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ttsAi.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: params.text,
                  speechMetadata: {
                    style: params.style,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: params.voiceName,
                },
              },
            },
          },
        });

        const base64Audio =
          response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

        if (!base64Audio || base64Audio.length < 100) {
          throw new Error('Urdu voiceover synthesis returned empty audio.');
        }

        return Buffer.from(base64Audio, 'base64');
      } catch (err) {
        lastError = err;
        const quotaHit = isQuotaExceededError(err);
        const transientHit = isTransientGeminiError(err);
        if (quotaHit) {
          markModelQuotaExhausted(model, err);
          if (idx < modelOrder.length - 1) {
            console.warn(
              `Urdu TTS model (${model}) hit 429 quota; switching to ${modelOrder[idx + 1]}.`
            );
            break;
          }
        }
        if (attempt === 0 && transientHit) {
          await new Promise((resolve) => setTimeout(resolve, 900));
          continue;
        }
        if (transientHit && idx < modelOrder.length - 1) {
          console.warn(
            `Urdu TTS model (${model}) hit transient error; switching to ${modelOrder[idx + 1]}.`
          );
          break;
        }
        throw err;
      }
    }
  }

  throw lastError;
}

/**
 * Synthesizes a batch of 1–8 Urdu scenes in ONE single-take TTS call for consistent
 * deep male narration emotion & 6× better quota efficiency, then slices the WAV cleanly
 * at detected real inter-scene breath pause valleys and aligns every Urdu subtitle line!
 */
async function synthesizeUrduSceneBatch(params: {
  scenes: Array<{ sceneNumber: number; lines: string[] }>;
  voiceName: VoiceoverVoicePreset;
  contentMode: 'story' | 'quotes';
}): Promise<GeneratedSceneVoiceover[]> {
  const style = getUrduMaleSpeechStyleDirective(params.contentMode, params.voiceName);

  // Format each scene as a paragraph with explicit Urdu sentence stops & blank-line scene pauses
  const batchScript = params.scenes
    .map((sc) => sc.lines.map(normalizeUrduLineEnding).filter(Boolean).join('\n'))
    .join('\n\n');

  const fullWavBuffer = await callGeminiUrduTts({
    text: batchScript,
    style,
    voiceName: params.voiceName,
  });

  const parsedBatch = parseWavToPcm(fullWavBuffer);

  // Fast path for single-scene batch
  if (params.scenes.length === 1) {
    const sc = params.scenes[0];
    const timedLines = detectAcousticLineTimings(sc.lines, parsedBatch);
    return [
      {
        sceneNumber: sc.sceneNumber,
        language: 'ur',
        voiceName: params.voiceName,
        audioBase64: fullWavBuffer.toString('base64'),
        mimeType: 'audio/wav',
        durationSec: parsedBatch.durationSec,
        lines: timedLines,
      },
    ];
  }

  // Multi-scene batch: locate real acoustic pause valleys between scenes
  const sceneWeights = params.scenes.map((sc) => {
    const charSum = sc.lines.reduce(
      (acc, l) => acc + Math.max(8, l.replace(/\s+/g, '').length),
      0
    );
    return charSum + sc.lines.length * 4 + 8;
  });
  const totalWeight = sceneWeights.reduce((a, b) => a + b, 0) || 1;
  const expectedSceneSplits: number[] = [];
  let accW = 0;
  for (let i = 0; i < params.scenes.length - 1; i++) {
    accW += sceneWeights[i];
    expectedSceneSplits.push((accW / totalWeight) * parsedBatch.durationSec);
  }

  const avgSceneSec = parsedBatch.durationSec / params.scenes.length;
  const snappedSceneSplits = snapSplitTimestampsToAcousticValleys(
    expectedSceneSplits,
    parsedBatch.durationSec,
    parsedBatch,
    Math.max(1.2, avgSceneSec * 0.45),
    Math.min(2.6, avgSceneSec * 0.42)
  );

  const blockAlign = parsedBatch.numChannels * (parsedBatch.bitsPerSample / 8);
  const boundariesSec = [0, ...snappedSceneSplits, parsedBatch.durationSec];

  return params.scenes.map((sc, idx) => {
    const startSec = boundariesSec[idx];
    const endSec = boundariesSec[idx + 1];
    const startByte =
      Math.floor((startSec * parsedBatch.byteRate) / blockAlign) * blockAlign;
    const endByte = Math.min(
      parsedBatch.pcmData.length,
      Math.floor((endSec * parsedBatch.byteRate) / blockAlign) * blockAlign
    );
    const safeStart = Math.max(0, Math.min(startByte, Math.max(0, parsedBatch.pcmData.length - blockAlign)));
    const safeEnd = Math.max(safeStart + blockAlign, endByte);
    const scenePcm = parsedBatch.pcmData.subarray(safeStart, safeEnd);

    const sceneWav = encodePcmSliceToWav(
      scenePcm,
      parsedBatch.sampleRate,
      parsedBatch.numChannels,
      parsedBatch.bitsPerSample
    );
    const sceneDurationSec = Math.max(
      0.4,
      Number((scenePcm.length / Math.max(1, parsedBatch.byteRate)).toFixed(3))
    );
    const parsedScene: ParsedWavPcm = {
      pcmData: scenePcm,
      sampleRate: parsedBatch.sampleRate,
      numChannels: parsedBatch.numChannels,
      bitsPerSample: parsedBatch.bitsPerSample,
      byteRate: parsedBatch.byteRate,
      durationSec: sceneDurationSec,
    };

    const timedLines = detectAcousticLineTimings(sc.lines, parsedScene);

    return {
      sceneNumber: sc.sceneNumber,
      language: 'ur',
      voiceName: params.voiceName,
      audioBase64: sceneWav.toString('base64'),
      mimeType: 'audio/wav',
      durationSec: sceneDurationSec,
      lines: timedLines,
    };
  });
}

export async function handleVoiceover(
  body: Record<string, unknown>
): Promise<HandlerResult> {
  const ttsAi = getGeminiTtsClient();
  if (!ttsAi) {
    return {
      status: 503,
      body: {
        error:
          'Urdu AI Voiceover requires a configured GEMINI_API_KEY on the server. Background-music-only mode remains available when Voiceover is OFF.',
      },
    };
  }

  // Strictly enforce Urdu-only voiceover — reject any explicit non-Urdu language request
  if (typeof body?.language === 'string' && body.language.trim() && body.language !== 'ur') {
    return {
      status: 400,
      body: {
        error: 'Only Urdu male voiceover (language: "ur") is supported. Hindi and English voices are disabled.',
      },
    };
  }

  const rawScenes = Array.isArray(body?.scenes) ? (body.scenes as InputScene[]) : [];
  if (rawScenes.length === 0) {
    return {
      status: 400,
      body: { error: 'Please provide at least one scene to generate Urdu voiceover.' },
    };
  }

  if (rawScenes.length > 30) {
    return {
      status: 400,
      body: { error: 'Maximum 30 scenes supported per voiceover request.' },
    };
  }

  const language: VoiceoverLanguage = 'ur';
  const voiceName: VoiceoverVoicePreset = VALID_MALE_URDU_VOICES.has(
    body?.voiceName as VoiceoverVoicePreset
  )
    ? (body.voiceName as VoiceoverVoicePreset)
    : 'Charon';

  const contentMode: 'story' | 'quotes' = body?.contentMode === 'quotes' ? 'quotes' : 'story';

  try {
    // Step 1: Ensure every scene has authentic, natural Urdu script before TTS
    const scenesNeedingUrdu = rawScenes.filter((s) => sceneNeedsUrduTranslation(s));
    const translatedUrduMap =
      scenesNeedingUrdu.length > 0
        ? await translateScenesToPureUrdu(scenesNeedingUrdu)
        : new Map<number, string>();

    const preparedScenes = rawScenes.map((scene, idx) => {
      const sceneNumber =
        typeof scene.sceneNumber === 'number' && scene.sceneNumber > 0
          ? scene.sceneNumber
          : idx + 1;

      let urduText = '';
      if (scene.urduCaptionText && hasUrduArabic(scene.urduCaptionText)) {
        urduText = scene.urduCaptionText.trim();
      } else if (scene.captionText && hasUrduArabic(scene.captionText)) {
        urduText = scene.captionText.trim();
      } else if (translatedUrduMap.has(sceneNumber)) {
        urduText = translatedUrduMap.get(sceneNumber)!;
      }

      if (!urduText || !hasUrduArabic(urduText)) {
        throw new Error(
          `Could not prepare authentic Urdu narration script for scene ${sceneNumber}. Please retry.`
        );
      }

      const lines = splitUrduIntoMeaningfulLines(urduText);
      return {
        sceneNumber,
        lines: lines.length > 0 ? lines : [urduText],
      };
    });

    // Step 2: Process in quota-friendly batches (up to 8 scenes per single-take Urdu male TTS call)
    const results: GeneratedSceneVoiceover[] = [];
    for (let i = 0; i < preparedScenes.length; i += SCENES_PER_TTS_BATCH) {
      const batch = preparedScenes.slice(i, i + SCENES_PER_TTS_BATCH);
      const batchTracks = await synthesizeUrduSceneBatch({
        scenes: batch,
        voiceName,
        contentMode,
      });
      results.push(...batchTracks);
    }

    const totalVoiceDurationSec = Number(
      results.reduce((sum, item) => sum + item.durationSec, 0).toFixed(2)
    );

    return {
      status: 200,
      body: {
        language,
        voiceName,
        contentMode,
        totalVoiceDurationSec,
        tracks: results,
      },
    };
  } catch (err) {
    logGeminiHandlerError('handleVoiceover', err);
    const formatted = formatGeminiError(err);
    return {
      status: formatted.status,
      body: { error: formatted.message },
    };
  }
}
