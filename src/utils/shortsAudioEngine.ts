import {
  AnimatedMusicMood,
  AnimatedSfxCue,
  AnimatedShortStory,
  OutputLanguage,
  ShortsVoiceClip,
} from '../types';
import { getStoryDurationSec, SCENE_DURATION_SEC } from './shortsCanvasRenderer';

export type DecodedVoiceMap = Record<number, AudioBuffer>;

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function decodeVoiceClips(
  clips: ShortsVoiceClip[]
): Promise<DecodedVoiceMap> {
  if (clips.length === 0 || typeof window === 'undefined') return {};
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return {};

  const tempCtx = new AudioCtx();
  const decoded: DecodedVoiceMap = {};

  try {
    await Promise.all(
      clips.map(async (clip) => {
        try {
          const buf = base64ToArrayBuffer(clip.audioBase64);
          const audioBuffer = await tempCtx.decodeAudioData(buf.slice(0));
          decoded[clip.sceneNumber] = audioBuffer;
        } catch (err) {
          console.warn(`Failed to decode WAV clip for scene ${clip.sceneNumber}:`, err);
        }
      })
    );
  } finally {
    await tempCtx.close().catch(() => {});
  }

  return decoded;
}

/**
 * Schedules procedural, copyright-free Islamic-safe atmospheric soundtrack onto any
 * BaseAudioContext (works identically for live AudioContext and OfflineAudioContext MP4 export
 * across any duration from 20s up to 150s!).
 */
function scheduleAmbientMusic(
  ctx: BaseAudioContext,
  destination: AudioNode,
  mood: AnimatedMusicMood,
  startOffsetSec: number,
  durationSec: number,
  baseTime: number,
  gainLevel: number
) {
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, baseTime);
  master.gain.exponentialRampToValueAtTime(Math.max(0.001, gainLevel), baseTime + 0.6);
  const endTime = baseTime + durationSec;
  master.gain.setValueAtTime(
    Math.max(0.001, gainLevel),
    Math.max(baseTime + 0.65, endTime - 0.8)
  );
  master.gain.exponentialRampToValueAtTime(0.0001, endTime);
  master.connect(destination);

  const padFreqs =
    mood === 'desert_oud'
      ? [146.83, 220.0, 293.66]
      : mood === 'epic_percussion'
        ? [110.0, 164.81, 220.0]
        : [130.81, 196.0, 261.63];

  const padFilter = ctx.createBiquadFilter();
  padFilter.type = 'lowpass';
  padFilter.frequency.setValueAtTime(520, baseTime);
  padFilter.connect(master);

  for (const freq of padFreqs) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, baseTime);
    g.gain.setValueAtTime(0.24 / padFreqs.length, baseTime);
    osc.connect(g);
    g.connect(padFilter);
    osc.start(baseTime);
    osc.stop(endTime + 0.05);
  }

  const scale =
    mood === 'desert_oud'
      ? [293.66, 311.13, 369.99, 392.0, 440.0, 392.0, 369.99, 293.66]
      : mood === 'epic_percussion'
        ? [220.0, 261.63, 293.66, 329.63, 392.0, 329.63, 293.66, 220.0]
        : [261.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 261.63];

  const stepSec = 1.25;
  const firstStep = Math.floor(startOffsetSec / stepSec);
  const lastStep = Math.ceil((startOffsetSec + durationSec) / stepSec);

  for (let step = firstStep; step <= lastStep; step++) {
    const noteTimeAbs = step * stepSec;
    const relTime = noteTimeAbs - startOffsetSec;
    if (relTime < 0 || relTime >= durationSec - 0.1) continue;

    const when = baseTime + relTime;
    const osc = ctx.createOscillator();
    const noteFilter = ctx.createBiquadFilter();
    const noteGain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(scale[step % scale.length], when);
    noteFilter.type = 'lowpass';
    noteFilter.frequency.setValueAtTime(1250, when);
    noteFilter.frequency.exponentialRampToValueAtTime(320, when + 1.05);

    noteGain.gain.setValueAtTime(0.0001, when);
    noteGain.gain.linearRampToValueAtTime(0.11, when + 0.03);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, when + 1.15);

    osc.connect(noteFilter);
    noteFilter.connect(noteGain);
    noteGain.connect(master);
    osc.start(when);
    osc.stop(when + 1.2);
  }

  if (mood === 'epic_percussion') {
    const beatSec = 1.0;
    const firstBeat = Math.floor(startOffsetSec / beatSec);
    const lastBeat = Math.ceil((startOffsetSec + durationSec) / beatSec);
    for (let b = firstBeat; b <= lastBeat; b++) {
      const rel = b * beatSec - startOffsetSec;
      if (rel < 0 || rel >= durationSec - 0.05) continue;
      const when = baseTime + rel;
      const drumOsc = ctx.createOscillator();
      const drumGain = ctx.createGain();
      drumOsc.type = 'sine';
      drumOsc.frequency.setValueAtTime(b % 2 === 0 ? 92 : 122, when);
      drumOsc.frequency.exponentialRampToValueAtTime(42, when + 0.22);
      drumGain.gain.setValueAtTime(0.0001, when);
      drumGain.gain.linearRampToValueAtTime(b % 2 === 0 ? 0.22 : 0.13, when + 0.015);
      drumGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.26);
      drumOsc.connect(drumGain);
      drumGain.connect(master);
      drumOsc.start(when);
      drumOsc.stop(when + 0.28);
    }
  }
}

