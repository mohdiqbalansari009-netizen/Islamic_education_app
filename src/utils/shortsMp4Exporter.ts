import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { AnimatedShortStory } from '../types';
import {
  DecodedVoiceMap,
  renderOfflineShortsAudioMix,
} from './shortsAudioEngine';
import {
  LoadedVisualMap,
  renderAnimatedShortFrame,
  TOTAL_SHORTS_DURATION_SEC,
} from './shortsCanvasRenderer';

export const EXPORT_WIDTH = 1080;
export const EXPORT_HEIGHT = 1920;
export const EXPORT_FPS = 30;

export interface ExportProgressInfo {
  stage: 'audio' | 'rendering' | 'muxing' | 'fallback';
  percent: number;
  label: string;
}

export interface ExportVideoResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  extension: 'mp4' | 'webm';
  width: number;
  height: number;
  durationSec: number;
  hasAudio: boolean;
  engine: 'webcodecs_mp4' | 'mediarecorder_mp4' | 'mediarecorder_webm';
}

function buildSafeFilename(title: string, ext: 'mp4' | 'webm'): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `islamic-history-short-1080x1920-${slug || '20s'}.${ext}`;
}

async function selectSupportedAvcCodec(): Promise<string | null> {
  if (typeof VideoEncoder === 'undefined') return null;
  const candidates = [
    'avc1.64002a', // High Profile Level 4.2 (supports 1080x1920@30)
    'avc1.640028', // High Profile Level 4.0
    'avc1.4d002a', // Main Profile Level 4.2
    'avc1.42002a', // Baseline Profile Level 4.2
    'avc1.42E01E', // Baseline Profile Level 3.0 fallback
  ];
  for (const codec of candidates) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width: EXPORT_WIDTH,
        height: EXPORT_HEIGHT,
        bitrate: 5_500_000,
        framerate: EXPORT_FPS,
      });
      if (support.supported) return codec;
    } catch {
      // try next codec
    }
  }
  return null;
}

async function isAacAudioSupported(): Promise<boolean> {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') {
    return false;
  }
  try {
    const support = await AudioEncoder.isConfigSupported({
      codec: 'mp4a.40.2',
      sampleRate: 48000,
      numberOfChannels: 2,
      bitrate: 128_000,
    });
    return Boolean(support.supported);
  } catch {
    return false;
  }
}

async function encodeAudioBufferToAac(
  audioBuffer: AudioBuffer,
  audioEncoder: AudioEncoder
): Promise<void> {
  const sampleRate = audioBuffer.sampleRate;
  const numberOfChannels = audioBuffer.numberOfChannels;
  const totalFrames = audioBuffer.length;
  const chunkFrames = 4800; // 100ms chunks

  const ch0 = audioBuffer.getChannelData(0);
  const ch1 = numberOfChannels > 1 ? audioBuffer.getChannelData(1) : ch0;

  for (let offset = 0; offset < totalFrames; offset += chunkFrames) {
    const count = Math.min(chunkFrames, totalFrames - offset);
    // Planar f32-planar layout: all ch0 samples followed by all ch1 samples
    const planar = new Float32Array(count * 2);
    planar.set(ch0.subarray(offset, offset + count), 0);
    planar.set(ch1.subarray(offset, offset + count), count);

    const timestampUs = Math.round((offset / sampleRate) * 1_000_000);
    const audioData = new AudioData({
      format: 'f32-planar',
      sampleRate,
      numberOfFrames: count,
      numberOfChannels: 2,
      timestamp: timestampUs,
      data: planar,
    });
    audioEncoder.encode(audioData);
    audioData.close();
  }
}

