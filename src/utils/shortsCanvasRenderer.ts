import { ANIMATED_VISUAL_CATALOG } from '../data/animatedShortsCatalog';
import {
  AnimatedAmbientEffect,
  AnimatedShortScene,
  AnimatedShortStory,
  AnimatedVisualKey,
  FailedVisualAsset,
  GoldenLightPreset,
  SceneVoiceoverTrack,
  UserUploadedMedia,
} from '../types';

const MIN_CATALOG_WIDTH = 640;
const MIN_CATALOG_HEIGHT = 360;

export const DEFAULT_STORY_SCENE_DURATION_SEC = 5;
export const DEFAULT_QUOTE_SCENE_DURATION_SEC = 6;
export const TRANSITION_DURATION_SEC = 0.72;
export const VOICEOVER_LEAD_IN_SEC = 0.35;
export const VOICEOVER_TAIL_PAUSE_SEC = 0.45;

export interface SceneTimelineSlice {
  sceneIndex: number;
  sceneNumber: number;
  startSec: number;
  endSec: number;
  durationSec: number;
  voiceTrack?: SceneVoiceoverTrack;
}

export interface VoiceoverPlaybackOptions {
  enabled: boolean;
  tracks?: Record<number, SceneVoiceoverTrack>;
  speed?: number;
}

export function getSceneDurationSec(story: AnimatedShortStory | null | undefined): number {
  if (!story) return DEFAULT_STORY_SCENE_DURATION_SEC;
  if (typeof story.sceneDurationSec === 'number' && story.sceneDurationSec >= 3) {
    return story.sceneDurationSec;
  }
  return story.contentMode === 'quotes'
    ? DEFAULT_QUOTE_SCENE_DURATION_SEC
    : DEFAULT_STORY_SCENE_DURATION_SEC;
}

export function clampVoiceSpeed(speed?: number): number {
  if (typeof speed !== 'number' || !Number.isFinite(speed)) return 1.0;
  return Math.max(0.75, Math.min(1.35, speed));
}

export function getStoryTimeline(
  story: AnimatedShortStory | null | undefined,
  voiceover?: VoiceoverPlaybackOptions
): { slices: SceneTimelineSlice[]; totalDurationSec: number; voiceSynced: boolean } {
  if (!story || !Array.isArray(story.scenes) || story.scenes.length === 0) {
    return { slices: [], totalDurationSec: 20, voiceSynced: false };
  }

  const baseDur = getSceneDurationSec(story);
  const speed = clampVoiceSpeed(voiceover?.speed);
  const tracks = voiceover?.enabled ? voiceover.tracks : undefined;
  const hasAnyVoice = Boolean(tracks && Object.keys(tracks).length > 0);

  let cursor = 0;
  const slices: SceneTimelineSlice[] = story.scenes.map((scene, idx) => {
    const track = hasAnyVoice ? tracks?.[scene.sceneNumber] : undefined;
    const durationSec =
      track && track.durationSec > 0.2
        ? Math.max(
            3.2,
            Number((VOICEOVER_LEAD_IN_SEC + track.durationSec / speed + VOICEOVER_TAIL_PAUSE_SEC).toFixed(2))
          )
        : baseDur;
    const startSec = Number(cursor.toFixed(3));
    const endSec = Number((cursor + durationSec).toFixed(3));
    cursor = endSec;
    return {
      sceneIndex: idx,
      sceneNumber: scene.sceneNumber,
      startSec,
      endSec,
      durationSec,
      voiceTrack: track,
    };
  });

  return {
    slices,
    totalDurationSec: Number(cursor.toFixed(2)),
    voiceSynced: hasAnyVoice,
  };
}

export function getSceneSliceAtTime(
  story: AnimatedShortStory | null | undefined,
  timeSec: number,
  voiceover?: VoiceoverPlaybackOptions
): { slice: SceneTimelineSlice | null; totalDurationSec: number; localTimeSec: number } {
  const { slices, totalDurationSec } = getStoryTimeline(story, voiceover);
  if (slices.length === 0) {
    return { slice: null, totalDurationSec, localTimeSec: 0 };
  }
  const clamped = Math.max(0, Math.min(totalDurationSec - 0.001, timeSec));
  for (const slice of slices) {
    if (clamped < slice.endSec) {
      return {
        slice,
        totalDurationSec,
        localTimeSec: Math.max(0, clamped - slice.startSec),
      };
    }
  }
  const last = slices[slices.length - 1];
  return {
    slice: last,
    totalDurationSec,
    localTimeSec: Math.max(0, clamped - last.startSec),
  };
}

export function getStoryDurationSec(
  story: AnimatedShortStory | null | undefined,
  voiceover?: VoiceoverPlaybackOptions
): number {
  return getStoryTimeline(story, voiceover).totalDurationSec;
}

export function getActiveSpokenLineIndex(
  track: SceneVoiceoverTrack | undefined,
  sceneLocalTimeSec: number,
  voiceSpeed = 1.0
): { lineIndex: number; lineProgress: number } {
  if (!track || !track.lines || track.lines.length === 0) {
    return { lineIndex: -1, lineProgress: 0 };
  }
  const speed = clampVoiceSpeed(voiceSpeed);
  const voiceElapsed = (sceneLocalTimeSec - VOICEOVER_LEAD_IN_SEC) * speed;
  if (voiceElapsed <= 0) {
    return { lineIndex: 0, lineProgress: 0 };
  }
  for (let i = 0; i < track.lines.length; i++) {
    const line = track.lines[i];
    if (voiceElapsed <= line.endSec || i === track.lines.length - 1) {
      const span = Math.max(0.15, line.endSec - line.startSec);
      const prog = Math.max(0, Math.min(1, (voiceElapsed - line.startSec) / span));
      return { lineIndex: i, lineProgress: prog };
    }
  }
  return { lineIndex: track.lines.length - 1, lineProgress: 1 };
}

export type LoadedMediaItem = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement;
export type LoadedVisualMap = Record<string, LoadedMediaItem>;

const DEFAULT_FALLBACK_KEY = '__default_fallback__';

export function getPosterFallbackKey(key: string): string {
  return `__poster__:${key}`;
}

export function getLastFrameKey(key: string): string {
  return `__lastframe__:${key}`;
}

export function isVideoMedia(item: LoadedMediaItem | undefined): item is HTMLVideoElement {
  return typeof HTMLVideoElement !== 'undefined' && item instanceof HTMLVideoElement;
}

export function isCanvasMedia(item: LoadedMediaItem | undefined): item is HTMLCanvasElement {
  return typeof HTMLCanvasElement !== 'undefined' && item instanceof HTMLCanvasElement;
}

function getMediaDimensions(media: LoadedMediaItem | undefined): { width: number; height: number } {
  if (!media) return { width: 0, height: 0 };
  if (isVideoMedia(media)) {
    return { width: media.videoWidth || 0, height: media.videoHeight || 0 };
  }
  if (isCanvasMedia(media)) {
    return { width: media.width || 0, height: media.height || 0 };
  }
  return {
    width: media.naturalWidth || media.width || 0,
    height: media.naturalHeight || media.height || 0,
  };
}

function isLocalOrInlineUrl(src: string): boolean {
  return src.startsWith('blob:') || src.startsWith('data:');
}

function decodeImageElement(
  src: string,
  useAnonymousCors: boolean
): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (useAnonymousCors && !isLocalOrInlineUrl(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.decoding = 'async';

    let settled = false;
    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };

    const timer = window.setTimeout(() => {
      if (img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
        finish(img);
      } else {
        finish(null);
      }
    }, 12_000);

    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode();
        }
      } catch {
        // decode() may reject on already-decoded images in some browsers; naturalWidth check below is authoritative
      }
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        finish(img);
      } else {
        finish(null);
      }
    };
    img.onerror = () => finish(null);
    img.src = src;
  });
}

function bakeImageToUntaintedCanvas(img: HTMLImageElement): HTMLCanvasElement | null {
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  if (!natW || !natH) return null;

  // Cap cached bitmap long edge at 1920px (full 1080p native resolution) for crisp sharpness & Android RAM safety
  const maxDim = 1920;
  const scale = Math.min(1, maxDim / Math.max(natW, natH));
  const targetW = Math.max(1, Math.round(natW * scale));
  const targetH = Math.max(1, Math.round(natH * scale));

  const offscreen = document.createElement('canvas');
  offscreen.width = targetW;
  offscreen.height = targetH;
  const ctx = offscreen.getContext('2d', { alpha: false });
  if (!ctx) return null;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#030E0A';
  ctx.fillRect(0, 0, targetW, targetH);

  try {
    ctx.drawImage(img, 0, 0, targetW, targetH);
    // Verify canvas is 100% untainted (throws SecurityError if CORS failed)
    ctx.getImageData(0, 0, 1, 1);
    return offscreen;
  } catch {
    return null;
  }
}

async function fetchAsObjectUrl(src: string): Promise<string | null> {
  if (!src || isLocalOrInlineUrl(src)) return null;
  const attempts: RequestInit[] = [
    { mode: 'cors', credentials: 'same-origin', cache: 'default' },
    { cache: 'no-cache' },
  ];
  for (const init of attempts) {
    try {
      const res = await fetch(src, init);
      if (!res.ok) continue;
      const blob = await res.blob();
      if (blob.size > 0) {
        return URL.createObjectURL(blob);
      }
    } catch {
      // Try next strategy
    }
  }
  return null;
}

/**
 * Loads an image into a fully decoded, 100% CORS-safe, untainted offscreen HTMLCanvasElement.
 * Converts network/cross-origin images via fetch -> Blob -> local blob: URL -> decode -> canvas,
 * bypassing browser non-CORS cache poisoning and guaranteeing frames never taint MP4 export.
 */
export async function loadExportSafeImage(src: string): Promise<HTMLCanvasElement | null> {
  if (!src) return null;

  // 1. User-uploaded blob: or data: URLs — never set crossOrigin
  if (isLocalOrInlineUrl(src)) {
    const localImg = await decodeImageElement(src, false);
    return localImg ? bakeImageToUntaintedCanvas(localImg) : null;
  }

  // 2. Primary export-safe path: fetch -> Blob -> local blob: ObjectURL -> decode -> bake -> revoke
  const blobUrl = await fetchAsObjectUrl(src);
  if (blobUrl) {
    try {
      const blobImg = await decodeImageElement(blobUrl, false);
      if (blobImg) {
        const baked = bakeImageToUntaintedCanvas(blobImg);
        if (baked) return baked;
      }
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
  }

  // 3. Fallback: cache-busted anonymous CORS Image (avoids poisoned non-CORS browser cache entry)
  const sep = src.includes('?') ? '&' : '?';
  const corsImg = await decodeImageElement(`${src}${sep}export_cors=1`, true);
  if (corsImg) {
    const baked = bakeImageToUntaintedCanvas(corsImg);
    if (baked) return baked;
  }

  // 4. Direct anonymous CORS Image fallback
  const directCorsImg = await decodeImageElement(src, true);
  if (directCorsImg) {
    const baked = bakeImageToUntaintedCanvas(directCorsImg);
    if (baked) return baked;
  }

  return null;
}

export async function loadSingleImage(src: string): Promise<LoadedMediaItem | null> {
  if (!src) return null;
  if (isLocalOrInlineUrl(src)) {
    return decodeImageElement(src, false);
  }
  const corsImg = await decodeImageElement(src, true);
  if (corsImg) return corsImg;

  // Bypass non-CORS browser cache collision via fetch -> Blob -> untainted canvas
  const baked = await loadExportSafeImage(src);
  if (baked) return baked;

  // Last resort for live preview only
  return decodeImageElement(src, false);
}

function waitForVideoReadyFrame(
  video: HTMLVideoElement,
  timeoutMs = 8000
): Promise<boolean> {
  return new Promise((resolve) => {
    if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
      resolve(true);
      return;
    }

    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeEventListener('loadeddata', onReady);
      video.removeEventListener('canplay', onReady);
      video.removeEventListener('seeked', onReady);
      video.removeEventListener('loadedmetadata', onMetadata);
      video.removeEventListener('error', onError);
      resolve(ok);
    };

    const onReady = () => {
      if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        finish(true);
      }
    };

    const onMetadata = () => {
      if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        finish(true);
        return;
      }
      // Nudge decoder to produce frame 0 on paused/detached video elements
      try {
        video.currentTime = 0.01;
      } catch {
        // ignore
      }
    };

    const onError = () => finish(false);

    const timer = window.setTimeout(() => {
      finish(video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0);
    }, timeoutMs);

    video.addEventListener('loadeddata', onReady);
    video.addEventListener('canplay', onReady);
    video.addEventListener('seeked', onReady);
    video.addEventListener('loadedmetadata', onMetadata);
    video.addEventListener('error', onError);
  });
}

