import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import {
  AnimatedAspectRatio,
  AnimatedContentMode,
  AnimatedShortStory,
  UserUploadedMedia,
} from '../types';
import { renderOfflineShortsAudioMix } from './shortsAudioEngine';
import {
  getSceneDurationSec,
  getStoryDurationSec,
  isVideoMedia,
  LoadedVisualMap,
  prepareExportSafeVisuals,
  renderAnimatedShortFrame,
  seekVideoToTime,
  syncStoryVideoElements,
} from './shortsCanvasRenderer';

export const EXPORT_WIDTH = 1080;
export const EXPORT_HEIGHT = 1920;
export const EXPORT_FPS = 30;

export function getExportDimensions(aspectRatio: AnimatedAspectRatio): {
  width: number;
  height: number;
  label: string;
} {
  if (aspectRatio === '16:9') {
    return { width: 1920, height: 1080, label: '1920×1080 (16:9)' };
  }
  return { width: 1080, height: 1920, label: '1080×1920 (9:16)' };
}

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
  aspectRatio: AnimatedAspectRatio;
  width: number;
  height: number;
  durationSec: number;
  hasAudio: boolean;
  engine: 'webcodecs_mp4' | 'mediarecorder_mp4' | 'mediarecorder_webm';
}

function buildSafeFilename(
  contentMode: AnimatedContentMode,
  title: string,
  width: number,
  height: number,
  durationSec: number,
  ext: 'mp4' | 'webm'
): string {
  const prefix = contentMode === 'quotes' ? 'islamic-quotes' : 'islamic-story';
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return `${prefix}-${width}x${height}-${durationSec}s-${slug || contentMode}.${ext}`;
}