async function exportWithWebCodecsMp4(params: {
  story: AnimatedShortStory;
  imageMap: LoadedVisualMap;
  voiceBuffers: DecodedVoiceMap;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  avcCodec: string;
  onProgress: (info: ExportProgressInfo) => void;
}): Promise<ExportVideoResult> {
  const {
    story,
    imageMap,
    voiceBuffers,
    musicEnabled,
    sfxEnabled,
    voiceEnabled,
    avcCodec,
    onProgress,
  } = params;

  onProgress({
    stage: 'audio',
    percent: 4,
    label: 'Mixing 20s voice narration, music & SFX...',
  });

  const aacSupported = await isAacAudioSupported();
  const mixedAudio = aacSupported
    ? await renderOfflineShortsAudioMix({
        story,
        voiceBuffers,
        musicEnabled,
        sfxEnabled,
        voiceEnabled,
      })
    : null;
  const includeAudio = Boolean(aacSupported && mixedAudio);

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width: EXPORT_WIDTH,
      height: EXPORT_HEIGHT,
    },
    audio: includeAudio
      ? {
          codec: 'aac',
          numberOfChannels: 2,
          sampleRate: 48000,
        }
      : undefined,
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  });

  let encoderError: Error | null = null;
  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encoderError = err instanceof Error ? err : new Error(String(err));
    },
  });

  videoEncoder.configure({
    codec: avcCodec,
    width: EXPORT_WIDTH,
    height: EXPORT_HEIGHT,
    bitrate: 5_500_000,
    framerate: EXPORT_FPS,
    avc: { format: 'avc' },
  });

  let audioEncoder: AudioEncoder | null = null;
  if (includeAudio && mixedAudio) {
    audioEncoder = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (err) => {
        encoderError = err instanceof Error ? err : new Error(String(err));
      },
    });
    audioEncoder.configure({
      codec: 'mp4a.40.2',
      sampleRate: 48000,
      numberOfChannels: 2,
      bitrate: 128_000,
    });
  }

  const canvas = document.createElement('canvas');
  canvas.width = EXPORT_WIDTH;
  canvas.height = EXPORT_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 1080x1920 Canvas context.');
  }

  const totalFrames = TOTAL_SHORTS_DURATION_SEC * EXPORT_FPS; // 600 frames
  const frameDurationUs = Math.round(1_000_000 / EXPORT_FPS);

  for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
    if (encoderError) throw encoderError;

    const timeSec = frameIdx / EXPORT_FPS;
    renderAnimatedShortFrame(
      ctx,
      EXPORT_WIDTH,
      EXPORT_HEIGHT,
      story,
      imageMap,
      timeSec
    );

    const frame = new VideoFrame(canvas, {
      timestamp: frameIdx * frameDurationUs,
      duration: frameDurationUs,
    });
    const keyFrame = frameIdx % (EXPORT_FPS * 2) === 0;
    videoEncoder.encode(frame, { keyFrame });
    frame.close();

    // Yield periodically to keep browser UI responsive & respect encode queue
    if (frameIdx % 12 === 0) {
      while (videoEncoder.encodeQueueSize > 10) {
        await new Promise((r) => setTimeout(r, 8));
      }
      const pct = 8 + Math.round((frameIdx / totalFrames) * 78);
      onProgress({
        stage: 'rendering',
        percent: pct,
        label: `Rendering 1080×1920 frame ${frameIdx + 1} / ${totalFrames}...`,
      });
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  if (audioEncoder && mixedAudio) {
    onProgress({
      stage: 'muxing',
      percent: 90,
      label: 'Encoding AAC audio track (20s)...',
    });
    await encodeAudioBufferToAac(mixedAudio, audioEncoder);
    await audioEncoder.flush();
    audioEncoder.close();
  }

  onProgress({
    stage: 'muxing',
    percent: 96,
    label: 'Finalizing YouTube Shorts MP4 container...',
  });

  await videoEncoder.flush();
  videoEncoder.close();
  if (encoderError) throw encoderError;

  muxer.finalize();
  const blob = new Blob([target.buffer], { type: 'video/mp4' });

  onProgress({
    stage: 'muxing',
    percent: 100,
    label: 'MP4 Ready (1080×1920 · 9:16)',
  });

  return {
    blob,
    filename: buildSafeFilename(story.title, 'mp4'),
    mimeType: 'video/mp4',
    extension: 'mp4',
    width: EXPORT_WIDTH,
    height: EXPORT_HEIGHT,
    durationSec: TOTAL_SHORTS_DURATION_SEC,
    hasAudio: includeAudio,
    engine: 'webcodecs_mp4',
  };
}