function isVideoDrawableAndUntainted(video: HTMLVideoElement): boolean {
  if (video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) {
    return false;
  }
  try {
    const probe = document.createElement('canvas');
    probe.width = 4;
    probe.height = 4;
    const pctx = probe.getContext('2d');
    if (!pctx) return false;
    pctx.drawImage(video, 0, 0, 4, 4);
    pctx.getImageData(0, 0, 1, 1);
    return true;
  } catch {
    return false;
  }
}

export async function loadExportSafeVideo(
  src: string,
  cleanupUrls: string[]
): Promise<HTMLVideoElement | null> {
  if (!src) return null;

  let effectiveSrc = src;
  // Pull network video into RAM as a local blob: URL so frame-by-frame seeking is instant & 100% CORS-safe
  if (!isLocalOrInlineUrl(src)) {
    const localBlobUrl = await fetchAsObjectUrl(src);
    if (localBlobUrl) {
      cleanupUrls.push(localBlobUrl);
      effectiveSrc = localBlobUrl;
    }
  }

  const video = document.createElement('video');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'auto';
  if (!isLocalOrInlineUrl(effectiveSrc)) {
    video.crossOrigin = 'anonymous';
  }
  video.src = effectiveSrc;

  try {
    video.load();
  } catch {
    // ignore
  }

  const ready = await waitForVideoReadyFrame(video, 8500);
  if (!ready || !isVideoDrawableAndUntainted(video)) {
    return null;
  }
  return video;
}

export async function loadSingleVideo(
  src: string,
  fallbackPosterSrc?: string
): Promise<LoadedMediaItem | null> {
  const video = document.createElement('video');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'auto';
  if (!isLocalOrInlineUrl(src)) {
    video.crossOrigin = 'anonymous';
  }
  video.src = src;
  try {
    video.load();
  } catch {
    // ignore
  }

  const ready = await waitForVideoReadyFrame(video, 5500);
  if (ready && video.videoWidth > 0 && video.videoHeight > 0) {
    return video;
  }
  if (fallbackPosterSrc) {
    return loadSingleImage(fallbackPosterSrc);
  }
  return null;
}

export async function preloadSingleCustomMedia(
  media: UserUploadedMedia
): Promise<LoadedMediaItem | null> {
  if (media.mediaType === 'video') {
    return loadSingleVideo(media.src);
  }
  return loadSingleImage(media.src);
}

export interface PreloadVisualsReport {
  mediaMap: LoadedVisualMap;
  failedAssets: FailedVisualAsset[];
}

export async function preloadStoryVisualsWithReport(
  visualKeys: AnimatedVisualKey[],
  customMediaList: UserUploadedMedia[] = []
): Promise<PreloadVisualsReport> {
  const uniqueKeys = Array.from(new Set(visualKeys));
  const mediaMap: LoadedVisualMap = {};
  const failedAssets: FailedVisualAsset[] = [];

  await Promise.all(
    uniqueKeys.map(async (key) => {
      const asset = ANIMATED_VISUAL_CATALOG[key];
      if (!asset) {
        failedAssets.push({
          key,
          label: key,
          src: '',
          reason: 'Visual key not found in catalog.',
        });
        return;
      }
      if (asset.mediaType === 'video') {
        const [videoItem, posterItem] = await Promise.all([
          loadSingleVideo(asset.src, asset.posterSrc),
          asset.posterSrc ? loadSingleImage(asset.posterSrc) : Promise.resolve(null),
        ]);
        if (posterItem) mediaMap[getPosterFallbackKey(key)] = posterItem;
        const chosen = videoItem || posterItem;
        const dim = getMediaDimensions(chosen || undefined);
        if (chosen && dim.width >= MIN_CATALOG_WIDTH && dim.height >= MIN_CATALOG_HEIGHT) {
          mediaMap[key] = chosen;
        } else {
          failedAssets.push({
            key,
            label: asset.label.en,
            src: asset.src,
            reason: 'Could not load HD video clip or poster at required resolution.',
          });
        }
      } else {
        const imgItem = await loadSingleImage(asset.src);
        const dim = getMediaDimensions(imgItem || undefined);
        if (imgItem && dim.width >= MIN_CATALOG_WIDTH && dim.height >= MIN_CATALOG_HEIGHT) {
          mediaMap[key] = imgItem;
        } else {
          failedAssets.push({
            key,
            label: asset.label.en,
            src: asset.src,
            reason: imgItem
              ? `Source resolution (${dim.width}×${dim.height}) is below HD quality standard.`
              : 'Could not load HD background photograph.',
          });
        }
      }
    })
  );

  await Promise.all(
    customMediaList.map(async (custom) => {
      const item = await preloadSingleCustomMedia(custom);
      if (item) {
        mediaMap[custom.id] = item;
      } else {
        failedAssets.push({
          key: custom.id,
          label: custom.name,
          src: custom.src,
          reason: 'Uploaded media file could not be decoded.',
        });
      }
    })
  );

  return { mediaMap, failedAssets };
}

export async function preloadStoryVisuals(
  visualKeys: AnimatedVisualKey[],
  customMediaList: UserUploadedMedia[] = []
): Promise<LoadedVisualMap> {
  const { mediaMap } = await preloadStoryVisualsWithReport(visualKeys, customMediaList);
  return mediaMap;
}

export interface PreparedExportVisuals {
  mediaMap: LoadedVisualMap;
  cleanup: () => void;
  totalAssets: number;
  readyAssets: number;
  failedAssets: FailedVisualAsset[];
}

/**
 * Prepares 100% export-safe, decoded, untainted Canvas bitmaps & RAM-cached 1080p Blob videos
 * for EVERY scene before frame 0 of MP4 encoding begins.
 * Reports any asset that fails to load or fails minimum quality checks instead of silently
 * substituting an unrelated or low-resolution fallback image.
 */
export async function prepareExportSafeVisuals(
  story: AnimatedShortStory,
  customMediaList: UserUploadedMedia[] = [],
  onAssetProgress?: (loaded: number, total: number) => void
): Promise<PreparedExportVisuals> {
  const cleanupUrls: string[] = [];
  const mediaMap: LoadedVisualMap = {};
  const failedAssets: FailedVisualAsset[] = [];

  const uniqueVisualKeys = Array.from(new Set(story.scenes.map((s) => s.visualKey)));
  const referencedCustomIds = new Set(
    story.scenes.map((s) => s.customMediaId).filter((id): id is string => Boolean(id))
  );
  const activeCustomMedia = customMediaList.filter((m) => referencedCustomIds.has(m.id));

  const totalTasks = Math.max(1, uniqueVisualKeys.length + activeCustomMedia.length);
  let completedTasks = 0;
  let readyAssets = 0;
  const tick = () => {
    completedTasks += 1;
    onAssetProgress?.(completedTasks, totalTasks);
  };

  // Load all catalog visual keys (both 1080p video + HD poster, or HD photo baked to untainted canvas)
  await Promise.all(
    uniqueVisualKeys.map(async (key) => {
      const asset = ANIMATED_VISUAL_CATALOG[key];
      if (!asset) {
        failedAssets.push({
          key,
          label: key,
          src: '',
          reason: 'Unknown visual key referenced by scene.',
        });
        tick();
        return;
      }

      if (asset.mediaType === 'video') {
        const [posterCanvas, videoEl] = await Promise.all([
          asset.posterSrc ? loadExportSafeImage(asset.posterSrc) : Promise.resolve(null),
          loadExportSafeVideo(asset.src, cleanupUrls),
        ]);
        if (posterCanvas) {
          mediaMap[getPosterFallbackKey(key)] = posterCanvas;
        }
        if (videoEl && videoEl.videoWidth >= MIN_CATALOG_WIDTH && videoEl.videoHeight >= MIN_CATALOG_HEIGHT) {
          mediaMap[key] = videoEl;
          readyAssets += 1;
        } else if (
          posterCanvas &&
          posterCanvas.width >= MIN_CATALOG_WIDTH &&
          posterCanvas.height >= MIN_CATALOG_HEIGHT
        ) {
          // Browser cannot hardware-decode this MP4 clip for canvas export; use its verified matching HD poster
          mediaMap[key] = posterCanvas;
          readyAssets += 1;
        } else {
          failedAssets.push({
            key,
            label: asset.label.en,
            src: asset.src,
            reason: 'Failed to decode 1080p video clip and its matching HD poster for export.',
          });
        }
      } else {
        const baked = await loadExportSafeImage(asset.src);
        if (baked && baked.width >= MIN_CATALOG_WIDTH && baked.height >= MIN_CATALOG_HEIGHT) {
          mediaMap[key] = baked;
          readyAssets += 1;
        } else {
          failedAssets.push({
            key,
            label: asset.label.en,
            src: asset.src,
            reason: baked
              ? `Image resolution (${baked.width}×${baked.height}) is below HD export standard.`
              : 'Failed to load export-safe HD photograph (network or CORS error).',
          });
        }
      }
      tick();
    })
  );

  // Load all user-uploaded custom images/videos referenced by any scene
  await Promise.all(
    activeCustomMedia.map(async (custom) => {
      if (custom.mediaType === 'video') {
        const videoEl = await loadExportSafeVideo(custom.src, cleanupUrls);
        if (videoEl) {
          mediaMap[custom.id] = videoEl;
          readyAssets += 1;
        } else {
          failedAssets.push({
            key: custom.id,
            label: custom.name,
            src: custom.src,
            reason: 'Uploaded video could not be decoded for MP4 export.',
          });
        }
      } else {
        const baked = await loadExportSafeImage(custom.src);
        if (baked) {
          mediaMap[custom.id] = baked;
          readyAssets += 1;
        } else {
          failedAssets.push({
            key: custom.id,
            label: custom.name,
            src: custom.src,
            reason: 'Uploaded photo could not be decoded for MP4 export.',
          });
        }
      }
      tick();
    })
  );

  const cleanup = () => {
    for (const item of Object.values(mediaMap)) {
      if (isVideoMedia(item)) {
        try {
          item.pause();
          item.removeAttribute('src');
          item.load();
        } catch {
          // ignore
        }
      }
    }
    for (const url of cleanupUrls) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    }
  };

  return {
    mediaMap,
    cleanup,
    totalAssets: uniqueVisualKeys.length + activeCustomMedia.length,
    readyAssets,
    failedAssets,
  };
}