function scheduleSceneSfx(
  ctx: BaseAudioContext,
  destination: AudioNode,
  cue: AnimatedSfxCue,
  when: number,
  gainLevel: number
) {
  const g = ctx.createGain();
  g.connect(destination);

  if (cue === 'chime') {
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, when + idx * 0.045);
      env.gain.setValueAtTime(0.0001, when + idx * 0.045);
      env.gain.linearRampToValueAtTime(gainLevel * 0.22, when + idx * 0.045 + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, when + idx * 0.045 + 0.85);
      osc.connect(env);
      env.connect(g);
      osc.start(when + idx * 0.045);
      osc.stop(when + idx * 0.045 + 0.9);
    });
  } else if (cue === 'deep_drum') {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, when);
    osc.frequency.exponentialRampToValueAtTime(38, when + 0.42);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainLevel * 0.55, when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.48);
    osc.connect(g);
    osc.start(when);
    osc.stop(when + 0.5);
  } else {
    const len = Math.floor(ctx.sampleRate * 0.35);
    const noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(cue === 'page_turn' ? 1600 : 320, when);
    filter.frequency.exponentialRampToValueAtTime(
      cue === 'page_turn' ? 680 : 1200,
      when + 0.32
    );
    filter.Q.setValueAtTime(1.8, when);

    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainLevel * 0.35, when + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.34);

    src.connect(filter);
    filter.connect(g);
    src.start(when);
    src.stop(when + 0.36);
  }
}

function scheduleSceneVoiceBuffer(
  ctx: BaseAudioContext,
  destination: AudioNode,
  buffer: AudioBuffer,
  sceneStartOffset: number,
  when: number,
  maxAllowedDuration: number,
  gainLevel: number
) {
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const playbackRate =
    buffer.duration > 4.85 ? Math.min(1.28, buffer.duration / 4.78) : 1.0;
  src.playbackRate.setValueAtTime(playbackRate, when);

  const scaledOffset = sceneStartOffset * playbackRate;
  if (scaledOffset >= buffer.duration) return;

  const remainingPlayable = (buffer.duration - scaledOffset) / playbackRate;
  const playDur = Math.min(maxAllowedDuration, remainingPlayable);
  if (playDur <= 0.02) return;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainLevel, when);
  src.connect(gain);
  gain.connect(destination);
  src.start(when, scaledOffset, playDur * playbackRate);
}

function speakDemoVoice(text: string, language: OutputLanguage) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const targetLang =
      language === 'hi'
        ? 'hi-IN'
        : language === 'ur'
          ? 'ur-PK'
          : language === 'hinglish'
            ? 'hi-IN'
            : 'en-US';
    utter.lang = targetLang;
    utter.rate = 1.04;
    utter.pitch = 0.96;

    const voices = window.speechSynthesis.getVoices();
    const match = voices.find((v) =>
      v.lang.toLowerCase().startsWith(targetLang.slice(0, 2))
    );
    if (match) utter.voice = match;

    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore device speechSynthesis restrictions silently
  }
}

export function stopDemoSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

/**
 * Live interactive audio controller synced to the Animated Story Player timeline
 * across 4 to 30 scenes (supports seamless hybrid AI WAV + Demo Speech per scene!).
 */
export class LiveShortsAudioController {
  private ctx: AudioContext | null = null;
  private lastSceneIdx = -1;
  private scheduledWavScenes = new Set<number>();

  stop() {
    stopDemoSpeech();
    this.lastSceneIdx = -1;
    this.scheduledWavScenes.clear();
    if (this.ctx) {
      const old = this.ctx;
      this.ctx = null;
      old.close().catch(() => {});
    }
  }