async function exportWithMediaRecorderFallback(params: {
  story: AnimatedShortStory;
  imageMap: LoadedVisualMap;
  voiceBuffers: DecodedVoiceMap;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  onProgress: (info: ExportProgressInfo) => void;
}): Promise<ExportVideoResult> {
  const {
    story,
    imageMap,
    voiceBuffers,
    musicEnabled,
    sfxEnabled,
    voiceEnabled,
    onProgress,
  } = params;

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('This browser does not support client-side video export.');
  }

  const mp4Candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
  ];
  const webmCandidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];

  let selectedMime = '';
  let extension: 'mp4' | 'webm' = 'mp4';

  for (const m of mp4Candidates) {
    if (MediaRecorder.isTypeSupported(m)) {
      selectedMime = m;
      extension = 'mp4';
      break;
    }
  }
  if (!selectedMime) {
    for (const m of webmCandidates) {
      if (MediaRecorder.isTypeSupported(m)) {
        selectedMime = m;
        extension = 'webm';
        break;
      }
    }
  }
  if (!selectedMime) {
    throw new Error('No supported video recording codec found in this browser.');
  }

  onProgress({
    stage: 'fallback',
    percent: 5,
    label: 'Preparing 1080×1920 real-time recorder...',
  });

  const canvas = document.createElement('canvas');
  canvas.width = EXPORT_WIDTH;
  canvas.height = EXPORT_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize Canvas.');

  const videoStream = canvas.captureStream(EXPORT_FPS);
  const combinedTracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

  // Mix 20s audio into MediaStreamDestination
  let audioCtx: AudioContext | null = null;
  let hasAudio = false;
  const mixedAudio = await renderOfflineShortsAudioMix({
    story,
    voiceBuffers,
    musicEnabled,
    sfxEnabled,
    voiceEnabled,
  });

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

  if (mixedAudio && AudioCtx) {
    audioCtx = new AudioCtx();
    const dest = audioCtx.createMediaStreamDestination();
    const src = audioCtx.createBufferSource();
    src.buffer = mixedAudio;
    src.connect(dest);
    src.start(audioCtx.currentTime + 0.05);
    combinedTracks.push(...dest.stream.getAudioTracks());
    hasAudio = true;
  }

  const stream = new MediaStream(combinedTracks);
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType: selectedMime,
    videoBitsPerSecond: 5_000_000,
  });

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: selectedMime }));
    recorder.onerror = () => reject(new Error('Video recording failed.'));
  });

  recorder.start(250);
  const startedAt = performance.now();

  await new Promise<void>((resolve) => {
    function step() {
      const elapsedSec = (performance.now() - startedAt) / 1000;
      if (elapsedSec >= TOTAL_SHORTS_DURATION_SEC) {
        renderAnimatedShortFrame(
          ctx!,
          EXPORT_WIDTH,
          EXPORT_HEIGHT,
          story,
          imageMap,
          TOTAL_SHORTS_DURATION_SEC - 0.01
        );
        resolve();
        return;
      }
      renderAnimatedShortFrame(
        ctx!,
        EXPORT_WIDTH,
        EXPORT_HEIGHT,
        story,
        imageMap,
        elapsedSec
      );
      const pct = Math.min(98, Math.round((elapsedSec / TOTAL_SHORTS_DURATION_SEC) * 98));
      onProgress({
        stage: 'fallback',
        percent: pct,
        label: `Recording 1080×1920 (${elapsedSec.toFixed(1)}s / 20.0s)...`,
      });
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });

  recorder.stop();
  const blob = await stopPromise;
  if (audioCtx) {
    audioCtx.close().catch(() => {});
  }

  onProgress({
    stage: 'muxing',
    percent: 100,
    label: `Ready (${extension.toUpperCase()} · 1080×1920)`,
  });

  return {
    blob,
    filename: buildSafeFilename(story.title, extension),
    mimeType: selectedMime,
    extension,
    width: EXPORT_WIDTH,
    height: EXPORT_HEIGHT,
    durationSec: TOTAL_SHORTS_DURATION_SEC,
    hasAudio,
    engine: extension === 'mp4' ? 'mediarecorder_mp4' : 'mediarecorder_webm',
  };
}

/**
 * Exports a real, playable 1080×1920 (9:16), 20-second animated YouTube Short as MP4
 * containing all 4 animated scenes, transitions, synced captions, narration, music & SFX.
 */
export async function exportAnimatedShortMp4(params: {
  story: AnimatedShortStory;
  imageMap: LoadedVisualMap;
  voiceBuffers: DecodedVoiceMap;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  onProgress: (info: ExportProgressInfo) => void;
}): Promise<ExportVideoResult> {
  const avcCodec = await selectSupportedAvcCodec();
  if (avcCodec && typeof VideoFrame !== 'undefined') {
    try {
      return await exportWithWebCodecsMp4({ ...params, avcCodec });
    } catch (err) {
      console.warn('WebCodecs MP4 export failed, switching to MediaRecorder fallback:', err);
    }
  }
  return exportWithMediaRecorderFallback(params);
}

export function triggerVideoDownload(result: ExportVideoResult) {
  const url = URL.createObjectURL(result.blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = result.filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 15_000);
}