export async function seekVideoToTime(
  video: HTMLVideoElement,
  targetSec: number
): Promise<void> {
  const duration = Number.isFinite(video.duration) && video.duration > 0.1 ? video.duration : 8;
  const wrapped = ((targetSec % duration) + duration) % duration;
  if (Math.abs(video.currentTime - wrapped) < 0.016 && video.readyState >= 2) {
    return;
  }

  await new Promise<void>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('loadeddata', onCanPlay);
      window.clearTimeout(timer);
      resolve();
    };

    const onCanPlay = () => {
      if (video.readyState >= 2 && !video.seeking) {
        finish();
      }
    };

    const onSeeked = () => {
      if (video.readyState >= 2) {
        finish();
      } else {
        // Wait briefly for decoded frame data if seeked fired at HAVE_METADATA
        video.addEventListener('canplay', onCanPlay);
        video.addEventListener('loadeddata', onCanPlay);
      }
    };

    const timer = window.setTimeout(finish, 500);
    video.addEventListener('seeked', onSeeked);
    try {
      video.currentTime = wrapped;
    } catch {
      finish();
    }
  });
}

export function syncStoryVideoElements(
  story: AnimatedShortStory | null,
  mediaMap: LoadedVisualMap,
  timeSec: number,
  isPlaying: boolean,
  voiceover?: VoiceoverPlaybackOptions
) {
  if (!story || story.scenes.length === 0) return;
  const { slice } = getSceneSliceAtTime(story, timeSec, voiceover);
  const sceneIndex = slice ? slice.sceneIndex : 0;
  const activeScene = story.scenes[sceneIndex];
  const nextScene = story.scenes[Math.min(story.scenes.length - 1, sceneIndex + 1)];
  const activeIds = new Set<string>();
  if (activeScene) activeIds.add(activeScene.customMediaId || activeScene.visualKey);
  if (nextScene) activeIds.add(nextScene.customMediaId || nextScene.visualKey);

  for (const [key, media] of Object.entries(mediaMap)) {
    if (!isVideoMedia(media)) continue;
    if (activeIds.has(key)) {
      if (isPlaying) {
        if (media.paused) {
          media.play().catch(() => {
            // Autoplay fallback handled by frame seek if needed
          });
        }
      } else {
        if (!media.paused) media.pause();
        const dur = Number.isFinite(media.duration) && media.duration > 0.1 ? media.duration : 8;
        const target = ((timeSec % dur) + dur) % dur;
        if (Math.abs(media.currentTime - target) > 0.15) {
          try {
            media.currentTime = target;
          } catch {
            // ignore
          }
        }
      }
    } else if (!media.paused) {
      media.pause();
    }
  }
}

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function easeInOutSine(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return -(Math.cos(Math.PI * clamped) - 1) / 2;
}

function drawEightPointIslamicStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
) {
  ctx.beginPath();
  const points = 16;
  for (let i = 0; i < points; i++) {
    const angle = (i * Math.PI) / 8 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function snapshotVideoFrame(
  video: HTMLVideoElement,
  cacheKey: string,
  imageMap: LoadedVisualMap
) {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh || video.readyState < 2) return;

  let cached = imageMap[cacheKey];
  const currentStamp = Math.round(video.currentTime * 30);
  if (
    isCanvasMedia(cached) &&
    cached.width === vw &&
    cached.height === vh &&
    cached.dataset.snapFrame === String(currentStamp)
  ) {
    return;
  }

  if (!isCanvasMedia(cached) || cached.width !== vw || cached.height !== vh) {
    const snap = document.createElement('canvas');
    snap.width = vw;
    snap.height = vh;
    imageMap[cacheKey] = snap;
    cached = snap;
  }
  const sctx = cached.getContext('2d', { alpha: false });
  if (!sctx) return;
  try {
    sctx.drawImage(video, 0, 0, vw, vh);
    cached.dataset.snapFrame = String(currentStamp);
  } catch {
    // ignore transient video decode glitch
  }
}

function resolveDrawableSceneMedia(
  scene: AnimatedShortScene,
  imageMap: LoadedVisualMap
): { media: LoadedMediaItem | null; isLiveVideo: boolean; srcW: number; srcH: number } {
  const mediaKey = scene.customMediaId || scene.visualKey;
  const primary = imageMap[mediaKey] || imageMap[scene.visualKey];

  if (primary) {
    if (isVideoMedia(primary)) {
      if (primary.readyState >= 2 && primary.videoWidth > 0 && primary.videoHeight > 0) {
        return {
          media: primary,
          isLiveVideo: true,
          srcW: primary.videoWidth,
          srcH: primary.videoHeight,
        };
      }
      // Video momentarily seeking/buffering: use its last decoded frame or 4K poster photo immediately
      const lastFrame = imageMap[getLastFrameKey(mediaKey)];
      const lfDim = getMediaDimensions(lastFrame);
      if (lastFrame && lfDim.width > 0 && lfDim.height > 0) {
        return { media: lastFrame, isLiveVideo: true, srcW: lfDim.width, srcH: lfDim.height };
      }
    } else {
      const dim = getMediaDimensions(primary);
      if (dim.width > 0 && dim.height > 0) {
        return { media: primary, isLiveVideo: false, srcW: dim.width, srcH: dim.height };
      }
    }
  }

  // Fallback chain: scene 4K poster -> guaranteed Makkah Kaaba fallback bitmap
  const poster = imageMap[getPosterFallbackKey(scene.visualKey)];
  const pDim = getMediaDimensions(poster);
  if (poster && pDim.width > 0 && pDim.height > 0) {
    return { media: poster, isLiveVideo: false, srcW: pDim.width, srcH: pDim.height };
  }

  const def = imageMap[DEFAULT_FALLBACK_KEY];
  const dDim = getMediaDimensions(def);
  if (def && dDim.width > 0 && dDim.height > 0) {
    return { media: def, isLiveVideo: false, srcW: dDim.width, srcH: dDim.height };
  }

  return { media: null, isLiveVideo: false, srcW: 0, srcH: 0 };
}

function drawSceneVisualLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: AnimatedShortScene,
  imageMap: LoadedVisualMap,
  progress: number,
  isQuotesMode: boolean,
  extraZoom = 0
) {
  const asset =
    ANIMATED_VISUAL_CATALOG[scene.visualKey] || ANIMATED_VISUAL_CATALOG.makkah_kaaba_night;
  const mediaKey = scene.customMediaId || scene.visualKey;
  const eased = easeInOutSine(progress);

  const resolved = resolveDrawableSceneMedia(scene, imageMap);
  const { media, isLiveVideo, srcW, srcH } = resolved;

  if (!media || srcW === 0 || srcH === 0) {
    const bg = ctx.createLinearGradient(0, 0, width * 0.4, height);
    bg.addColorStop(0, '#041812');
    bg.addColorStop(0.5, '#0A2E22');
    bg.addColorStop(1, '#030E0A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  // Natural cinema-camera choreography (drone aerial, smooth push-in/pull-out, gimbal pan)
  // Live 1080p MP4 clips already carry embedded 30fps lens drift, so we apply subtle stabilizing parallax
  const baseScale = Math.max(width / srcW, height / srcH);
  const motionScale = isLiveVideo ? 0.36 : 1.0;
  let zoom = 1.06;
  let panXRatio = 0;
  let panYRatio = 0;

  switch (scene.cameraMotion) {
    case 'drone_aerial':
      zoom = 1.04 + (0.14 - eased * 0.11) * motionScale + extraZoom;
      panXRatio = (-0.055 + eased * 0.11) * motionScale;
      panYRatio = (-0.022 + eased * 0.044) * motionScale;
      break;
    case 'zoom_in':
      zoom = 1.02 + eased * 0.13 * motionScale + extraZoom;
      panXRatio = (eased - 0.5) * 0.024 * motionScale;
      panYRatio = (-0.012 + eased * 0.024) * motionScale;
      break;
    case 'pan_right':
      zoom = 1.07 + 0.07 * motionScale + extraZoom;
      panXRatio = (-0.055 + eased * 0.11) * motionScale;
      panYRatio = Math.sin(progress * Math.PI) * 0.01 * motionScale;
      break;
    case 'pan_left':
      zoom = 1.07 + 0.07 * motionScale + extraZoom;
      panXRatio = (0.055 - eased * 0.11) * motionScale;
      panYRatio = -Math.sin(progress * Math.PI) * 0.01 * motionScale;
      break;
    case 'zoom_out_parallax':
    default:
      zoom = 1.05 + (0.13 - eased * 0.11) * motionScale + extraZoom;
      panXRatio = (0.5 - eased) * 0.028 * motionScale;
      panYRatio = (0.016 - eased * 0.028) * motionScale;
      break;
  }

  const drawW = srcW * baseScale * zoom;
  const drawH = srcH * baseScale * zoom;
  const maxOffsetX = Math.max(0, (drawW - width) / 2);
  const maxOffsetY = Math.max(0, (drawH - height) / 2);

  const dx = (width - drawW) / 2 + Math.max(-maxOffsetX, Math.min(maxOffsetX, panXRatio * width));
  const dy = (height - drawH) / 2 + Math.max(-maxOffsetY, Math.min(maxOffsetY, panYRatio * height));

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  let drewPrimary = false;
  try {
    ctx.drawImage(media, dx, dy, drawW, drawH);
    drewPrimary = true;
    if (isVideoMedia(media)) {
      snapshotVideoFrame(media, getLastFrameKey(mediaKey), imageMap);
    }
  } catch {
    drewPrimary = false;
  }

  if (!drewPrimary) {
    const fallback =
      imageMap[getLastFrameKey(mediaKey)] ||
      imageMap[getPosterFallbackKey(scene.visualKey)] ||
      imageMap[DEFAULT_FALLBACK_KEY];
    const fDim = getMediaDimensions(fallback);
    if (fallback && fDim.width > 0 && fDim.height > 0) {
      const fScale = Math.max(width / fDim.width, height / fDim.height) * zoom;
      const fW = fDim.width * fScale;
      const fH = fDim.height * fScale;
      ctx.drawImage(fallback, (width - fW) / 2, (height - fH) / 2, fW, fH);
    }
  }

  // Natural DSLR color preservation — light warm-obsidian cinema veil without muddying real colors
  ctx.fillStyle = scene.customMediaId ? 'rgba(4, 14, 11, 0.18)' : asset.tint;
  ctx.fillRect(0, 0, width, height);

  if (isQuotesMode) {
    // Optical cinema lens vignette: keeps full DSLR clarity in center while framing golden Hindi + Urdu typography
    const radial = ctx.createRadialGradient(
      width / 2,
      height * 0.48,
      Math.min(width, height) * 0.14,
      width / 2,
      height * 0.5,
      Math.max(width, height) * 0.74
    );
    radial.addColorStop(0, 'rgba(3, 12, 9, 0.24)');
    radial.addColorStop(0.58, 'rgba(3, 12, 9, 0.46)');
    radial.addColorStop(1, 'rgba(2, 8, 6, 0.78)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, width, height);
  } else {
    const isLandscape = width > height;
    const topH = height * (isLandscape ? 0.24 : 0.28);
    const topShade = ctx.createLinearGradient(0, 0, 0, topH);
    topShade.addColorStop(0, 'rgba(3, 12, 9, 0.72)');
    topShade.addColorStop(0.55, 'rgba(3, 12, 9, 0.22)');
    topShade.addColorStop(1, 'rgba(3, 12, 9, 0)');
    ctx.fillStyle = topShade;
    ctx.fillRect(0, 0, width, topH);

    // Subtle cinema lens edge vignette for natural depth-of-field focus
    const edgeVignette = ctx.createRadialGradient(
      width / 2,
      height * 0.45,
      Math.min(width, height) * 0.32,
      width / 2,
      height * 0.48,
      Math.max(width, height) * 0.78
    );
    edgeVignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    edgeVignette.addColorStop(1, 'rgba(2, 9, 7, 0.44)');
    ctx.fillStyle = edgeVignette;
    ctx.fillRect(0, 0, width, height);

    const bottomStart = height * (isLandscape ? 0.58 : 0.52);
    const bottomShade = ctx.createLinearGradient(0, bottomStart, 0, height);
    bottomShade.addColorStop(0, 'rgba(3, 12, 9, 0)');
    bottomShade.addColorStop(0.45, 'rgba(3, 12, 9, 0.54)');
    bottomShade.addColorStop(1, 'rgba(3, 12, 9, 0.90)');
    ctx.fillStyle = bottomShade;
    ctx.fillRect(0, bottomStart, width, height - bottomStart);
  }
}

function resolveEffectiveAmbient(
  sceneEffect: AnimatedAmbientEffect,
  preset?: GoldenLightPreset
): AnimatedAmbientEffect {
  if (!preset) return sceneEffect;
  switch (preset) {
    case 'lantern_rays':
      return 'light_rays';
    case 'crescent_shimmer':
      return 'crescent_stars';
    case 'sanctuary_aura':
      return 'warm_embers';
    case 'golden_glow':
    default:
      return 'golden_dust';
  }
}

function drawAtmosphericMotion(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  effect: AnimatedAmbientEffect,
  timeSec: number,
  sceneSeed: number,
  goldenLightPreset?: GoldenLightPreset
) {
  const activeEffect = resolveEffectiveAmbient(effect, goldenLightPreset);
  const s = Math.min(width, height) / 1080;
  ctx.save();

  // Subtle slow-drifting Islamic geometric watermark behind particles
  ctx.save();
  ctx.translate(width / 2, height * 0.48);
  ctx.rotate(timeSec * 0.025 + sceneSeed * 0.4);
  ctx.strokeStyle = 'rgba(243, 216, 139, 0.06)';
  ctx.lineWidth = Math.max(1, 2 * s);
  const motifR = Math.min(width, height) * 0.36;
  drawEightPointIslamicStar(ctx, 0, 0, motifR, motifR * 0.68);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, motifR * 0.54, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Warm volumetric golden light orb
  const beamX = width * (0.2 + 0.6 * ((Math.sin(timeSec * 0.32 + sceneSeed) + 1) / 2));
  const beamGrad = ctx.createRadialGradient(
    beamX,
    height * 0.16,
    Math.min(width, height) * 0.02,
    beamX,
    height * 0.26,
    Math.max(width, height) * 0.64
  );
  if (activeEffect === 'warm_embers') {
    beamGrad.addColorStop(0, 'rgba(248, 198, 86, 0.28)');
    beamGrad.addColorStop(0.52, 'rgba(212, 175, 55, 0.11)');
    beamGrad.addColorStop(1, 'rgba(212, 175, 55, 0)');
  } else if (activeEffect === 'crescent_stars') {
    beamGrad.addColorStop(0, 'rgba(134, 239, 172, 0.19)');
    beamGrad.addColorStop(0.5, 'rgba(212, 175, 55, 0.10)');
    beamGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
  } else {
    beamGrad.addColorStop(0, 'rgba(252, 224, 146, 0.28)');
    beamGrad.addColorStop(0.52, 'rgba(212, 175, 55, 0.10)');
    beamGrad.addColorStop(1, 'rgba(243, 216, 139, 0)');
  }
  ctx.fillStyle = beamGrad;
  ctx.fillRect(0, 0, width, height);

  // Diagonal golden light shafts
  if (activeEffect === 'light_rays' || activeEffect === 'golden_dust') {
    ctx.globalCompositeOperation = 'screen';
    const rayIntensity = activeEffect === 'light_rays' ? 0.16 : 0.12;
    for (let i = 0; i < 3; i++) {
      const offset = ((timeSec * 0.048 + i * 0.34 + sceneSeed * 0.17) % 1.4) - 0.2;
      const rx = offset * width;
      const rayGrad = ctx.createLinearGradient(rx, 0, rx + width * 0.22, height * 0.78);
      rayGrad.addColorStop(0, `rgba(250, 222, 145, ${rayIntensity})`);
      rayGrad.addColorStop(0.6, 'rgba(243, 216, 139, 0.04)');
      rayGrad.addColorStop(1, 'rgba(243, 216, 139, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + width * 0.15, 0);
      ctx.lineTo(rx + width * 0.36, height * 0.82);
      ctx.lineTo(rx + width * 0.12, height * 0.82);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // Subtle atmospheric dust & realistic light rays (refined opacity so real photography stays crisp)
  const particleCount = 28;
  for (let i = 0; i < particleCount; i++) {
    const seedA = Math.sin(i * 12.9898 + sceneSeed * 78.233) * 43758.5453;
    const rand1 = seedA - Math.floor(seedA);
    const seedB = Math.sin(i * 93.989 + sceneSeed * 19.19) * 24634.6345;
    const rand2 = seedB - Math.floor(seedB);
    const depth = 0.4 + (i % 5) * 0.22;

    let px: number;
    let py: number;
    let radius: number;
    let alpha: number;

    if (activeEffect === 'crescent_stars') {
      px = ((rand1 + timeSec * 0.006 * depth) % 1) * width;
      py = rand2 * height * 0.52;
      radius = (1.3 + (i % 3) * 0.95) * s;
      alpha = 0.2 + 0.48 * Math.abs(Math.sin(timeSec * (1.1 + rand1 * 1.5) + i));
      ctx.fillStyle = `rgba(250, 244, 224, ${alpha.toFixed(3)})`;
    } else if (activeEffect === 'warm_embers') {
      px =
        ((rand1 + Math.sin(timeSec * 0.75 + i) * 0.03 + timeSec * 0.012 * depth) % 1 + 1) %
        1 *
        width;
      py = (((rand2 - timeSec * 0.055 * depth) % 1) + 1) % 1 * height;
      radius = (1.6 + (i % 3) * 0.95) * s;
      alpha = 0.2 + 0.36 * Math.sin(timeSec * 2.0 + i) * 0.5 + 0.15;
      ctx.fillStyle = `rgba(251, 200, 96, ${Math.min(0.68, alpha).toFixed(3)})`;
    } else {
      px =
        ((rand1 + timeSec * 0.016 * depth + Math.sin(timeSec * 0.5 + i) * 0.018) % 1 + 1) %
        1 *
        width;
      py = (((rand2 - timeSec * 0.024 * depth) % 1) + 1) % 1 * height;
      radius = (1.5 + (i % 3) * 0.9) * s;
      alpha = 0.16 + 0.36 * Math.abs(Math.sin(timeSec * 1.2 + i * 0.7));
      ctx.fillStyle = `rgba(245, 224, 160, ${alpha.toFixed(3)})`;
    }

    ctx.beginPath();
    ctx.arc(px, py, Math.max(0.8, radius), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawIslamicFrameAndHud(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  story: AnimatedShortStory,
  sceneIndex: number,
  sceneProgress: number
) {
  const isLandscape = width > height;
  const isQuotes = story.contentMode === 'quotes';
  const s = Math.min(width, height) / 1080;
  const totalScenes = story.scenes.length;
  ctx.save();

  // Double antique-gold architectural border inset
  const inset = (isLandscape ? 24 : 28) * s;
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.36)';
  ctx.lineWidth = Math.max(1, 2.2 * s);
  ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);

  const innerInset = inset + 9 * s;
  ctx.strokeStyle = 'rgba(243, 216, 139, 0.16)';
  ctx.lineWidth = Math.max(0.8, 1.2 * s);
  ctx.strokeRect(innerInset, innerInset, width - innerInset * 2, height - innerInset * 2);

  // Corner filigree & miniature 8-point Islamic star medallions
  const cornerLen = 44 * s;
  ctx.strokeStyle = 'rgba(243, 216, 139, 0.88)';
  ctx.lineWidth = Math.max(1.5, 3.2 * s);
  const corners = [
    [inset, inset, 1, 1],
    [width - inset, inset, -1, 1],
    [inset, height - inset, 1, -1],
    [width - inset, height - inset, -1, -1],
  ] as const;

  for (const [cx, cy, dirX, dirY] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dirX * cornerLen, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dirY * cornerLen);
    ctx.stroke();

    // Small 8-point gold geometric star nested near each corner
    ctx.fillStyle = 'rgba(243, 216, 139, 0.55)';
    drawEightPointIslamicStar(
      ctx,
      cx + dirX * 19 * s,
      cy + dirY * 19 * s,
      8.5 * s,
      4.5 * s
    );
    ctx.fill();
  }

  // Top timeline progress bar
  const barY = (isLandscape ? 46 : 62) * s;
  const startX = inset + 36 * s;
  const totalBarW = width - inset * 2 - 72 * s;
  const barH = 7 * s;

  if (totalScenes <= 12) {
    const barGap = (totalScenes <= 6 ? 12 : 7) * s;
    const segW = (totalBarW - barGap * (totalScenes - 1)) / totalScenes;
    for (let i = 0; i < totalScenes; i++) {
      const bx = startX + i * (segW + barGap);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.20)';
      roundRectPath(ctx, bx, barY, segW, barH, barH / 2);
      ctx.fill();

      let fillRatio = 0;
      if (i < sceneIndex) fillRatio = 1;
      else if (i === sceneIndex) fillRatio = Math.max(0, Math.min(1, sceneProgress));

      if (fillRatio > 0) {
        const grad = ctx.createLinearGradient(bx, barY, bx + segW, barY);
        grad.addColorStop(0, '#10B981');
        grad.addColorStop(0.55, '#F3D88B');
        grad.addColorStop(1, '#D4AF37');
        ctx.fillStyle = grad;
        roundRectPath(ctx, bx, barY, segW * fillRatio, barH, barH / 2);
        ctx.fill();
      }
    }
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    roundRectPath(ctx, startX, barY, totalBarW, barH, barH / 2);
    ctx.fill();

    const overallProgress = Math.max(
      0,
      Math.min(1, (sceneIndex + sceneProgress) / totalScenes)
    );
    const fillGrad = ctx.createLinearGradient(startX, barY, startX + totalBarW, barY);
    fillGrad.addColorStop(0, '#10B981');
    fillGrad.addColorStop(0.65, '#F3D88B');
    fillGrad.addColorStop(1, '#D4AF37');
    ctx.fillStyle = fillGrad;
    roundRectPath(ctx, startX, barY, totalBarW * overallProgress, barH, barH / 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(4, 20, 14, 0.65)';
    for (let i = 1; i < totalScenes; i++) {
      const tx = startX + (totalBarW * i) / totalScenes;
      ctx.fillRect(tx - 1 * s, barY, 2 * s, barH);
    }
  }

  // Top Header Strip (Clean viewer-facing title only)
  const scene = story.scenes[sceneIndex];
  const isRtl = story.language === 'ur';
  const badgeY = (isLandscape ? 70 : 96) * s;

  ctx.fillStyle = 'rgba(4, 22, 16, 0.78)';
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.58)';
  ctx.lineWidth = Math.max(1, 2 * s);
  const pillW = Math.min(width - 150 * s, (isLandscape ? 620 : 560) * s);
  const pillH = (isLandscape ? 46 : 52) * s;
  const pillX = (width - pillW) / 2;
  roundRectPath(ctx, pillX, badgeY, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F3D88B';
  ctx.font = `700 ${Math.round((isLandscape ? 22 : 24) * s)}px "Plus Jakarta Sans", "Noto Sans Devanagari", "Noto Nastaliq Urdu", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  const counterPrefix = isQuotes
    ? `${sceneIndex + 1} / ${totalScenes}`
    : `Scene ${sceneIndex + 1} / ${totalScenes}`;
  const headerLabel = `${counterPrefix}  ·  ${scene.title}`.slice(0, 50);
  ctx.fillText(headerLabel, width / 2, badgeY + pillH / 2, pillW - 36 * s);

  if (!isQuotes) {
    ctx.fillStyle = 'rgba(209, 250, 229, 0.92)';
    ctx.font = `600 ${Math.round((isLandscape ? 24 : 27) * s)}px "Plus Jakarta Sans", "Noto Sans Devanagari", "Noto Nastaliq Urdu", system-ui, sans-serif`;
    ctx.fillText(
      story.title.slice(0, isLandscape ? 74 : 54),
      width / 2,
      badgeY + pillH + (isLandscape ? 30 : 38) * s,
      width - 150 * s
    );
  }

  ctx.restore();
}

function balanceTwoLines(
  ctx: CanvasRenderingContext2D,
  words: string[],
  maxWidth: number
): [string, string] | null {
  if (words.length < 3) return null;

  let bestBalanced: { split: number; diff: number; orphanPenalty: number } | null = null;
  for (let split = 1; split < words.length; split++) {
    const leftCount = split;
    const rightCount = words.length - split;
    const leftText = words.slice(0, split).join(' ');
    const rightText = words.slice(split).join(' ');
    const leftW = ctx.measureText(leftText).width;
    const rightW = ctx.measureText(rightText).width;
    if (leftW > maxWidth || rightW > maxWidth) continue;

    // Heavily penalize leaving a 1-word orphan on either line when a 2+ word split fits
    const orphanPenalty = leftCount === 1 || rightCount === 1 ? 10000 : 0;
    const diff = Math.abs(leftW - rightW);
    if (
      !bestBalanced ||
      orphanPenalty < bestBalanced.orphanPenalty ||
      (orphanPenalty === bestBalanced.orphanPenalty && diff < bestBalanced.diff)
    ) {
      bestBalanced = { split, diff, orphanPenalty };
    }
  }

  if (!bestBalanced) return null;
  return [
    words.slice(0, bestBalanced.split).join(' '),
    words.slice(bestBalanced.split).join(' '),
  ];
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  if (maxLines <= 1) return [words.join(' ')];

  const fullText = words.join(' ');
  if (ctx.measureText(fullText).width <= maxWidth) {
    return [fullText];
  }

  // Greedy pass first (keeping any remaining words on the final allowed line instead of truncating)
  const lines: string[] = [];
  let current = '';
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else if (lines.length < maxLines - 1) {
      lines.push(current);
      current = word;
    } else {
      // Final allowed line: keep remaining words so subtitles never drop words
      current = candidate;
    }
  }
  if (current) lines.push(current);

  // Balanced 2-line split to prevent single-word orphans (e.g., Urdu "سامنے" or "کی" alone on line 2)
  if (lines.length === 2 && words.length >= 3) {
    const balanced = balanceTwoLines(ctx, words, maxWidth);
    if (balanced) return balanced;
  }

  // For 3+ lines, if the final line is an orphan (1 word or <32% of previous line width), rebalance the last two lines
  if (lines.length >= 3) {
    const lastIdx = lines.length - 1;
    const lastWords = lines[lastIdx].split(/\s+/).filter(Boolean);
    const prevWidth = ctx.measureText(lines[lastIdx - 1]).width;
    const lastWidth = ctx.measureText(lines[lastIdx]).width;
    if (lastWords.length === 1 || (prevWidth > 0 && lastWidth < prevWidth * 0.32)) {
      const combinedWords = [...lines[lastIdx - 1].split(/\s+/).filter(Boolean), ...lastWords];
      const balancedTail = balanceTwoLines(ctx, combinedWords, maxWidth);
      if (balancedTail) {
        lines[lastIdx - 1] = balancedTail[0];
        lines[lastIdx] = balancedTail[1];
      }
    }
  }

  return lines.slice(0, maxLines);
}

/**
 * Dedicated Illuminated Golden & White Quote Card for Islamic Quotes & Naseehat Mode
 * Supports BOTH Bilingual Hindi (Upper Golden) + Urdu Nastaliq (Lower Ivory) AND Single-Language Quotes.
 */
function drawAnimatedQuoteCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  story: AnimatedShortStory,
  scene: AnimatedShortScene,
  sceneProgress: number,
  voiceTrack?: SceneVoiceoverTrack,
  sceneLocalTimeSec = 0,
  voiceSpeed = 1.0
) {
  const isLandscape = width > height;
  const s = Math.min(width, height) / 1080;
  const isBilingual = Boolean(
    story.bilingualHindiUrdu && scene.urduCaptionText && scene.urduCaptionText.trim().length > 0
  );
  const isRtl = !isBilingual && story.language === 'ur';
  ctx.save();

  const enterT = easeOutCubic(Math.min(1, sceneProgress / 0.16));
  const exitT = sceneProgress > 0.90 ? 1 - (sceneProgress - 0.90) / 0.10 : 1;
  const opacity = Math.max(0, Math.min(1, enterT * exitT));
  const liftY = (1 - enterT) * 32 * s;

  ctx.globalAlpha = opacity;

  if (isBilingual && scene.urduCaptionText) {
    // BILINGUAL HINDI (UPPER GOLDEN) + URDU NASTALIQ (LOWER WHITE) CINEMATIC CARD
    const cardW = isLandscape ? Math.min(width * 0.84, 1520 * s) : width - 96 * s;
    const cardX = (width - cardW) / 2;
    const hindiFontFamily = '"Noto Sans Devanagari", "Plus Jakarta Sans", system-ui, sans-serif';
    const urduFontFamily = '"Noto Nastaliq Urdu", "Noto Sans Arabic", serif';

    const hindiText = scene.captionText.trim() || scene.captionLines.join(' ');
    const urduText = scene.urduCaptionText.trim();
    const hasHindiAttr = Boolean(scene.attribution && scene.attribution.trim());
    const hasUrduAttr = Boolean(scene.urduAttribution && scene.urduAttribution.trim());
    const hasAttr = hasHindiAttr || hasUrduAttr;

    const maxCardH = height * (isLandscape ? 0.72 : 0.74);

    // Compute balanced responsive typography so Hindi & Urdu stay large, clear & zero-clipping
    let typeScale = 1.0;
    let hindiFontSize = Math.round((isLandscape ? 38 : 47) * s);
    let hindiLineH = Math.round((isLandscape ? 54 : 68) * s);
    let urduFontSize = Math.round((isLandscape ? 33 : 42) * s);
    let urduLineH = Math.round((isLandscape ? 72 : 94) * s);
    const voiceSyncActive = Boolean(voiceTrack && voiceTrack.lines.length > 0);
    let hindiLines: string[] = [];
    let urduDisplayLines: Array<{ text: string; spokenGroupIndex: number }> = [];
    let topOrnamentH = (isLandscape ? 64 : 84) * s;
    let dividerH = (isLandscape ? 46 : 66) * s;
    let bottomAreaH = (hasAttr ? (isLandscape ? 92 : 122) : (isLandscape ? 48 : 64)) * s;
    let cardH = 0;

    for (let pass = 0; pass < 3; pass++) {
      hindiFontSize = Math.round((isLandscape ? 38 : 47) * s * typeScale);
      hindiLineH = Math.round((isLandscape ? 54 : 68) * s * typeScale);
      urduFontSize = Math.round((isLandscape ? 33 : 42) * s * typeScale);
      urduLineH = Math.round((isLandscape ? 72 : 94) * s * typeScale);
      topOrnamentH = (isLandscape ? 62 : 84) * s * Math.max(0.86, typeScale);
      dividerH = (isLandscape ? 44 : 64) * s * Math.max(0.84, typeScale);
      bottomAreaH =
        (hasAttr ? (isLandscape ? 92 : 122) : (isLandscape ? 48 : 64)) *
        s *
        Math.max(0.86, typeScale);

      ctx.font = `700 ${hindiFontSize}px ${hindiFontFamily}`;
      ctx.direction = 'ltr';
      hindiLines = wrapLines(ctx, hindiText, cardW - 92 * s, isLandscape ? 3 : 4);

      ctx.font = `600 ${urduFontSize}px ${urduFontFamily}`;
      ctx.direction = 'rtl';
      urduDisplayLines = [];
      if (voiceSyncActive && voiceTrack) {
        voiceTrack.lines.forEach((vl, groupIdx) => {
          const segs = wrapLines(ctx, vl.text, cardW - 96 * s, 2);
          segs.forEach((seg) => urduDisplayLines.push({ text: seg, spokenGroupIndex: groupIdx }));
        });
      } else {
        const wrappedUrdu = wrapLines(ctx, urduText, cardW - 96 * s, isLandscape ? 3 : 4);
        wrappedUrdu.forEach((seg, idx) =>
          urduDisplayLines.push({ text: seg, spokenGroupIndex: idx })
        );
      }

      const contentH =
        topOrnamentH +
        hindiLines.length * hindiLineH +
        dividerH +
        urduDisplayLines.length * urduLineH +
        bottomAreaH;
      cardH = Math.max((isLandscape ? 420 : 540) * s, contentH);
      if (cardH <= maxCardH) break;
      typeScale *= 0.88;
    }

    const cardCenterY = height * (isLandscape ? 0.53 : 0.505);
    const cardY = cardCenterY - cardH / 2 + liftY;

    // Frosted emerald-obsidian illuminated frame
    const panelGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
    panelGrad.addColorStop(0, 'rgba(4, 22, 16, 0.80)');
    panelGrad.addColorStop(0.5, 'rgba(3, 14, 11, 0.87)');
    panelGrad.addColorStop(1, 'rgba(4, 20, 15, 0.84)');
    ctx.fillStyle = panelGrad;
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 32 * s);
    ctx.fill();

    // Outer & inner luminous antique-gold borders
    ctx.strokeStyle = 'rgba(243, 216, 139, 0.72)';
    ctx.lineWidth = Math.max(1.5, 2.8 * s);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.28)';
    ctx.lineWidth = Math.max(1, 1.4 * s);
    roundRectPath(ctx, cardX + 12 * s, cardY + 12 * s, cardW - 24 * s, cardH - 24 * s, 24 * s);
    ctx.stroke();

    // Top ornamental Islamic star & tapered golden rules
    const ornamentY = cardY + topOrnamentH * 0.52;
    const ruleW = Math.min(cardW * 0.30, 210 * s);
    const drawTaperedRule = (yPos: number, span: number, starR: number) => {
      const leftGrad = ctx.createLinearGradient(width / 2 - span - 24 * s, yPos, width / 2 - 24 * s, yPos);
      leftGrad.addColorStop(0, 'rgba(243, 216, 139, 0)');
      leftGrad.addColorStop(1, 'rgba(243, 216, 139, 0.88)');
      ctx.strokeStyle = leftGrad;
      ctx.lineWidth = Math.max(1, 2 * s);
      ctx.beginPath();
      ctx.moveTo(width / 2 - span - 24 * s, yPos);
      ctx.lineTo(width / 2 - 24 * s, yPos);
      ctx.stroke();

      const rightGrad = ctx.createLinearGradient(width / 2 + 24 * s, yPos, width / 2 + span + 24 * s, yPos);
      rightGrad.addColorStop(0, 'rgba(243, 216, 139, 0.88)');
      rightGrad.addColorStop(1, 'rgba(243, 216, 139, 0)');
      ctx.strokeStyle = rightGrad;
      ctx.beginPath();
      ctx.moveTo(width / 2 + 24 * s, yPos);
      ctx.lineTo(width / 2 + span + 24 * s, yPos);
      ctx.stroke();

      ctx.fillStyle = '#F3D88B';
      drawEightPointIslamicStar(ctx, width / 2, yPos, starR, starR * 0.5);
      ctx.fill();
    };
    drawTaperedRule(ornamentY, ruleW, 14 * s);

    const activeVoiceState = voiceSyncActive
      ? getActiveSpokenLineIndex(voiceTrack, sceneLocalTimeSec, voiceSpeed)
      : { lineIndex: -1, lineProgress: 0 };
    const spokenCount = voiceTrack?.lines.length || 1;
    const spokenRatio = voiceSyncActive
      ? (activeVoiceState.lineIndex + 0.5) / spokenCount
      : -1;
    const activeHindiLineIdx = voiceSyncActive
      ? Math.min(hindiLines.length - 1, Math.max(0, Math.floor(spokenRatio * hindiLines.length)))
      : -1;

    // UPPER SECTION: ELEGANT GOLDEN HINDI TYPOGRAPHY
    ctx.font = `700 ${hindiFontSize}px ${hindiFontFamily}`;
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const hindiStartY = cardY + topOrnamentH + hindiLineH * 0.48;
    hindiLines.forEach((line, idx) => {
      const lineDelay = 0.05 + idx * 0.05;
      const lineReveal = easeOutCubic(Math.min(1, Math.max(0, (sceneProgress - lineDelay) / 0.20)));
      const lineY = hindiStartY + idx * hindiLineH + (1 - lineReveal) * 12 * s;
      const isSpokenActive = voiceSyncActive && idx === activeHindiLineIdx;
      const isSpokenPast = voiceSyncActive && idx < activeHindiLineIdx;

      ctx.save();
      if (isSpokenActive) {
        const hiPillW = Math.min(cardW - 56 * s, ctx.measureText(line).width + 44 * s);
        const hiPillH = hindiLineH * 0.86;
        const hiPillGrad = ctx.createLinearGradient(width / 2 - hiPillW / 2, lineY, width / 2 + hiPillW / 2, lineY);
        hiPillGrad.addColorStop(0, 'rgba(212, 175, 55, 0.08)');
        hiPillGrad.addColorStop(0.5, 'rgba(243, 216, 139, 0.24)');
        hiPillGrad.addColorStop(1, 'rgba(212, 175, 55, 0.08)');
        ctx.fillStyle = hiPillGrad;
        roundRectPath(ctx, width / 2 - hiPillW / 2, lineY - hiPillH / 2, hiPillW, hiPillH, 14 * s);
        ctx.fill();
      }
      const voiceAlpha = !voiceSyncActive
        ? 0.30 + 0.70 * lineReveal
        : isSpokenActive
          ? 1.0
          : isSpokenPast
            ? 0.84
            : 0.56;
      ctx.globalAlpha = opacity * voiceAlpha;
      ctx.shadowColor = isSpokenActive ? 'rgba(243, 216, 139, 0.75)' : 'rgba(0, 0, 0, 0.92)';
      ctx.shadowBlur = (isSpokenActive ? 22 : 14) * s;
      ctx.shadowOffsetY = 2 * s;
      const hiGoldGrad = ctx.createLinearGradient(0, lineY - hindiFontSize * 0.55, 0, lineY + hindiFontSize * 0.55);
      hiGoldGrad.addColorStop(0, isSpokenActive ? '#FFFCE0' : '#FFF6CC');
      hiGoldGrad.addColorStop(0.52, isSpokenActive ? '#FFE48C' : '#F5D273');
      hiGoldGrad.addColorStop(1, isSpokenActive ? '#F0BE45' : '#DFAA34');
      ctx.fillStyle = hiGoldGrad;
      ctx.fillText(line, width / 2, lineY, cardW - 84 * s);
      ctx.restore();
    });

    // CENTER GOLDEN ORNAMENTAL DIVIDER BETWEEN HINDI (UPPER) & URDU (LOWER)
    const dividerY = cardY + topOrnamentH + hindiLines.length * hindiLineH + dividerH * 0.5;
    drawTaperedRule(dividerY, Math.min(cardW * 0.26, 180 * s), 9 * s);

    // LOWER SECTION: BEAUTIFUL NASTALIQ URDU TYPOGRAPHY (SYNCHRONIZED WITH HINDI & VOICE)
    ctx.font = `600 ${urduFontSize}px ${urduFontFamily}`;
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const urduStartY =
      cardY + topOrnamentH + hindiLines.length * hindiLineH + dividerH + urduLineH * 0.46;
    const urduRowLayouts = urduDisplayLines.map((entry, idx) => {
      const lineDelay = 0.09 + idx * 0.05;
      const lineReveal = easeOutCubic(Math.min(1, Math.max(0, (sceneProgress - lineDelay) / 0.20)));
      const lineY = urduStartY + idx * urduLineH + (1 - lineReveal) * 12 * s;
      const isSpokenActive = voiceSyncActive && entry.spokenGroupIndex === activeVoiceState.lineIndex;
      const isSpokenPast = voiceSyncActive && entry.spokenGroupIndex < activeVoiceState.lineIndex;
      const measuredW = Math.min(cardW - 88 * s, ctx.measureText(entry.text).width);
      return { entry, lineReveal, lineY, isSpokenActive, isSpokenPast, measuredW };
    });

    // Draw ONE unified smooth highlight backdrop behind the active spoken Urdu group (zero overlapping boxes!)
    if (voiceSyncActive) {
      const activeRows = urduRowLayouts.filter((r) => r.isSpokenActive);
      if (activeRows.length > 0) {
        const maxRowW = Math.max(...activeRows.map((r) => r.measuredW));
        const groupW = Math.min(cardW - 52 * s, maxRowW + 56 * s);
        const topY = activeRows[0].lineY - urduLineH * 0.44;
        const bottomY = activeRows[activeRows.length - 1].lineY + urduLineH * 0.44;
        const groupH = Math.max(urduLineH * 0.86, bottomY - topY);

        ctx.save();
        ctx.globalAlpha = opacity;
        const urPillGrad = ctx.createLinearGradient(
          width / 2 - groupW / 2,
          topY,
          width / 2 + groupW / 2,
          topY
        );
        urPillGrad.addColorStop(0, 'rgba(16, 185, 129, 0.12)');
        urPillGrad.addColorStop(0.5, 'rgba(243, 216, 139, 0.24)');
        urPillGrad.addColorStop(1, 'rgba(16, 185, 129, 0.12)');
        ctx.fillStyle = urPillGrad;
        roundRectPath(ctx, width / 2 - groupW / 2, topY, groupW, groupH, 16 * s);
        ctx.fill();
        ctx.strokeStyle = 'rgba(243, 216, 139, 0.40)';
        ctx.lineWidth = Math.max(1, 1.3 * s);
        ctx.stroke();
        ctx.restore();
      }
    }

    urduRowLayouts.forEach(({ entry, lineReveal, lineY, isSpokenActive, isSpokenPast }) => {
      ctx.save();
      const voiceAlpha = !voiceSyncActive
        ? 0.30 + 0.70 * lineReveal
        : isSpokenActive
          ? 1.0
          : isSpokenPast
            ? 0.84
            : 0.52;
      ctx.globalAlpha = opacity * voiceAlpha;
      ctx.shadowColor = isSpokenActive ? 'rgba(243, 216, 139, 0.72)' : 'rgba(0, 0, 0, 0.94)';
      ctx.shadowBlur = (isSpokenActive ? 20 : 14) * s;
      ctx.shadowOffsetY = 2 * s;
      ctx.fillStyle = isSpokenActive ? '#FFF9DB' : '#FFFFFF';
      ctx.fillText(entry.text, width / 2, lineY, cardW - 88 * s);
      ctx.restore();
    });

    // AUTHENTIC REFERENCE / ATTRIBUTION FOOTER (HINDI & URDU)
    if (hasAttr) {
      const attrBaseY = cardY + cardH - (isLandscape ? 54 : 74) * s;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 8 * s;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (hasHindiAttr && scene.attribution) {
        ctx.fillStyle = '#F3D88B';
        ctx.direction = 'ltr';
        ctx.font = `600 ${Math.round((isLandscape ? 19 : 23) * s)}px ${hindiFontFamily}`;
        ctx.fillText(
          `—  ${scene.attribution.trim()}  —`,
          width / 2,
          hasUrduAttr ? attrBaseY - (isLandscape ? 12 : 16) * s : attrBaseY,
          cardW - 88 * s
        );
      }

      if (hasUrduAttr && scene.urduAttribution) {
        ctx.fillStyle = 'rgba(229, 244, 236, 0.90)';
        ctx.direction = 'rtl';
        ctx.font = `400 ${Math.round((isLandscape ? 18 : 21) * s)}px ${urduFontFamily}`;
        ctx.fillText(
          scene.urduAttribution.trim(),
          width / 2,
          hasHindiAttr ? attrBaseY + (isLandscape ? 18 : 24) * s : attrBaseY,
          cardW - 88 * s
        );
      }
      ctx.restore();
    }

    // Subtle animated golden shimmer rule along bottom edge of card
    const barW = (cardW - 96 * s) * Math.max(0.06, Math.min(1, sceneProgress));
    const barGrad = ctx.createLinearGradient(cardX + 48 * s, 0, cardX + cardW - 48 * s, 0);
    barGrad.addColorStop(0, '#10B981');
    barGrad.addColorStop(0.5, '#F3D88B');
    barGrad.addColorStop(1, '#D4AF37');
    ctx.fillStyle = barGrad;
    roundRectPath(ctx, cardX + 48 * s, cardY + cardH - 20 * s, barW, 4.5 * s, 2.25 * s);
    ctx.fill();

    // Elegant glowing golden brand signature
    const brandY = height - (isLandscape ? 44 : 84) * s;
    const brandSize = Math.round((isLandscape ? 23 : 27) * s);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'ltr';
    ctx.font = `700 ${brandSize}px "Cinzel", "Outfit", Georgia, serif`;
    ctx.shadowColor = 'rgba(212, 175, 55, 0.72)';
    ctx.shadowBlur = 16 * s;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    const goldGrad = ctx.createLinearGradient(0, brandY - brandSize * 0.6, 0, brandY + brandSize * 0.6);
    goldGrad.addColorStop(0, '#FFF6CC');
    goldGrad.addColorStop(0.5, '#F0CE73');
    goldGrad.addColorStop(1, '#C99828');
    ctx.fillStyle = goldGrad;
    ctx.fillText('Deen with Iqbal', width / 2, brandY);
    ctx.restore();

    ctx.restore();
    return;
  }

  // SINGLE-LANGUAGE ILLUMINATED QUOTE CARD (SYNCS DIRECTLY WITH URDU SPOKEN LINES WHEN VOICEOVER IS ON)
  const singleVoiceSync = Boolean(voiceTrack && voiceTrack.lines.length > 0);
  const effectiveRtl = singleVoiceSync ? true : isRtl;
  const cardW = isLandscape ? Math.min(width * 0.78, 1380 * s) : width - 132 * s;
  const cardX = (width - cardW) / 2;

  const fontFamily = effectiveRtl
    ? '"Noto Nastaliq Urdu", "Noto Sans Arabic", serif'
    : '"Plus Jakarta Sans", "Noto Sans Devanagari", system-ui, sans-serif';

  const quoteFontSize = isLandscape
    ? Math.round((effectiveRtl ? 42 : 48) * s)
    : Math.round((effectiveRtl ? 46 : 52) * s);
  const quoteLineHeight = isLandscape
    ? Math.round((effectiveRtl ? 78 : 66) * s)
    : Math.round((effectiveRtl ? 88 : 72) * s);

  ctx.font = `700 ${quoteFontSize}px ${fontFamily}`;
  ctx.direction = effectiveRtl ? 'rtl' : 'ltr';

  const singleDisplayLines: Array<{ text: string; spokenGroupIndex: number }> = [];
  if (singleVoiceSync && voiceTrack) {
    voiceTrack.lines.forEach((vl, groupIdx) => {
      const segs = wrapLines(ctx, vl.text, cardW - 110 * s, 2);
      segs.forEach((seg) => singleDisplayLines.push({ text: seg, spokenGroupIndex: groupIdx }));
    });
  } else {
    const quoteText = scene.captionText.trim() || scene.captionLines.join(' ');
    const wrapped = wrapLines(ctx, quoteText, cardW - 110 * s, isLandscape ? 4 : 6);
    wrapped.forEach((seg, idx) => singleDisplayLines.push({ text: seg, spokenGroupIndex: idx }));
  }

  const hasAttribution = Boolean(
    (effectiveRtl && scene.urduAttribution && scene.urduAttribution.trim()) ||
      (scene.attribution && scene.attribution.trim())
  );
  const topOrnamentH = 92 * s;
  const bottomAreaH = (hasAttribution ? 112 : 66) * s;
  const bodyH = singleDisplayLines.length * quoteLineHeight;
  const cardH = Math.max(320 * s, topOrnamentH + bodyH + bottomAreaH);
  const cardY = height * (isLandscape ? 0.52 : 0.50) - cardH / 2 + liftY;

  // Frosted emerald-obsidian illuminated quote panel
  const panelGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  panelGrad.addColorStop(0, 'rgba(5, 24, 17, 0.84)');
  panelGrad.addColorStop(0.5, 'rgba(3, 16, 12, 0.88)');
  panelGrad.addColorStop(1, 'rgba(5, 22, 16, 0.86)');
  ctx.fillStyle = panelGrad;
  roundRectPath(ctx, cardX, cardY, cardW, cardH, 32 * s);
  ctx.fill();

  // Outer & inner golden borders
  ctx.strokeStyle = 'rgba(243, 216, 139, 0.68)';
  ctx.lineWidth = Math.max(1.5, 2.8 * s);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.26)';
  ctx.lineWidth = Math.max(1, 1.4 * s);
  roundRectPath(ctx, cardX + 12 * s, cardY + 12 * s, cardW - 24 * s, cardH - 24 * s, 24 * s);
  ctx.stroke();

  // Top ornamental Islamic geometric star & golden divider rule
  const ornamentY = cardY + 48 * s;
  const ruleW = Math.min(cardW * 0.32, 210 * s);
  const leftRuleGrad = ctx.createLinearGradient(width / 2 - ruleW - 26 * s, ornamentY, width / 2 - 26 * s, ornamentY);
  leftRuleGrad.addColorStop(0, 'rgba(243, 216, 139, 0)');
  leftRuleGrad.addColorStop(1, 'rgba(243, 216, 139, 0.85)');
  ctx.strokeStyle = leftRuleGrad;
  ctx.lineWidth = Math.max(1, 2 * s);
  ctx.beginPath();
  ctx.moveTo(width / 2 - ruleW - 26 * s, ornamentY);
  ctx.lineTo(width / 2 - 26 * s, ornamentY);
  ctx.stroke();

  const rightRuleGrad = ctx.createLinearGradient(width / 2 + 26 * s, ornamentY, width / 2 + ruleW + 26 * s, ornamentY);
  rightRuleGrad.addColorStop(0, 'rgba(243, 216, 139, 0.85)');
  rightRuleGrad.addColorStop(1, 'rgba(243, 216, 139, 0)');
  ctx.strokeStyle = rightRuleGrad;
  ctx.beginPath();
  ctx.moveTo(width / 2 + 26 * s, ornamentY);
  ctx.lineTo(width / 2 + ruleW + 26 * s, ornamentY);
  ctx.stroke();

  ctx.fillStyle = '#F3D88B';
  drawEightPointIslamicStar(ctx, width / 2, ornamentY, 15 * s, 7.5 * s);
  ctx.fill();

  // Quote body lines with gentle staggered luminous reveal (Gold & White typography!)
  ctx.font = `700 ${quoteFontSize}px ${fontFamily}`;
  ctx.direction = effectiveRtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const singleVoiceState = singleVoiceSync
    ? getActiveSpokenLineIndex(voiceTrack, sceneLocalTimeSec, voiceSpeed)
    : { lineIndex: -1, lineProgress: 0 };

  const startTextY = cardY + topOrnamentH + quoteLineHeight * 0.5;
  const singleRowLayouts = singleDisplayLines.map((entry, idx) => {
    const lineDelay = 0.08 + idx * 0.07;
    const lineReveal = easeOutCubic(Math.min(1, Math.max(0, (sceneProgress - lineDelay) / 0.22)));
    const lineY = startTextY + idx * quoteLineHeight + (1 - lineReveal) * 14 * s;
    const isActive = singleVoiceSync && entry.spokenGroupIndex === singleVoiceState.lineIndex;
    const isPast = singleVoiceSync && entry.spokenGroupIndex < singleVoiceState.lineIndex;
    const measuredW = Math.min(cardW - 92 * s, ctx.measureText(entry.text).width);
    return { entry, idx, lineReveal, lineY, isActive, isPast, measuredW };
  });

  // Draw ONE unified highlight panel per active spoken line group (no stacked overlapping borders)
  if (singleVoiceSync) {
    const activeRows = singleRowLayouts.filter((r) => r.isActive);
    if (activeRows.length > 0) {
      const maxRowW = Math.max(...activeRows.map((r) => r.measuredW));
      const groupW = Math.min(cardW - 56 * s, maxRowW + 54 * s);
      const topY = activeRows[0].lineY - quoteLineHeight * 0.44;
      const bottomY = activeRows[activeRows.length - 1].lineY + quoteLineHeight * 0.44;
      const groupH = Math.max(quoteLineHeight * 0.86, bottomY - topY);

      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.fillStyle = 'rgba(243, 216, 139, 0.20)';
      roundRectPath(ctx, width / 2 - groupW / 2, topY, groupW, groupH, 16 * s);
      ctx.fill();
      ctx.strokeStyle = 'rgba(243, 216, 139, 0.42)';
      ctx.lineWidth = Math.max(1, 1.3 * s);
      ctx.stroke();
      ctx.restore();
    }
  }

  singleRowLayouts.forEach(({ entry, idx, lineReveal, lineY, isActive, isPast }) => {
    ctx.save();
    ctx.globalAlpha =
      opacity * (!singleVoiceSync ? 0.28 + 0.72 * lineReveal : isActive ? 1.0 : isPast ? 0.82 : 0.48);
    ctx.shadowColor = isActive ? 'rgba(243, 216, 139, 0.75)' : 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = (isActive ? 20 : 14) * s;
    ctx.fillStyle = isActive || (!singleVoiceSync && idx === 0) ? '#F9E4A6' : '#FFFFFF';
    ctx.fillText(entry.text, width / 2, lineY, cardW - 92 * s);
    ctx.restore();
  });

  // Bottom golden attribution line & animated progress shimmer
  const activeAttrText =
    effectiveRtl && scene.urduAttribution && scene.urduAttribution.trim()
      ? scene.urduAttribution.trim()
      : scene.attribution?.trim() || '';
  if (hasAttribution && activeAttrText) {
    const attrY = cardY + cardH - 56 * s;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
    ctx.shadowBlur = 8 * s;
    ctx.fillStyle = '#F3D88B';
    ctx.font = `600 ${Math.round((isLandscape ? 23 : 26) * s)}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.direction = effectiveRtl ? 'rtl' : 'ltr';
    ctx.fillText(`—  ${activeAttrText}  —`, width / 2, attrY, cardW - 96 * s);
    ctx.restore();
  }

  // Subtle animated golden shimmer rule along bottom edge of card
  const barW = (cardW - 96 * s) * Math.max(0.06, Math.min(1, sceneProgress));
  const barGrad = ctx.createLinearGradient(cardX + 48 * s, 0, cardX + cardW - 48 * s, 0);
  barGrad.addColorStop(0, '#10B981');
  barGrad.addColorStop(0.5, '#F3D88B');
  barGrad.addColorStop(1, '#D4AF37');
  ctx.fillStyle = barGrad;
  roundRectPath(ctx, cardX + 48 * s, cardY + cardH - 22 * s, barW, 4.5 * s, 2.25 * s);
  ctx.fill();

  // Elegant glowing golden brand signature
  const brandY = height - (isLandscape ? 48 : 92) * s;
  const brandSize = Math.round((isLandscape ? 24 : 27) * s);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'ltr';
  ctx.font = `700 ${brandSize}px "Cinzel", "Outfit", Georgia, serif`;
  ctx.shadowColor = 'rgba(212, 175, 55, 0.72)';
  ctx.shadowBlur = 16 * s;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  const goldGrad = ctx.createLinearGradient(0, brandY - brandSize * 0.6, 0, brandY + brandSize * 0.6);
  goldGrad.addColorStop(0, '#FFF6CC');
  goldGrad.addColorStop(0.5, '#F0CE73');
  goldGrad.addColorStop(1, '#C99828');
  ctx.fillStyle = goldGrad;
  ctx.fillText('Deen with Iqbal', width / 2, brandY);
  ctx.restore();

  ctx.restore();
}

/**
 * Crisp Cinematic Lower-Third / Safe-Zone Captions for Islamic History Stories Mode
 */
function drawAnimatedStoryCaptions(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  story: AnimatedShortStory,
  scene: AnimatedShortScene,
  sceneProgress: number,
  voiceTrack?: SceneVoiceoverTrack,
  sceneLocalTimeSec = 0,
  voiceSpeed = 1.0
) {
  const isLandscape = width > height;
  const s = Math.min(width, height) / 1080;
  const voiceSyncActive = Boolean(voiceTrack && voiceTrack.lines.length > 0);
  const voiceIsRtl = voiceSyncActive ? voiceTrack!.language === 'ur' : story.language === 'ur';
  const isRtl = voiceIsRtl;
  ctx.save();

  const enterT = easeOutCubic(Math.min(1, sceneProgress / 0.14));
  const exitT = sceneProgress > 0.91 ? 1 - (sceneProgress - 0.91) / 0.09 : 1;
  const opacity = Math.max(0, Math.min(1, enterT * exitT));
  const slideOffsetY = (1 - enterT) * 26 * s;

  ctx.globalAlpha = opacity;

  const boxW = isLandscape ? Math.min(width * 0.80, 1520 * s) : width - 148 * s;
  const boxX = (width - boxW) / 2;
  const fontSize = isLandscape
    ? Math.round((isRtl ? 36 : 40) * s)
    : Math.round((isRtl ? 40 : 44) * s);
  const lineHeight = isLandscape
    ? Math.round((isRtl ? 74 : 58) * s)
    : Math.round((isRtl ? 84 : 64) * s);
  const fontFamily = isRtl
    ? '"Noto Nastaliq Urdu", "Noto Sans Arabic", serif'
    : '"Plus Jakarta Sans", "Noto Sans Devanagari", system-ui, sans-serif';

  ctx.font = `800 ${fontSize}px ${fontFamily}`;
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // When voiceover is active, render synchronized spoken lines directly so each spoken line highlights accurately!
  const displayLines: Array<{ text: string; spokenGroupIndex: number }> = [];
  if (voiceSyncActive && voiceTrack) {
    voiceTrack.lines.forEach((vl, groupIdx) => {
      const subWrapped = wrapLines(ctx, vl.text, boxW - 88 * s, 2);
      subWrapped.forEach((seg) => displayLines.push({ text: seg, spokenGroupIndex: groupIdx }));
    });
  } else {
    const captionSource = scene.captionText.trim() || scene.captionLines.join(' ');
    const wrapped = wrapLines(ctx, captionSource, boxW - 80 * s, isLandscape ? 2 : 3);
    wrapped.forEach((seg, idx) => displayLines.push({ text: seg, spokenGroupIndex: idx }));
  }

  const activeVoiceState = voiceSyncActive
    ? getActiveSpokenLineIndex(voiceTrack, sceneLocalTimeSec, voiceSpeed)
    : { lineIndex: -1, lineProgress: 0 };

  const boxPadY = (isLandscape ? (isRtl ? 34 : 26) : isRtl ? 42 : 32) * s;
  const boxH = displayLines.length * lineHeight + boxPadY * 2;
  const boxY = height * (isLandscape ? 0.75 : 0.66) - boxH / 2 + slideOffsetY;

  // Frosted emerald-obsidian cinema caption card
  ctx.fillStyle = 'rgba(4, 18, 13, 0.86)';
  roundRectPath(ctx, boxX, boxY, boxW, boxH, 24 * s);
  ctx.fill();

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.64)';
  ctx.lineWidth = Math.max(1.5, 2.4 * s);
  ctx.stroke();

  // Animated golden progress rule inside caption card
  const accentW = (boxW - 72 * s) * Math.max(0.08, Math.min(1, sceneProgress));
  const accentGrad = ctx.createLinearGradient(boxX + 36 * s, boxY, boxX + boxW - 36 * s, boxY);
  accentGrad.addColorStop(0, '#10B981');
  accentGrad.addColorStop(0.5, '#F3D88B');
  accentGrad.addColorStop(1, '#D4AF37');
  ctx.fillStyle = accentGrad;
  roundRectPath(ctx, boxX + 36 * s, boxY + 11 * s, accentW, 5 * s, 2.5 * s);
  ctx.fill();

  const rowLayouts = displayLines.map((entry, idx) => {
    const lineY = boxY + boxPadY + lineHeight * (idx + 0.5) + 3 * s;
    const isSpokenActive = voiceSyncActive && entry.spokenGroupIndex === activeVoiceState.lineIndex;
    const isSpokenPast = voiceSyncActive && entry.spokenGroupIndex < activeVoiceState.lineIndex;
    const lineReveal = easeOutCubic(
      Math.min(1, Math.max(0, (sceneProgress - idx * 0.09) / 0.22))
    );
    const measuredW = Math.min(boxW - 64 * s, ctx.measureText(entry.text).width);
    return { entry, idx, lineY, isSpokenActive, isSpokenPast, lineReveal, measuredW };
  });

  // Draw ONE unified smooth highlight backdrop behind the active spoken group BEFORE rendering text
  // (eliminates overlapping borders and cramped single-word Nastaliq pills!)
  if (voiceSyncActive) {
    const activeRows = rowLayouts.filter((r) => r.isSpokenActive);
    if (activeRows.length > 0) {
      const maxRowW = Math.max(...activeRows.map((r) => r.measuredW));
      const groupW = Math.min(boxW - 44 * s, maxRowW + 56 * s);
      const topY = activeRows[0].lineY - lineHeight * 0.44;
      const bottomY = activeRows[activeRows.length - 1].lineY + lineHeight * 0.44;
      const groupH = Math.max(lineHeight * 0.86, bottomY - topY);

      ctx.save();
      ctx.globalAlpha = opacity;
      const hlGrad = ctx.createLinearGradient(
        width / 2 - groupW / 2,
        topY,
        width / 2 + groupW / 2,
        topY
      );
      hlGrad.addColorStop(0, 'rgba(16, 185, 129, 0.14)');
      hlGrad.addColorStop(0.5, 'rgba(243, 216, 139, 0.26)');
      hlGrad.addColorStop(1, 'rgba(16, 185, 129, 0.14)');
      ctx.fillStyle = hlGrad;
      roundRectPath(ctx, width / 2 - groupW / 2, topY, groupW, groupH, 16 * s);
      ctx.fill();
      ctx.strokeStyle = 'rgba(243, 216, 139, 0.44)';
      ctx.lineWidth = Math.max(1, 1.4 * s);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Render crisp Urdu / Hindi text lines cleanly on top of the unified backdrop
  rowLayouts.forEach(({ entry, idx, lineY, isSpokenActive, isSpokenPast, lineReveal }) => {
    ctx.save();
    const alphaFactor = !voiceSyncActive
      ? 0.35 + 0.65 * lineReveal
      : isSpokenActive
        ? 1.0
        : isSpokenPast
          ? 0.78
          : 0.46;

    ctx.globalAlpha = opacity * alphaFactor;
    ctx.shadowColor = isSpokenActive ? 'rgba(243, 216, 139, 0.75)' : 'rgba(0, 0, 0, 0.88)';
    ctx.shadowBlur = (isSpokenActive ? 18 : 12) * s;
    ctx.fillStyle = isSpokenActive
      ? '#FFF4B8'
      : !voiceSyncActive && idx === 0
        ? '#F9E4A6'
        : '#FFFFFF';
    ctx.fillText(entry.text, width / 2, lineY, boxW - 64 * s);
    ctx.restore();
  });

  // Elegant glowing golden brand signature
  const brandY = height - (isLandscape ? 48 : 92) * s;
  const brandSize = Math.round((isLandscape ? 24 : 27) * s);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'ltr';
  ctx.font = `700 ${brandSize}px "Cinzel", "Outfit", Georgia, serif`;
  ctx.shadowColor = 'rgba(212, 175, 55, 0.72)';
  ctx.shadowBlur = 16 * s;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  const goldGrad = ctx.createLinearGradient(0, brandY - brandSize * 0.6, 0, brandY + brandSize * 0.6);
  goldGrad.addColorStop(0, '#FFF6CC');
  goldGrad.addColorStop(0.5, '#F0CE73');
  goldGrad.addColorStop(1, '#C99828');
  ctx.fillStyle = goldGrad;
  ctx.fillText('Deen with Iqbal', width / 2, brandY);
  ctx.restore();

  ctx.restore();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Deterministic frame renderer shared by BOTH the live 60fps Video Player (9:16 & 16:9)
 * and the offline 1080×1920 / 1920×1080 30fps MP4 Exporter for Stories (5s/scene) & Quotes (6s/quote).
 */
export function renderAnimatedShortFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  story: AnimatedShortStory,
  imageMap: LoadedVisualMap,
  timeSec: number,
  voiceover?: VoiceoverPlaybackOptions
) {
  const totalScenes = story.scenes.length;
  if (totalScenes === 0) return;

  const { slice, totalDurationSec, localTimeSec } = getSceneSliceAtTime(story, timeSec, voiceover);
  if (!slice) return;

  const clampedTime = Math.max(0, Math.min(totalDurationSec - 0.001, timeSec));
  const sceneIndex = slice.sceneIndex;
  const sceneLocalTime = localTimeSec;
  const sceneProgress = Math.max(0, Math.min(1, sceneLocalTime / Math.max(0.1, slice.durationSec)));
  const currentScene = story.scenes[sceneIndex];
  const isQuotes = story.contentMode === 'quotes';
  const voiceSpeed = clampVoiceSpeed(voiceover?.speed);

  if (!currentScene) return;

  ctx.save();
  // Always paint an opaque dark obsidian-emerald base so exported frames are never transparent
  ctx.fillStyle = '#030E0A';
  ctx.fillRect(0, 0, width, height);

  const inTransition = sceneIndex > 0 && sceneLocalTime < TRANSITION_DURATION_SEC;

  if (inTransition) {
    const prevScene = story.scenes[sceneIndex - 1];
    const transT = easeInOutSine(sceneLocalTime / TRANSITION_DURATION_SEC);

    drawSceneVisualLayer(ctx, width, height, prevScene, imageMap, 1.0, isQuotes);

    ctx.save();
    if (currentScene.transition === 'gold_wipe') {
      const wipeX = width * transT;
      ctx.beginPath();
      ctx.rect(0, 0, wipeX, height);
      ctx.clip();
      drawSceneVisualLayer(ctx, width, height, currentScene, imageMap, sceneProgress, isQuotes);
      ctx.restore();

      const glowW = width * 0.12;
      const glowGrad = ctx.createLinearGradient(wipeX - glowW, 0, wipeX + glowW, 0);
      glowGrad.addColorStop(0, 'rgba(243, 216, 139, 0)');
      glowGrad.addColorStop(0.5, 'rgba(243, 216, 139, 0.72)');
      glowGrad.addColorStop(1, 'rgba(243, 216, 139, 0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(wipeX - glowW, 0, glowW * 2, height);
    } else if (currentScene.transition === 'zoom_dissolve') {
      ctx.globalAlpha = transT;
      const extraZoom = (1 - transT) * 0.16;
      drawSceneVisualLayer(
        ctx,
        width,
        height,
        currentScene,
        imageMap,
        sceneProgress,
        isQuotes,
        extraZoom
      );
      ctx.restore();
    } else if (currentScene.transition === 'lantern_glow') {
      ctx.globalAlpha = transT;
      drawSceneVisualLayer(ctx, width, height, currentScene, imageMap, sceneProgress, isQuotes);
      ctx.restore();

      const flashAlpha = Math.sin(transT * Math.PI) * 0.44;
      const bloom = ctx.createRadialGradient(
        width / 2,
        height * 0.46,
        10,
        width / 2,
        height * 0.46,
        Math.max(width, height) * 0.65
      );
      bloom.addColorStop(0, `rgba(254, 240, 180, ${flashAlpha.toFixed(3)})`);
      bloom.addColorStop(1, 'rgba(212, 175, 55, 0)');
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.globalAlpha = transT;
      drawSceneVisualLayer(ctx, width, height, currentScene, imageMap, sceneProgress, isQuotes);
      ctx.restore();
    }
  } else {
    drawSceneVisualLayer(ctx, width, height, currentScene, imageMap, sceneProgress, isQuotes);
  }

  drawAtmosphericMotion(
    ctx,
    width,
    height,
    currentScene.ambientEffect,
    clampedTime,
    sceneIndex + 1,
    story.goldenLightPreset
  );

  drawIslamicFrameAndHud(ctx, width, height, story, sceneIndex, sceneProgress);

  if (isQuotes) {
    drawAnimatedQuoteCard(
      ctx,
      width,
      height,
      story,
      currentScene,
      sceneProgress,
      slice.voiceTrack,
      sceneLocalTime,
      voiceSpeed
    );
  } else {
    drawAnimatedStoryCaptions(
      ctx,
      width,
      height,
      story,
      currentScene,
      sceneProgress,
      slice.voiceTrack,
      sceneLocalTime,
      voiceSpeed
    );
  }

  ctx.restore();
}