  startFrom(params: {
    story: AnimatedShortStory;
    voiceBuffers: DecodedVoiceMap;
    startTimeSec: number;
    musicEnabled: boolean;
    sfxEnabled: boolean;
    voiceEnabled: boolean;
  }) {
    this.stop();

    const { story, voiceBuffers, startTimeSec, musicEnabled, sfxEnabled, voiceEnabled } =
      params;

    const totalDuration = getStoryDurationSec(story);
    const remaining = Math.max(0.05, totalDuration - startTimeSec);
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    if (AudioCtx) {
      const ctx = new AudioCtx();
      this.ctx = ctx;
      const now = ctx.currentTime + 0.04;

      if (musicEnabled) {
        scheduleAmbientMusic(
          ctx,
          ctx.destination,
          story.musicMood,
          startTimeSec,
          remaining,
          now,
          0.32
        );
      }

      story.scenes.forEach((scene, idx) => {
        const sceneStart = idx * SCENE_DURATION_SEC;
        const sceneEnd = sceneStart + SCENE_DURATION_SEC;
        if (sceneEnd <= startTimeSec) return;

        if (sfxEnabled && sceneStart >= startTimeSec - 0.05) {
          const sfxWhen = now + Math.max(0, sceneStart - startTimeSec);
          scheduleSceneSfx(ctx, ctx.destination, scene.sfxCue, sfxWhen, 0.42);
        }

        const wavBuf = voiceBuffers[scene.sceneNumber];
        if (voiceEnabled && wavBuf) {
          this.scheduledWavScenes.add(scene.sceneNumber);
          const offsetInScene = Math.max(0, startTimeSec - sceneStart);
          const voiceWhen = now + Math.max(0, sceneStart - startTimeSec);
          const maxDur = SCENE_DURATION_SEC - offsetInScene - 0.08;
          scheduleSceneVoiceBuffer(
            ctx,
            ctx.destination,
            wavBuf,
            offsetInScene,
            voiceWhen,
            maxDur,
            1.0
          );
        }
      });
    }

    const totalScenes = story.scenes.length;
    if (voiceEnabled && totalScenes > 0) {
      const currentSceneIdx = Math.min(
        totalScenes - 1,
        Math.floor(startTimeSec / SCENE_DURATION_SEC)
      );
      const scene = story.scenes[currentSceneIdx];
      this.lastSceneIdx = currentSceneIdx;
      if (scene && !this.scheduledWavScenes.has(scene.sceneNumber)) {
        speakDemoVoice(scene.narration, story.language);
      }
    }
  }

  /**
   * Called on animation ticks: if a scene boundary is crossed and a newly arrived AI WAV
   * wasn't scheduled when playback began, play it right on time; otherwise use Demo speech!
   */
  syncVoiceOnTick(
    story: AnimatedShortStory,
    timeSec: number,
    voiceEnabled: boolean,
    voiceBuffers: DecodedVoiceMap
  ) {
    if (!voiceEnabled || story.scenes.length === 0) return;
    const sceneIdx = Math.min(
      story.scenes.length - 1,
      Math.floor(timeSec / SCENE_DURATION_SEC)
    );
    if (sceneIdx === this.lastSceneIdx) return;
    this.lastSceneIdx = sceneIdx;

    const scene = story.scenes[sceneIdx];
    if (!scene || this.scheduledWavScenes.has(scene.sceneNumber)) return;

    const freshlyDecoded = voiceBuffers[scene.sceneNumber];
    if (freshlyDecoded && this.ctx && this.ctx.state !== 'closed') {
      this.scheduledWavScenes.add(scene.sceneNumber);
      stopDemoSpeech();
      scheduleSceneVoiceBuffer(
        this.ctx,
        this.ctx.destination,
        freshlyDecoded,
        0,
        this.ctx.currentTime + 0.02,
        SCENE_DURATION_SEC - 0.1,
        1.0
      );
      return;
    }

    speakDemoVoice(scene.narration, story.language);
  }
}

/**
 * Renders the complete stereo audio mixdown (AI Voice WAVs + Ambient Music + Scene SFX)
 * for any story length (20s to 150s) into an AudioBuffer for AAC MP4 muxing!
 */
export async function renderOfflineShortsAudioMix(params: {
  story: AnimatedShortStory;
  voiceBuffers: DecodedVoiceMap;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
}): Promise<AudioBuffer | null> {
  if (typeof OfflineAudioContext === 'undefined') return null;

  const totalDurationSec = getStoryDurationSec(params.story);
  const sampleRate = 48000;
  const totalSamples = sampleRate * totalDurationSec;
  const offline = new OfflineAudioContext(2, totalSamples, sampleRate);

  if (params.musicEnabled) {
    scheduleAmbientMusic(
      offline,
      offline.destination,
      params.story.musicMood,
      0,
      totalDurationSec,
      0,
      0.32
    );
  }

  params.story.scenes.forEach((scene, idx) => {
    const sceneStart = idx * SCENE_DURATION_SEC;

    if (params.sfxEnabled) {
      scheduleSceneSfx(offline, offline.destination, scene.sfxCue, sceneStart, 0.42);
    }

    const wavBuf = params.voiceBuffers[scene.sceneNumber];
    if (params.voiceEnabled && wavBuf) {
      scheduleSceneVoiceBuffer(
        offline,
        offline.destination,
        wavBuf,
        0,
        sceneStart + 0.06,
        SCENE_DURATION_SEC - 0.14,
        1.0
      );
    }
  });

  return offline.startRendering();
}
