import { registerAacEncoder } from '@mediabunny/aac-encoder';
import {
  AudioBufferSource,
  BufferTarget,
  canEncodeAudio,
  CanvasSource,
  Mp4OutputFormat,
  Output,
} from 'mediabunny';
import {
  AnimatedAspectRatio,
  AnimatedContentMode,
  AnimatedShortStory,
  UserUploadedMedia,
} from '../types';
import {
  renderOfflineShortsAudioMix,
  VoiceoverMixOptions,
} from './shortsAudioEngine';
import {
  getSceneSliceAtTime,
  getStoryTimeline,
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

interface SelectedAvcConfig {
  codec: string;
  hardwareAcceleration: 'no-preference' | 'prefer-software';
  bitrate: number;
}

let aacEncoderInitPromise: Promise<boolean> | null = null;

/**
 * Ensures genuine AAC-LC (mp4a.40.2) audio encoding is available for MP4 export.
 * Uses native WebCodecs AAC when available, otherwise registers Mediabunny's WASM libavcodec AAC-LC encoder.
 * NEVER falls back to Opus inside an MP4 container (Opus-in-MP4 breaks Android Gallery, WhatsApp, and MediaPlayer).
 */
async function ensureAacLcEncoderReady(): Promise<boolean> {
  if (!aacEncoderInitPromise) {
    aacEncoderInitPromise = (async () => {
      const probeOptions = {
        sampleRate: 48000,
        numberOfChannels: 2,
        bitrate: 128_000,
      };
      try {
        if (await canEncodeAudio('aac', probeOptions)) {
          return true;
        }
      } catch {
        // Native WebCodecs AAC unavailable on this platform — load WASM AAC-LC encoder below
      }
      try {
        registerAacEncoder();
        return await canEncodeAudio('aac', probeOptions);
      } catch (err) {
        console.warn('WASM AAC-LC encoder registration failed:', err);
        return false;
      }
    })();
  }
  return aacEncoderInitPromise;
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
  return `${prefix}-${width}x${height}-${Math.round(durationSec)}s-${slug || contentMode}.${ext}`;
}

/**
 * Selects an Android-universal H.264 (AVC) profile and bitrate.
 * Prefers Main Profile Level 4.2 and Baseline Profile Level 4.2 (universally supported across
 * Android MediaCodec, WhatsApp, YouTube Shorts, Instagram, and iOS), with automatic software
 * encoder fallback when portrait 1080×1920 hardware encoding is unsupported on mobile chips.
 */
async function selectSupportedAvcConfig(
  width: number,
  height: number,
  preferSoftwareOnly = false
): Promise<SelectedAvcConfig | null> {
  if (typeof VideoEncoder === 'undefined') return null;

  const candidates = [
    'avc1.4d002a', // Main Profile Level 4.2 — universal Android/iOS/YouTube Shorts H.264 compatibility
    'avc1.42002a', // Baseline Profile Level 4.2 — budget Android MediaCodec fallback
    'avc1.64002a', // High Profile Level 4.2
    'avc1.4d0028', // Main Profile Level 4.0
    'avc1.42E01E', // Baseline Level 3.0 fallback
  ];

  // Android-friendly bitrates: 5 Mbps for portrait 1080×1920, 7.5 Mbps for landscape 1920×1080
  const targetBitrate = width > height ? 7_500_000 : 5_000_000;
  const accelOrder: Array<'no-preference' | 'prefer-software'> = preferSoftwareOnly
    ? ['prefer-software']
    : ['no-preference', 'prefer-software'];

  for (const hardwareAcceleration of accelOrder) {
    for (const codec of candidates) {
      try {
        const support = await VideoEncoder.isConfigSupported({
          codec,
          width,
          height,
          bitrate: targetBitrate,
          framerate: EXPORT_FPS,
          hardwareAcceleration,
        });
        if (support.supported) {
          return { codec, hardwareAcceleration, bitrate: targetBitrate };
        }
      } catch {
        // try next codec / acceleration mode
      }
    }
  }
  return null;
}

async function exportWithWebCodecsMp4(params: {
  story: AnimatedShortStory;
  imageMap: LoadedVisualMap;
  aspectRatio: AnimatedAspectRatio;
  musicEnabled: boolean;
  musicVolume: number;
  voiceover?: VoiceoverMixOptions;
  avcConfig: SelectedAvcConfig;
  signal?: AbortSignal;
  onProgress: (info: ExportProgressInfo) => void;
}): Promise<ExportVideoResult> {
  const {
    story,
    imageMap,
    aspectRatio,
    musicEnabled,
    musicVolume,
    voiceover,
    avcConfig,
    signal,
    onProgress,
  } = params;

  const { width, height, label: dimLabel } = getExportDimensions(aspectRatio);
  const timeline = getStoryTimeline(story, voiceover);
  const totalDurationSec = timeline.totalDurationSec;
  const hasVoiceTracks = Boolean(
    voiceover?.enabled && voiceover.tracks && Object.keys(voiceover.tracks).length > 0
  );
  const wantsAudio =
    (hasVoiceTracks && (voiceover?.volume ?? 0.92) > 0.005) ||
    (musicEnabled && musicVolume > 0.005);

  onProgress({
    stage: 'audio',
    percent: 4,
    label: hasVoiceTracks
      ? `Mixing AI voiceover & soft background music (${totalDurationSec.toFixed(1)}s)...`
      : musicEnabled
        ? `Preparing soft background music (${totalDurationSec.toFixed(1)}s)...`
        : `Preparing video track (${totalDurationSec.toFixed(1)}s)...`,
  });

  const aacReady = wantsAudio ? await ensureAacLcEncoderReady() : false;
  if (wantsAudio && !aacReady) {
    throw new Error(
      'AAC-LC audio encoder could not be initialized for Android-compatible MP4 export.'
    );
  }

  const mixedAudio =
    wantsAudio && aacReady
      ? await renderOfflineShortsAudioMix({
          story,
          musicEnabled,
          musicVolume,
          voiceover,
        })
      : null;
  const includeAudio = Boolean(aacReady && mixedAudio);

  if (signal?.aborted) {
    throw new Error('Export cancelled.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error(`Could not initialize ${width}×${height} Canvas context.`);
  }

  const target = new BufferTarget();
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    target,
  });

  const videoSource = new CanvasSource(canvas, {
    codec: 'avc',
    fullCodecString: avcConfig.codec,
    bitrate: avcConfig.bitrate,
    keyFrameInterval: 2,
    hardwareAcceleration: avcConfig.hardwareAcceleration,
    latencyMode: 'quality',
  });
  output.addVideoTrack(videoSource, { frameRate: EXPORT_FPS });

  let audioSource: AudioBufferSource | null = null;
  if (includeAudio && mixedAudio) {
    audioSource = new AudioBufferSource({
      codec: 'aac',
      bitrate: 128_000,
    });
    output.addAudioTrack(audioSource);
  }

  await output.start();

  const totalFrames = Math.max(EXPORT_FPS, Math.round(totalDurationSec * EXPORT_FPS));
  const frameDurationSec = 1 / EXPORT_FPS;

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

      const timeSec = frameIdx / EXPORT_FPS;
      const { slice } = getSceneSliceAtTime(story, timeSec, voiceover);
      const sceneIdx = slice ? slice.sceneIndex : 0;
      const sceneChanged = sceneIdx !== lastSceneIdx;
      const activeScene = story.scenes[sceneIdx];
      const activeMedia = activeScene
        ? imageMap[activeScene.customMediaId || activeScene.visualKey] ||
          imageMap[activeScene.visualKey]
        : undefined;

      // On scene entry, ensure outgoing transition video has its final frame ready once
      if (sceneChanged && sceneIdx > 0) {
        const prevScene = story.scenes[sceneIdx - 1];
        const prevSlice = timeline.slices[sceneIdx - 1];
        const prevMedia = prevScene
          ? imageMap[prevScene.customMediaId || prevScene.visualKey] ||
            imageMap[prevScene.visualKey]
          : undefined;
        if (isVideoMedia(prevMedia) && prevMedia !== activeMedia) {
          await seekVideoToTime(
            prevMedia,
            Math.max(0, (prevSlice?.endSec ?? timeSec) - frameDurationSec)
          );
        }
      }

      // Seek active video on scene change and every 5th frame (paired with 30fps canvas camera motion for fast, smooth MP4 export)
      if (isVideoMedia(activeMedia) && (sceneChanged || frameIdx % 5 === 0)) {
        await seekVideoToTime(activeMedia, timeSec);
      }

      lastSceneIdx = sceneIdx;

      renderAnimatedShortFrame(ctx, width, height, story, imageMap, timeSec, voiceover);

      const keyFrame = frameIdx % (EXPORT_FPS * 2) === 0;
      await videoSource.add(timeSec, frameDurationSec, { keyFrame });

      if (frameIdx % 12 === 0) {
        const pct = 8 + Math.round((frameIdx / totalFrames) * 76);
        onProgress({
          stage: 'rendering',
          percent: pct,
          label: `Rendering ${dimLabel} · frame ${frameIdx + 1} / ${totalFrames}`,
        });
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    videoSource.close();

    if (audioSource && mixedAudio) {
      if (signal?.aborted) {
        throw new Error('Export cancelled.');
      }
      onProgress({
        stage: 'muxing',
        percent: 88,
        label: hasVoiceTracks
          ? `Encoding AAC-LC Urdu voiceover & music (${totalDurationSec.toFixed(1)}s)...`
          : `Encoding AAC-LC background music (${totalDurationSec.toFixed(1)}s)...`,
      });
      await audioSource.add(mixedAudio);
      audioSource.close();
    }

    onProgress({
      stage: 'muxing',
      percent: 96,
      label: `Finalizing Android-compatible ${dimLabel} MP4 (H.264 + AAC-LC)...`,
    });

    await output.finalize();
    if (!target.buffer) {
      throw new Error('MP4 finalization produced an empty buffer.');
    }

    const blob = new Blob([target.buffer], { type: 'video/mp4' });

    onProgress({
      stage: 'muxing',
      percent: 100,
      label: `MP4 Ready (${dimLabel} · H.264 + AAC-LC)`,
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
      hasAudio: includeAudio && wantsAudio,
      engine: 'webcodecs_mp4',
    };
  } catch (err) {
    await output.cancel().catch(() => {});
    throw err;
  }
}

async function exportWithMediaRecorderFallback(params: {
  story: AnimatedShortStory;
  imageMap: LoadedVisualMap;
  aspectRatio: AnimatedAspectRatio;
  musicEnabled: boolean;
  musicVolume: number;
  voiceover?: VoiceoverMixOptions;
  signal?: AbortSignal;
  onProgress: (info: ExportProgressInfo) => void;
}): Promise<ExportVideoResult> {
  const {
    story,
    imageMap,
    aspectRatio,
    musicEnabled,
    musicVolume,
    voiceover,
    signal,
    onProgress,
  } = params;

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('This browser does not support client-side video export.');
  }

  const { width, height, label: dimLabel } = getExportDimensions(aspectRatio);
  const totalDurationSec = getStoryTimeline(story, voiceover).totalDurationSec;
  const hasVoiceTracks = Boolean(
    voiceover?.enabled && voiceover.tracks && Object.keys(voiceover.tracks).length > 0
  );
  const wantsAudio =
    (hasVoiceTracks && (voiceover?.volume ?? 0.92) > 0.005) ||
    (musicEnabled && musicVolume > 0.005);

  // STRICT ANDROID RULE: Only record .mp4 via MediaRecorder when the browser explicitly supports H.264 + AAC-LC (mp4a.40.2).
  // Never use bare 'video/mp4' (which Chrome can silently populate with Opus audio inside MP4).
  const mp4Candidates = [
    'video/mp4;codecs=avc1.4d002a,mp4a.40.2',
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a.40.2',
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
  renderAnimatedShortFrame(ctx, width, height, story, imageMap, 0, voiceover);

  const videoStream = canvas.captureStream(EXPORT_FPS);
  const combinedTracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

  let audioCtx: AudioContext | null = null;
  let hasAudio = false;
  const mixedAudio = wantsAudio
    ? await renderOfflineShortsAudioMix({
        story,
        musicEnabled,
        musicVolume,
        voiceover,
      })
    : null;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

  if (mixedAudio && AudioCtx && wantsAudio) {
    audioCtx = new AudioCtx();
    // Explicitly resume AudioContext so Android Chrome & iOS Safari never record silence from a suspended context
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume().catch(() => {});
    }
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
    videoBitsPerSecond: width > height ? 7_000_000 : 5_000_000,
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
        syncStoryVideoElements(story, imageMap, totalDurationSec - 0.01, false, voiceover);
        renderAnimatedShortFrame(
          ctx!,
          width,
          height,
          story,
          imageMap,
          totalDurationSec - 0.01,
          voiceover
        );
        resolve();
        return;
      }
      syncStoryVideoElements(story, imageMap, elapsedSec, true, voiceover);
      renderAnimatedShortFrame(ctx!, width, height, story, imageMap, elapsedSec, voiceover);
      const pct = Math.min(98, Math.round((elapsedSec / totalDurationSec) * 98));
      onProgress({
        stage: 'fallback',
        percent: pct,
        label: `Recording ${dimLabel} (${elapsedSec.toFixed(1)}s / ${totalDurationSec.toFixed(1)}s)`,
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
 * Exports a real, Android-compatible 1080×1920 (9:16 Shorts) OR 1920×1080 (16:9 Long Video)
 * MP4 using H.264 (AVC Main/Baseline) video + genuine AAC-LC (mp4a.40.2) audio — NEVER Opus-in-MP4.
 */
export async function exportAnimatedShortMp4(params: {
  story: AnimatedShortStory;
  imageMap: LoadedVisualMap;
  customMediaList?: UserUploadedMedia[];
  aspectRatio?: AnimatedAspectRatio;
  musicEnabled: boolean;
  musicVolume: number;
  voiceover?: VoiceoverMixOptions;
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

  // Never silently export blank or poor-quality substitute backgrounds if a required visual failed
  if (prepared.failedAssets.length > 0) {
    prepared.cleanup();
    const failedSummary = prepared.failedAssets
      .slice(0, 3)
      .map((a) => `${a.label} (${a.reason})`)
      .join('; ');
    throw new Error(
      `Export stopped: ${prepared.failedAssets.length} required HD background visual(s) could not be loaded: ${failedSummary}. Please retry or swap the scene background.`
    );
  }

  // Use ONLY the freshly verified, untainted export-safe bitmaps & RAM-cached 1080p videos
  const exportImageMap: LoadedVisualMap = {
    ...prepared.mediaMap,
  };

  try {
    const avcConfig = await selectSupportedAvcConfig(width, height, false);

    if (avcConfig && typeof VideoFrame !== 'undefined') {
      try {
        return await exportWithWebCodecsMp4({
          ...params,
          imageMap: exportImageMap,
          aspectRatio,
          avcConfig,
        });
      } catch (err) {
        if (params.signal?.aborted) throw err;
        // On some Android devices, hardware portrait 1080×1920 H.264 fails mid-init; retry once with software H.264!
        if (avcConfig.hardwareAcceleration !== 'prefer-software') {
          const softwareAvc = await selectSupportedAvcConfig(width, height, true);
          if (softwareAvc) {
            try {
              console.warn(
                'Hardware H.264 MP4 encode failed, retrying with Android-safe software H.264 + AAC-LC:',
                err
              );
              return await exportWithWebCodecsMp4({
                ...params,
                imageMap: exportImageMap,
                aspectRatio,
                avcConfig: softwareAvc,
              });
            } catch (swErr) {
              if (params.signal?.aborted) throw swErr;
              console.warn('Software WebCodecs MP4 export failed, switching to MediaRecorder fallback:', swErr);
            }
          }
        } else {
          console.warn('WebCodecs MP4 export failed, switching to MediaRecorder fallback:', err);
        }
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