async function selectSupportedAvcCodec(
  width: number,
  height: number
): Promise<string | null> {
  if (typeof VideoEncoder === 'undefined') return null;
  const candidates = [
    'avc1.64002a', // High Profile Level 4.2 (supports 1080p@30 both portrait & landscape)
    'avc1.640028', // High Profile Level 4.0
    'avc1.4d002a', // Main Profile Level 4.2
    'avc1.42002a', // Baseline Profile Level 4.2
    'avc1.42E01E', // Baseline fallback
  ];
  for (const codec of candidates) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate: 6_000_000,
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
  audioEncoder: AudioEncoder,
  signal?: AbortSignal
): Promise<void> {
  const sampleRate = audioBuffer.sampleRate;
  const numberOfChannels = audioBuffer.numberOfChannels;
  const totalFrames = audioBuffer.length;
  const chunkFrames = 4800; // 100ms chunks

  const ch0 = audioBuffer.getChannelData(0);
  const ch1 = numberOfChannels > 1 ? audioBuffer.getChannelData(1) : ch0;

  for (let offset = 0; offset < totalFrames; offset += chunkFrames) {
    if (signal?.aborted) {
      throw new Error('Export cancelled.');
    }
    const count = Math.min(chunkFrames, totalFrames - offset);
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

    if (offset % (chunkFrames * 20) === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }
}

async function exportWithWebCodecsMp4(params: {
  story: AnimatedShortStory;
  imageMap: LoadedVisualMap;
  aspectRatio: AnimatedAspectRatio;
  musicEnabled: boolean;
  musicVolume: number;
  avcCodec: string;
  signal?: AbortSignal;
  onProgress: (info: ExportProgressInfo) => void;
}): Promise<ExportVideoResult> {
  const {
    story,
    imageMap,
    aspectRatio,
    musicEnabled,
    musicVolume,
    avcCodec,
    signal,
    onProgress,
  } = params;

  const { width, height, label: dimLabel } = getExportDimensions(aspectRatio);
  const totalDurationSec = getStoryDurationSec(story);

  onProgress({
    stage: 'audio',
    percent: 4,
    label: musicEnabled
      ? `Preparing soft background music (${totalDurationSec}s)...`
      : `Preparing silent video track (${totalDurationSec}s)...`,
  });

  const aacSupported = await isAacAudioSupported();
  const mixedAudio = aacSupported
    ? await renderOfflineShortsAudioMix({
        story,
        musicEnabled,
        musicVolume,
      })
    : null;
  const includeAudio = Boolean(aacSupported && mixedAudio);

  if (signal?.aborted) {
    throw new Error('Export cancelled.');
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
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
    width,
    height,
    bitrate: 6_000_000,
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
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error(`Could not initialize ${width}×${height} Canvas context.`);
  }

  const totalFrames = totalDurationSec * EXPORT_FPS;
  const frameDurationUs = Math.round(1_000_000 / EXPORT_FPS);
  const sceneDur = getSceneDurationSec(story);

  // Pause all background videos before deterministic frame-by-frame seeking
  for (const media of Object.values(imageMap)) {
    if (isVideoMedia(media) && !media.paused) {
      media.pause();
    }
  }

  let lastSceneIdx = -1;

  try {
    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
      if (signal?.aborted) {
        throw new Error('Export cancelled.');
      }
      if (encoderError) throw encoderError;

      const timeSec = frameIdx / EXPORT_FPS;
      const sceneIdx = Math.min(story.scenes.length - 1, Math.floor(timeSec / sceneDur));
      const sceneChanged = sceneIdx !== lastSceneIdx;
      const activeScene = story.scenes[sceneIdx];
      const activeMedia = activeScene
        ? imageMap[activeScene.customMediaId || activeScene.visualKey] ||
          imageMap[activeScene.visualKey]
        : undefined;

      // On scene entry, ensure outgoing transition video has its final frame ready once
      if (sceneChanged && sceneIdx > 0) {
        const prevScene = story.scenes[sceneIdx - 1];
        const prevMedia = prevScene
          ? imageMap[prevScene.customMediaId || prevScene.visualKey] ||
            imageMap[prevScene.visualKey]
          : undefined;
        if (isVideoMedia(prevMedia) && prevMedia !== activeMedia) {
          await seekVideoToTime(prevMedia, Math.max(0, sceneIdx * sceneDur - 1 / EXPORT_FPS));
        }
      }

      // Seek active video on scene change and every 3rd frame (10fps video updates + 30fps smooth Ken Burns)
      // This prevents long-GOP H.264 decoder stalls while keeping motion fluid & every frame guaranteed decoded
      if (isVideoMedia(activeMedia) && (sceneChanged || frameIdx % 3 === 0)) {
        await seekVideoToTime(activeMedia, timeSec);
      }

      lastSceneIdx = sceneIdx;

      renderAnimatedShortFrame(ctx, width, height, story, imageMap, timeSec);

      const frame = new VideoFrame(canvas, {
        timestamp: frameIdx * frameDurationUs,
        duration: frameDurationUs,
      });
      const keyFrame = frameIdx % (EXPORT_FPS * 2) === 0;
      videoEncoder.encode(frame, { keyFrame });
      frame.close();

      if (frameIdx % 12 === 0) {
        while (videoEncoder.encodeQueueSize > 10) {
          if (signal?.aborted) throw new Error('Export cancelled.');
          await new Promise((r) => setTimeout(r, 8));
        }
        const pct = 8 + Math.round((frameIdx / totalFrames) * 78);
        onProgress({
          stage: 'rendering',
          percent: pct,
          label: `Rendering ${dimLabel} · frame ${frameIdx + 1} / ${totalFrames}`,
        });
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    if (audioEncoder && mixedAudio) {
      onProgress({
        stage: 'muxing',
        percent: 90,
        label: `Encoding background music (${totalDurationSec}s)...`,
      });
      await encodeAudioBufferToAac(mixedAudio, audioEncoder, signal);
      await audioEncoder.flush();
      audioEncoder.close();
      audioEncoder = null;
    }

    onProgress({
      stage: 'muxing',
      percent: 96,
      label: `Finalizing ${dimLabel} MP4...`,
    });

    await videoEncoder.flush();
    videoEncoder.close();
    if (encoderError) throw encoderError;

    muxer.finalize();
    const blob = new Blob([target.buffer], { type: 'video/mp4' });

    onProgress({
      stage: 'muxing',
      percent: 100,
      label: `MP4 Ready (${dimLabel})`,
    });

    return {
      blob,
      filename: buildSafeFilename(
        story.contentMode,
        story.title,
        width,
        height,
        totalDurationSec,
        'mp4'
      ),
      mimeType: 'video/mp4',
      extension: 'mp4',
      aspectRatio,
      width,
      height,
      durationSec: totalDurationSec,
      hasAudio: includeAudio && musicEnabled && musicVolume > 0,
      engine: 'webcodecs_mp4',
    };
  } catch (err) {
    try {
      if (videoEncoder.state !== 'closed') videoEncoder.close();
    } catch {
      // ignore cleanup error
    }
    try {
      if (audioEncoder && audioEncoder.state !== 'closed') audioEncoder.close();
    } catch {
      // ignore cleanup error
    }
    throw err;
  }
}

async function exportWithMediaRecorderFallback(params: {
  story: AnimatedShortStory;
  imageMap: LoadedVisualMap;
  aspectRatio: AnimatedAspectRatio;
  musicEnabled: boolean;
  musicVolume: number;
  signal?: AbortSignal;
  onProgress: (info: ExportProgressInfo) => void;
}): Promise<ExportVideoResult> {
  const {
    story,
    imageMap,
    aspectRatio,
    musicEnabled,
    musicVolume,
    signal,
    onProgress,
  } = params;

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('This browser does not support client-side video export.');
  }

  const { width, height, label: dimLabel } = getExportDimensions(aspectRatio);
  const totalDurationSec = getStoryDurationSec(story);

  const mp4Candidates = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4'];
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
    label: `Preparing ${dimLabel} recorder...`,
  });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Could not initialize Canvas.');

  // Paint frame 0 before starting MediaRecorder so the stream never begins with a blank frame
  const firstScene = story.scenes[0];
  if (firstScene) {
    const firstMedia =
      imageMap[firstScene.customMediaId || firstScene.visualKey] ||
      imageMap[firstScene.visualKey];
    if (isVideoMedia(firstMedia)) {
      await seekVideoToTime(firstMedia, 0);
    }
  }
  renderAnimatedShortFrame(ctx, width, height, story, imageMap, 0);

  const videoStream = canvas.captureStream(EXPORT_FPS);
  const combinedTracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

  let audioCtx: AudioContext | null = null;
  let hasAudio = false;
  const mixedAudio = await renderOfflineShortsAudioMix({
    story,
    musicEnabled,
    musicVolume,
  });

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

  if (mixedAudio && AudioCtx && musicEnabled && musicVolume > 0) {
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
    videoBitsPerSecond: 5_500_000,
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

  await new Promise<void>((resolve, reject) => {
    function step() {
      if (signal?.aborted) {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
        if (audioCtx) audioCtx.close().catch(() => {});
        reject(new Error('Export cancelled.'));
        return;
      }
      const elapsedSec = (performance.now() - startedAt) / 1000;
      if (elapsedSec >= totalDurationSec) {
        syncStoryVideoElements(story, imageMap, totalDurationSec - 0.01, false);
        renderAnimatedShortFrame(ctx!, width, height, story, imageMap, totalDurationSec - 0.01);
        resolve();
        return;
      }
      syncStoryVideoElements(story, imageMap, elapsedSec, true);
      renderAnimatedShortFrame(ctx!, width, height, story, imageMap, elapsedSec);
      const pct = Math.min(98, Math.round((elapsedSec / totalDurationSec) * 98));
      onProgress({
        stage: 'fallback',
        percent: pct,
        label: `Recording ${dimLabel} (${elapsedSec.toFixed(1)}s / ${totalDurationSec}.0s)`,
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
    label: `Ready (${extension.toUpperCase()} · ${dimLabel})`,
  });

  return {
    blob,
    filename: buildSafeFilename(
      story.contentMode,
      story.title,
      width,
      height,
      totalDurationSec,
      extension
    ),
    mimeType: selectedMime,
    extension,
    aspectRatio,
    width,
    height,
    durationSec: totalDurationSec,
    hasAudio,
    engine: extension === 'mp4' ? 'mediarecorder_mp4' : 'mediarecorder_webm',
  };
}

async function ensureExportFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.race([
      Promise.all([
        document.fonts.ready,
        document.fonts.load('700 46px "Noto Sans Devanagari"'),
        document.fonts.load('600 42px "Noto Nastaliq Urdu"'),
        document.fonts.load('700 28px "Cinzel"'),
      ]),
      new Promise<void>((resolve) => window.setTimeout(resolve, 2500)),
    ]);
  } catch {
    // Proceed cleanly even if browser font API rejects
  }
}

/**
 * Exports a real, playable 1080×1920 (9:16 Shorts) OR 1920×1080 (16:9 Long Video)
 * MP4 containing all animated visuals, bilingual Hindi + Urdu Nastaliq text animations,
 * Islamic patterns, transitions, and soft background music ONLY (ZERO voiceover!).
 */
export async function exportAnimatedShortMp4(params: {
  story: AnimatedShortStory;
  imageMap: LoadedVisualMap;
  customMediaList?: UserUploadedMedia[];
  aspectRatio?: AnimatedAspectRatio;
  musicEnabled: boolean;
  musicVolume: number;
  signal?: AbortSignal;
  onProgress: (info: ExportProgressInfo) => void;
}): Promise<ExportVideoResult> {
  const aspectRatio: AnimatedAspectRatio = params.aspectRatio || '9:16';
  const { width, height, label: dimLabel } = getExportDimensions(aspectRatio);

  params.onProgress({
    stage: 'audio',
    percent: 2,
    label: `Loading background images & fonts (${dimLabel})...`,
  });

  // Wait for ALL fonts, background images, 4K posters & local RAM videos before frame 0
  const [, prepared] = await Promise.all([
    ensureExportFontsLoaded(),
    prepareExportSafeVisuals(
      params.story,
      params.customMediaList || [],
      (loaded, total) => {
        const pct = Math.min(7, 2 + Math.round((loaded / Math.max(1, total)) * 5));
        params.onProgress({
          stage: 'audio',
          percent: pct,
          label: `Preparing HD visuals (${loaded}/${total})...`,
        });
      }
    ),
  ]);

  if (params.signal?.aborted) {
    prepared.cleanup();
    throw new Error('Export cancelled.');
  }

  // Prefer the freshly baked, untainted export-safe bitmaps & RAM-cached videos
  const exportImageMap: LoadedVisualMap = {
    ...params.imageMap,
    ...prepared.mediaMap,
  };

  try {
    const avcCodec = await selectSupportedAvcCodec(width, height);

    if (avcCodec && typeof VideoFrame !== 'undefined') {
      try {
        return await exportWithWebCodecsMp4({
          ...params,
          imageMap: exportImageMap,
          aspectRatio,
          avcCodec,
        });
      } catch (err) {
        if (params.signal?.aborted) throw err;
        console.warn('WebCodecs MP4 export failed, switching to MediaRecorder fallback:', err);
      }
    }
    return await exportWithMediaRecorderFallback({
      ...params,
      imageMap: exportImageMap,
      aspectRatio,
    });
  } finally {
    prepared.cleanup();
  }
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
