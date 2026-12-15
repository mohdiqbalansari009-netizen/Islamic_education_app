import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Film,
  Loader2,
  Maximize2,
  Minimize2,
  Monitor,
  Music,
  Pause,
  Play,
  Quote,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import {
  ANIMATED_HISTORY_PRESETS,
  ANIMATED_QUOTE_LENGTH_OPTIONS,
  ANIMATED_QUOTE_PRESETS,
  ANIMATED_SCENE_LENGTH_OPTIONS,
  ANIMATED_VISUAL_CATALOG,
  ANIMATED_VISUAL_LIST,
  SACRED_ROTATION_KEYS,
} from '../data/animatedShortsCatalog';
import {
  AnimatedAspectRatio,
  AnimatedContentMode,
  AnimatedMusicMood,
  AnimatedSceneCount,
  AnimatedShortStory,
  AnimatedVisualKey,
  AutoVideoSeoResponse,
  GoldenLightPreset,
  OutputLanguage,
  SavedProject,
  UILanguage,
  UserUploadedMedia,
  VideoFormat,
} from '../types';
import { postApiJson } from '../utils/apiClient';
import { LiveShortsAudioController } from '../utils/shortsAudioEngine';
import {
  getSceneDurationSec,
  getStoryDurationSec,
  LoadedVisualMap,
  preloadSingleCustomMedia,
  preloadStoryVisuals,
  renderAnimatedShortFrame,
  syncStoryVideoElements,
} from '../utils/shortsCanvasRenderer';
import {
  exportAnimatedShortMp4,
  ExportProgressInfo,
  ExportVideoResult,
  triggerVideoDownload,
} from '../utils/shortsMp4Exporter';
import { copyText } from '../utils/studioShare';
import { AutoVideoSeoPanel } from './AutoVideoSeoPanel';
import { PremiumBackgroundGallery } from './PremiumBackgroundGallery';

interface AnimatedShortsMakerProps {
  uiLang: UILanguage;
  initialTopic?: string;
  onSaveProject: (entry: Omit<SavedProject, 'id' | 'createdAt'>) => void;
}

const OUTPUT_LANGS: { id: OutputLanguage; label: string }[] = [
  { id: 'hi', label: 'हिंदी (Hindi)' },
  { id: 'ur', label: 'اردو (Urdu)' },
  { id: 'en', label: 'English' },
  { id: 'hinglish', label: 'Hinglish' },
];

const MUSIC_MOODS: { id: AnimatedMusicMood; label: { en: string; hi: string } }[] = [
  { id: 'sanctuary_ambient', label: { en: 'Peaceful Sanctuary', hi: 'शांत मस्जिद धुन' } },
  { id: 'desert_oud', label: { en: 'Soft Hijaz Melody', hi: 'मधुर हिजाज़ धुन' } },
  { id: 'epic_percussion', label: { en: 'Gentle Daf Rhythm', hi: 'सौम्य दफ़ रिदम' } },
];

function getPreviewDimensions(aspect: AnimatedAspectRatio): { w: number; h: number } {
  return aspect === '16:9' ? { w: 960, h: 540 } : { w: 540, h: 960 };
}

function formatTimer(sec: number, maxSec: number): string {
  const clamped = Math.max(0, Math.min(maxSec, sec));
  const mins = Math.floor(clamped / 60);
  const remSec = Math.floor(clamped % 60);
  return `${String(mins).padStart(2, '0')}:${String(remSec).padStart(2, '0')}`;
}

function formatSlideRange(idx: number, sceneDurationSec: number): string {
  const start = idx * sceneDurationSec;
  const end = (idx + 1) * sceneDurationSec;
  const fmt = (s: number) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return `${fmt(start)}–${fmt(end)}`;
}

export const AnimatedShortsMaker: React.FC<AnimatedShortsMakerProps> = ({
  uiLang,
  initialTopic,
  onSaveProject,
}) => {
  // Primary Content Mode: Islamic History Stories vs Islamic Quotes & Naseehat
  const [contentMode, setContentMode] = useState<AnimatedContentMode>('story');
  const [topic, setTopic] = useState<string>(
    initialTopic?.trim() || ANIMATED_HISTORY_PRESETS[0].topic
  );
  const [language, setLanguage] = useState<OutputLanguage>('hi');
  const [bilingualHindiUrdu, setBilingualHindiUrdu] = useState<boolean>(true);
  const [quoteDurationSec, setQuoteDurationSec] = useState<5 | 6 | 7>(6);
  const [musicMood, setMusicMood] = useState<AnimatedMusicMood>('sanctuary_ambient');
  const [sceneCount, setSceneCount] = useState<AnimatedSceneCount>(12);
  const [aspectRatio, setAspectRatio] = useState<AnimatedAspectRatio>('9:16');

  // Generated Visual Deck State (ZERO voiceover!)
  const [story, setStory] = useState<AnimatedShortStory | null>(null);
  const [generatingStage, setGeneratingStage] = useState<'idle' | 'content' | 'visuals'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [imageMap, setImageMap] = useState<LoadedVisualMap>({});

  // Interactive Video Player & Background Music Controls
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [autoPlay, setAutoPlay] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);
  const [musicVolume, setMusicVolume] = useState<number>(0.45); // Calm low volume by default
  const [editingSceneIdx, setEditingSceneIdx] = useState<number | null>(null);

  // Dual Format MP4 Export State (1080×1920 & 1920×1080)
  const [exportingAspect, setExportingAspect] = useState<AnimatedAspectRatio | null>(null);
  const [exportProgress, setExportProgress] = useState<ExportProgressInfo | null>(null);
  const [exportedResult, setExportedResult] = useState<ExportVideoResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  // Premium Background Gallery, Golden Light & Custom User Uploads
  const [goldenLightPreset, setGoldenLightPreset] = useState<GoldenLightPreset>('golden_glow');
  const [userUploads, setUserUploads] = useState<UserUploadedMedia[]>([]);
  const [preferredCatalogBg, setPreferredCatalogBg] = useState<AnimatedVisualKey | null>(null);
  const [preferredCustomBg, setPreferredCustomBg] = useState<UserUploadedMedia | null>(null);

  // Automatic YouTube SEO Generator State (Shorts 9:16 + Long 16:9)
  const [videoSeo, setVideoSeo] = useState<AutoVideoSeoResponse | null>(null);
  const [seoLoading, setSeoLoading] = useState<boolean>(false);
  const [seoError, setSeoError] = useState<string | null>(null);
  const [seoFormat, setSeoFormat] = useState<VideoFormat>('shorts');
  const [seoLang, setSeoLang] = useState<OutputLanguage>('hi');
  const [quickCopyKey, setQuickCopyKey] = useState<string | null>(null);

  // Refs for smooth 60fps Canvas playback & clean teardown
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerSectionRef = useRef<HTMLDivElement | null>(null);
  const audioControllerRef = useRef<LiveShortsAudioController | null>(null);
  const rafRef = useRef<number | null>(null);
  const playTimeRef = useRef<number>(0);
  const lastFrameTsRef = useRef<number>(0);
  const generationRunIdRef = useRef<number>(0);
  const exportAbortRef = useRef<AbortController | null>(null);
  const uploadsRef = useRef<UserUploadedMedia[]>([]);

  useEffect(() => {
    uploadsRef.current = userUploads;
  }, [userUploads]);

  useEffect(() => {
    setSeoFormat(aspectRatio === '16:9' ? 'long' : 'shorts');
  }, [aspectRatio]);

  useEffect(() => {
    if (initialTopic && initialTopic.trim()) {
      setTopic(initialTopic.trim());
    }
  }, [initialTopic]);

  useEffect(() => {
    audioControllerRef.current = new LiveShortsAudioController();
    return () => {
      generationRunIdRef.current += 1;
      exportAbortRef.current?.abort();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      audioControllerRef.current?.stop();
      uploadsRef.current.forEach((item) => {
        if (item.src.startsWith('blob:')) {
          URL.revokeObjectURL(item.src);
        }
      });
    };
  }, []);

  // Close fullscreen cleanly on Escape key
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  // Smooth real-time music volume update without interrupting playback
  useEffect(() => {
    if (isPlaying) {
      audioControllerRef.current?.setVolume(musicEnabled, musicVolume);
    }
  }, [musicEnabled, musicVolume, isPlaying]);

  const activePresets =
    contentMode === 'quotes' ? ANIMATED_QUOTE_PRESETS : ANIMATED_HISTORY_PRESETS;
  const activeLengthOptions =
    contentMode === 'quotes' ? ANIMATED_QUOTE_LENGTH_OPTIONS : ANIMATED_SCENE_LENGTH_OPTIONS;
  const formUnitDurationSec = contentMode === 'quotes' ? quoteDurationSec : 5;

  const activeSceneDurationSec = getSceneDurationSec(story);
  const totalScenes = story?.scenes.length || sceneCount;
  const totalDurationSec = getStoryDurationSec(story);
  const currentSceneIndex = Math.min(
    Math.max(0, totalScenes - 1),
    Math.floor(currentTime / activeSceneDurationSec)
  );
  const previewDims = getPreviewDimensions(aspectRatio);

  const handleSwitchMode = (nextMode: AnimatedContentMode) => {
    if (nextMode === contentMode) return;
    setContentMode(nextMode);
    setError(null);
    const nextPresets =
      nextMode === 'quotes' ? ANIMATED_QUOTE_PRESETS : ANIMATED_HISTORY_PRESETS;
    setTopic(nextPresets[0].topic);
    setMusicMood(nextPresets[0].mood);
    setSceneCount(nextMode === 'quotes' ? 8 : 12);
    setAspectRatio('9:16');
    if (nextMode === 'quotes') {
      setLanguage('hi');
      setBilingualHindiUrdu(true);
    }
  };

  const paintFrameAt = useCallback(
    (timeSec: number) => {
      if (!story) return;
      const targets = [previewCanvasRef.current, fullscreenCanvasRef.current];
      for (const canvas of targets) {
        if (!canvas) continue;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        renderAnimatedShortFrame(
          ctx,
          canvas.width,
          canvas.height,
          story,
          imageMap,
          timeSec
        );
      }
    },
    [story, imageMap]
  );

  useEffect(() => {
    if (story) {
      paintFrameAt(playTimeRef.current);
      if (typeof document !== 'undefined' && 'fonts' in document) {
        document.fonts.ready.then(() => {
          paintFrameAt(playTimeRef.current);
        });
      }
    }
  }, [story, imageMap, aspectRatio, isFullscreen, paintFrameAt]);

  const stopPlayback = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    audioControllerRef.current?.stop();
    syncStoryVideoElements(story, imageMap, playTimeRef.current, false);
    setIsPlaying(false);
  }, [story, imageMap]);

  const startPlaybackFrom = useCallback(
    (
      startSec: number,
      storyOverride?: AnimatedShortStory,
      visualsOverride?: LoadedVisualMap
    ) => {
      const activeStory = storyOverride || story;
      if (!activeStory || activeStory.scenes.length === 0) return;

      const activeImages = visualsOverride || imageMap;
      const slideDur = getSceneDurationSec(activeStory);
      const durationSec = getStoryDurationSec(activeStory);
      const safeStart = startSec >= durationSec - 0.05 ? 0 : Math.max(0, startSec);
      playTimeRef.current = safeStart;
      setCurrentTime(safeStart);

      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      setIsPlaying(true);

      const startSceneIdx = Math.min(
        activeStory.scenes.length - 1,
        Math.floor(safeStart / slideDur)
      );
      const stopLimitSec = autoPlay
        ? durationSec
        : Math.min(durationSec, (startSceneIdx + 1) * slideDur);

      audioControllerRef.current?.startFrom({
        story: activeStory,
        startTimeSec: safeStart,
        musicEnabled,
        musicVolume,
      });
      syncStoryVideoElements(activeStory, activeImages, safeStart, true);

      lastFrameTsRef.current = performance.now();

      const tick = (now: number) => {
        const dt = Math.min(0.1, (now - lastFrameTsRef.current) / 1000);
        lastFrameTsRef.current = now;
        const nextTime = playTimeRef.current + dt;

        if (nextTime >= stopLimitSec) {
          const finalT = stopLimitSec >= durationSec ? durationSec : stopLimitSec;
          playTimeRef.current = finalT;
          setCurrentTime(finalT);
          syncStoryVideoElements(activeStory, activeImages, finalT, false);
          const targets = [previewCanvasRef.current, fullscreenCanvasRef.current];
          for (const canvas of targets) {
            if (!canvas) continue;
            const ctx = canvas.getContext('2d');
            if (!ctx) continue;
            renderAnimatedShortFrame(
              ctx,
              canvas.width,
              canvas.height,
              activeStory,
              activeImages,
              Math.min(durationSec - 0.01, finalT)
            );
          }
          audioControllerRef.current?.stop();
          syncStoryVideoElements(activeStory, activeImages, finalT, false);
          setIsPlaying(false);
          rafRef.current = null;
          return;
        }

        playTimeRef.current = nextTime;
        setCurrentTime(nextTime);
        syncStoryVideoElements(activeStory, activeImages, nextTime, true);
        const targets = [previewCanvasRef.current, fullscreenCanvasRef.current];
        for (const canvas of targets) {
          if (!canvas) continue;
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          renderAnimatedShortFrame(
            ctx,
            canvas.width,
            canvas.height,
            activeStory,
            activeImages,
            nextTime
          );
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [story, autoPlay, musicEnabled, musicVolume, imageMap]
  );

  const handleTogglePlay = () => {
    if (!story) return;
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlaybackFrom(playTimeRef.current);
    }
  };

  const handleRestart = () => {
    if (!story) return;
    startPlaybackFrom(0);
  };

  const handleJumpToScene = (sceneIdx: number) => {
    if (!story) return;
    const slideDur = getSceneDurationSec(story);
    const clampedIdx = Math.max(0, Math.min(story.scenes.length - 1, sceneIdx));
    const targetSec = clampedIdx * slideDur;
    if (isPlaying) {
      startPlaybackFrom(targetSec);
    } else {
      playTimeRef.current = targetSec;
      setCurrentTime(targetSec);
      syncStoryVideoElements(story, imageMap, targetSec, false);
      paintFrameAt(targetSec);
    }
  };

  const handleScrub = (nextSec: number) => {
    const clamped = Math.max(0, Math.min(totalDurationSec, nextSec));
    if (isPlaying) {
      startPlaybackFrom(clamped);
    } else {
      playTimeRef.current = clamped;
      setCurrentTime(clamped);
      syncStoryVideoElements(story, imageMap, clamped, false);
      paintFrameAt(clamped);
    }
  };

  const handleChangeLiveMood = (nextMood: AnimatedMusicMood) => {
    setMusicMood(nextMood);
    if (!story) return;
    const updatedStory = { ...story, musicMood: nextMood };
    setStory(updatedStory);
    setExportedResult(null);
    if (isPlaying) {
      audioControllerRef.current?.startFrom({
        story: updatedStory,
        startTimeSec: playTimeRef.current,
        musicEnabled,
        musicVolume,
      });
    }
  };

  // Automatic YouTube SEO Fetcher (Generates BOTH Hindi & Urdu SEO for Shorts 9:16 & Long 16:9)
  const fetchAutoVideoSeo = useCallback(
    async (targetStory: AnimatedShortStory, targetLang?: OutputLanguage) => {
      const langToUse = targetLang || targetStory.language;
      setSeoLoading(true);
      setSeoError(null);
      try {
        const sceneCaptions = targetStory.scenes
          .slice(0, 6)
          .map((s) => s.captionText)
          .filter((c): c is string => Boolean(c && c.trim()));
        const visualThemes = Array.from(
          new Set(
            targetStory.scenes
              .map((s) => ANIMATED_VISUAL_CATALOG[s.visualKey]?.label.en)
              .filter((v): v is string => Boolean(v))
          )
        );
        const res = await postApiJson<AutoVideoSeoResponse>(
          '/api/video-seo',
          {
            topic: targetStory.topic,
            title: targetStory.title,
            contentMode: targetStory.contentMode,
            language: langToUse,
            sceneTitles: targetStory.scenes.map((s) => s.title),
            sceneCaptions,
            visualThemes,
            durationSec: getStoryDurationSec(targetStory),
          },
          uiLang
        );
        if (!res.ok) {
          setSeoError(res.error);
          setSeoLoading(false);
          return;
        }
        setVideoSeo(res.data);
        setSeoLang(langToUse);
      } catch (err) {
        setSeoError(
          err instanceof Error ? err.message : 'Could not generate YouTube SEO right now.'
        );
      } finally {
        setSeoLoading(false);
      }
    },
    [uiLang]
  );

  // Main Generation Action: Creates Story (5s/scene) OR Quotes & Naseehat (6s/quote) — Music Only!
  const handleCreateAnimatedVideo = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanTopic = topic.trim();
    if (cleanTopic.length < 2) {
      setError(
        uiLang === 'hi'
          ? contentMode === 'quotes'
            ? 'कृपया इस्लामी कोट्स या नसीहत का विषय चुनें या लिखें।'
            : 'कृपया इस्लामी इतिहास की कहानी का विषय चुनें या लिखें।'
          : contentMode === 'quotes'
            ? 'Please select or enter an Islamic Quotes & Naseehat topic.'
            : 'Please select or enter an Islamic History topic.'
      );
      return;
    }

    const runId = generationRunIdRef.current + 1;
    generationRunIdRef.current = runId;

    stopPlayback();
    setError(null);
    setExportError(null);
    setExportedResult(null);
    setExportProgress(null);
    setSavedNotice(false);
    setEditingSceneIdx(null);
    setVideoSeo(null);
    setSeoError(null);
    setGeneratingStage('content');

    try {
      const res = await postApiJson<AnimatedShortStory>(
        '/api/shorts-story',
        {
          contentMode,
          topic: cleanTopic,
          language: contentMode === 'quotes' && bilingualHindiUrdu ? 'hi' : language,
          bilingualHindiUrdu: contentMode === 'quotes' ? bilingualHindiUrdu : false,
          sceneDurationSec: contentMode === 'quotes' ? quoteDurationSec : 5,
          mood: musicMood,
          sceneCount,
        },
        uiLang
      );

      if (generationRunIdRef.current !== runId) return;

      if (!res.ok) {
        setError(res.error);
        setGeneratingStage('idle');
        return;
      }

      let generated: AnimatedShortStory = {
        ...res.data,
        goldenLightPreset,
      };

      // If user pre-selected a preferred background from the Premium Gallery before generating
      if (preferredCustomBg) {
        generated = {
          ...generated,
          scenes: generated.scenes.map((sc) => ({
            ...sc,
            customMediaId: preferredCustomBg.id,
          })),
        };
      } else if (preferredCatalogBg) {
        generated = {
          ...generated,
          scenes: generated.scenes.map((sc, idx) =>
            idx === 0 ? { ...sc, visualKey: preferredCatalogBg } : sc
          ),
        };
      }

      setStory(generated);
      setSeoLang(generated.language);
      setGeneratingStage('visuals');

      // Kick off Automatic YouTube SEO Generation in parallel with media preloading
      void fetchAutoVideoSeo(generated, generated.language);

      const visualKeys = generated.scenes.map((s) => s.visualKey);
      const loadedVisuals = await preloadStoryVisuals(visualKeys, userUploads);
      if (generationRunIdRef.current !== runId) return;

      const mergedImages = { ...imageMap, ...loadedVisuals };
      setImageMap(mergedImages);
      setGeneratingStage('idle');
      playTimeRef.current = 0;
      setCurrentTime(0);

      setTimeout(() => {
        playerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        startPlaybackFrom(0, generated, mergedImages);
      }, 120);
    } catch (err) {
      if (generationRunIdRef.current !== runId) return;
      setError(
        err instanceof Error
          ? err.message
          : 'Could not generate animated video. Please try again.'
      );
      setGeneratingStage('idle');
    }
  };

  const handleSwapSceneVisual = async (sceneIdx: number, visualKey: AnimatedVisualKey) => {
    if (!story) return;
    let nextMap = imageMap;
    if (!imageMap[visualKey]) {
      const loaded = await preloadStoryVisuals([visualKey]);
      nextMap = { ...imageMap, ...loaded };
      setImageMap(nextMap);
    }
    const updatedScenes = story.scenes.map((sc, idx) =>
      idx === sceneIdx ? { ...sc, visualKey, customMediaId: undefined } : sc
    );
    const updatedStory = { ...story, scenes: updatedScenes };
    setStory(updatedStory);
    setExportedResult(null);
    if (isPlaying) {
      syncStoryVideoElements(updatedStory, nextMap, playTimeRef.current, true);
    }
  };

  const handleApplyCatalogToCurrent = async (key: AnimatedVisualKey) => {
    setPreferredCatalogBg(key);
    setPreferredCustomBg(null);
    if (!story) return;
    await handleSwapSceneVisual(currentSceneIndex, key);
  };

  const handleApplyCatalogToAll = async (key: AnimatedVisualKey) => {
    setPreferredCatalogBg(key);
    setPreferredCustomBg(null);
    if (!story) return;
    let nextMap = imageMap;
    if (!imageMap[key]) {
      const loaded = await preloadStoryVisuals([key]);
      nextMap = { ...imageMap, ...loaded };
      setImageMap(nextMap);
    }
    const updatedStory: AnimatedShortStory = {
      ...story,
      scenes: story.scenes.map((sc) => ({
        ...sc,
        visualKey: key,
        customMediaId: undefined,
      })),
    };
    setStory(updatedStory);
    setExportedResult(null);
    if (isPlaying) {
      syncStoryVideoElements(updatedStory, nextMap, playTimeRef.current, true);
    }
  };

  const handleApplyCustomToCurrent = async (media: UserUploadedMedia) => {
    setPreferredCustomBg(media);
    setPreferredCatalogBg(null);
    let nextMap = imageMap;
    if (!imageMap[media.id]) {
      const loadedItem = await preloadSingleCustomMedia(media);
      if (loadedItem) {
        nextMap = { ...imageMap, [media.id]: loadedItem };
        setImageMap(nextMap);
      }
    }
    if (!story) return;
    const updatedStory: AnimatedShortStory = {
      ...story,
      scenes: story.scenes.map((sc, idx) =>
        idx === currentSceneIndex ? { ...sc, customMediaId: media.id } : sc
      ),
    };
    setStory(updatedStory);
    setExportedResult(null);
    if (isPlaying) {
      syncStoryVideoElements(updatedStory, nextMap, playTimeRef.current, true);
    }
  };

  const handleApplyCustomToAll = async (media: UserUploadedMedia) => {
    setPreferredCustomBg(media);
    setPreferredCatalogBg(null);
    let nextMap = imageMap;
    if (!imageMap[media.id]) {
      const loadedItem = await preloadSingleCustomMedia(media);
      if (loadedItem) {
        nextMap = { ...imageMap, [media.id]: loadedItem };
        setImageMap(nextMap);
      }
    }
    if (!story) return;
    const updatedStory: AnimatedShortStory = {
      ...story,
      scenes: story.scenes.map((sc) => ({ ...sc, customMediaId: media.id })),
    };
    setStory(updatedStory);
    setExportedResult(null);
    if (isPlaying) {
      syncStoryVideoElements(updatedStory, nextMap, playTimeRef.current, true);
    }
  };

  const handleUploadGalleryFiles = async (files: FileList) => {
    const created: UserUploadedMedia[] = [];
    for (const file of Array.from(files)) {
      const isVid = file.type.startsWith('video/');
      const isImg = file.type.startsWith('image/');
      if (!isVid && !isImg) continue;
      const objectUrl = URL.createObjectURL(file);
      created.push({
        id: `custom_${isVid ? 'vid' : 'img'}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        mediaType: isVid ? 'video' : 'image',
        src: objectUrl,
        createdAt: Date.now(),
      });
    }
    if (created.length === 0) return;

    setUserUploads((prev) => [...created, ...prev]);

    const loadedEntries = await Promise.all(
      created.map(async (item) => [item.id, await preloadSingleCustomMedia(item)] as const)
    );
    const additions: LoadedVisualMap = {};
    for (const [id, mediaEl] of loadedEntries) {
      if (mediaEl) additions[id] = mediaEl;
    }
    const mergedMap = { ...imageMap, ...additions };
    setImageMap(mergedMap);

    // Apply the first uploaded media immediately to current slide (or pre-select if no story yet)
    const primary = created[0];
    setPreferredCustomBg(primary);
    setPreferredCatalogBg(null);
    if (story) {
      const updatedStory: AnimatedShortStory = {
        ...story,
        scenes: story.scenes.map((sc, idx) =>
          idx === currentSceneIndex ? { ...sc, customMediaId: primary.id } : sc
        ),
      };
      setStory(updatedStory);
      setExportedResult(null);
      if (isPlaying) {
        syncStoryVideoElements(updatedStory, mergedMap, playTimeRef.current, true);
      }
    }
  };

  const handleRemoveUpload = (id: string) => {
    const target = userUploads.find((u) => u.id === id);
    if (target && target.src.startsWith('blob:')) {
      URL.revokeObjectURL(target.src);
    }
    setUserUploads((prev) => prev.filter((u) => u.id !== id));
    if (preferredCustomBg?.id === id) setPreferredCustomBg(null);
    if (story) {
      setStory({
        ...story,
        scenes: story.scenes.map((sc) =>
          sc.customMediaId === id ? { ...sc, customMediaId: undefined } : sc
        ),
      });
    }
  };

  const handleAutoSacredRotation = async () => {
    if (!story) return;
    const loaded = await preloadStoryVisuals(SACRED_ROTATION_KEYS);
    const nextMap = { ...imageMap, ...loaded };
    setImageMap(nextMap);
    const updatedStory: AnimatedShortStory = {
      ...story,
      scenes: story.scenes.map((sc, idx) => ({
        ...sc,
        visualKey: SACRED_ROTATION_KEYS[idx % SACRED_ROTATION_KEYS.length],
        customMediaId: undefined,
      })),
    };
    setStory(updatedStory);
    setExportedResult(null);
    if (isPlaying) {
      syncStoryVideoElements(updatedStory, nextMap, playTimeRef.current, true);
    }
  };

  const handleChangeGoldenLight = (preset: GoldenLightPreset) => {
    setGoldenLightPreset(preset);
    if (story) {
      setStory({ ...story, goldenLightPreset: preset });
      setExportedResult(null);
    }
  };

  const handleQuickCopyExportMeta = async (key: string, text: string) => {
    if (!text.trim()) return;
    const ok = await copyText(text);
    if (ok) {
      setQuickCopyKey(key);
      window.setTimeout(() => {
        setQuickCopyKey((curr) => (curr === key ? null : curr));
      }, 1800);
    }
  };

  const handleExportMp4 = async (targetAspect: AnimatedAspectRatio) => {
    if (!story || exportingAspect) return;
    stopPlayback();

    const controller = new AbortController();
    exportAbortRef.current = controller;

    setExportingAspect(targetAspect);
    setExportError(null);
    setExportedResult(null);
    const dimLabel = targetAspect === '16:9' ? '1920×1080 (16:9)' : '1080×1920 (9:16)';
    setExportProgress({
      stage: 'audio',
      percent: 2,
      label:
        uiLang === 'hi'
          ? `${dimLabel} MP4 तैयार हो रहा है...`
          : `Initializing ${dimLabel} MP4 export...`,
    });

    try {
      const exported = await exportAnimatedShortMp4({
        story,
        imageMap,
        customMediaList: userUploads,
        aspectRatio: targetAspect,
        musicEnabled,
        musicVolume,
        signal: controller.signal,
        onProgress: (info) => setExportProgress(info),
      });

      setExportedResult(exported);
      triggerVideoDownload(exported);
    } catch (err) {
      if (!controller.signal.aborted) {
        setExportError(
          err instanceof Error
            ? err.message
            : 'MP4 export failed on this browser. Please try Chrome or Safari.'
        );
      }
    } finally {
      exportAbortRef.current = null;
      setExportingAspect(null);
    }
  };

  const handleCancelExport = () => {
    exportAbortRef.current?.abort();
    setExportingAspect(null);
    setExportProgress(null);
  };

  const handleSaveProject = () => {
    if (!story) return;
    const slideDur = getSceneDurationSec(story);
    const isQuotes = story.contentMode === 'quotes';
    const summaryLines = story.scenes
      .map(
        (s, idx) =>
          `${isQuotes ? 'Quote' : 'Scene'} ${s.sceneNumber} (${formatSlideRange(idx, slideDur)}): ${s.title}\n${s.captionText}${s.urduCaptionText ? `\n${s.urduCaptionText}` : ''}${s.attribution ? `\n— ${s.attribution}` : ''}${s.urduAttribution ? ` | ${s.urduAttribution}` : ''}`
      )
      .join('\n\n');

    const durSec = getStoryDurationSec(story);
    onSaveProject({
      type: 'islamic',
      title: `${isQuotes ? (story.bilingualHindiUrdu ? 'Bilingual Hindi+Urdu Quotes Video' : 'Islamic Quotes Video') : 'Islamic Story Video'} (${story.scenes.length} · ${formatTimer(durSec, durSec)}): ${story.title}`,
      format: aspectRatio === '16:9' ? 'long' : 'shorts',
      outputLang: story.language,
      summary: `${story.scenes.length} ${isQuotes ? `Quotes × ${slideDur}s${story.bilingualHindiUrdu ? ' · हिंदी + اردو' : ''}` : 'Scenes × 5s'} · Soft Music Only · 9:16 & 16:9 MP4`,
      fullText: `${story.title}\n\n${summaryLines}\n\nSource Note: ${story.sourceNote}`,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
  };

  const isGenerating = generatingStage !== 'idle';
  const isStoryRtl = story?.language === 'ur';
  const isExporting = exportingAspect !== null;
  const isActiveQuotes = story?.contentMode === 'quotes';

  const activeScene = useMemo(() => {
    if (!story) return null;
    return story.scenes[currentSceneIndex] || story.scenes[0] || null;
  }, [story, currentSceneIndex]);

  return (
    <div className="space-y-6">
      {/* Mode Switcher: A. Islamic History Stories  |  B. Islamic Quotes & Naseehat */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => handleSwitchMode('story')}
          className={`group flex items-start gap-3.5 rounded-2xl border p-4 text-start transition-all cursor-pointer ${
            contentMode === 'story'
              ? 'border-[#D4AF37] bg-gradient-to-br from-[#0B2A1F] to-[#061912] shadow-lg'
              : 'border-[#10B981]/20 bg-[#04140E] hover:border-[#D4AF37]/50'
          }`}
        >
          <span
            className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
              contentMode === 'story'
                ? 'border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#F3D88B]'
                : 'border-[#10B981]/25 bg-[#071B14] text-[#34D399]'
            }`}
          >
            <BookOpen className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`font-display text-sm sm:text-base font-bold ${
                  contentMode === 'story' ? 'text-[#F3D88B]' : 'text-[#F8FAF9]'
                }`}
              >
                {uiLang === 'hi' ? 'A. इस्लामी इतिहास की कहानियाँ' : 'A. Islamic History Stories'}
              </span>
              <span className="font-mono-num text-[11px] text-[#34D399]">5s / Scene</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#9CC0B0]">
              {uiLang === 'hi'
                ? 'सच्ची व प्रमाणित ऐतिहासिक घटनाएँ, 5-5 सेकंड के सिनेमैटिक HD सीन, सुंदर टेक्स्ट कैप्शन व शांत बैकग्राउंड संगीत।'
                : 'Authentic historical events split into 5-second cinematic HD scenes with animated captions & soft background music.'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleSwitchMode('quotes')}
          className={`group flex items-start gap-3.5 rounded-2xl border p-4 text-start transition-all cursor-pointer ${
            contentMode === 'quotes'
              ? 'border-[#D4AF37] bg-gradient-to-br from-[#0B2A1F] to-[#061912] shadow-lg'
              : 'border-[#10B981]/20 bg-[#04140E] hover:border-[#D4AF37]/50'
          }`}
        >
          <span
            className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
              contentMode === 'quotes'
                ? 'border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#F3D88B]'
                : 'border-[#10B981]/25 bg-[#071B14] text-[#34D399]'
            }`}
          >
            <Quote className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`font-display text-sm sm:text-base font-bold ${
                  contentMode === 'quotes' ? 'text-[#F3D88B]' : 'text-[#F8FAF9]'
                }`}
              >
                {uiLang === 'hi' ? 'B. इस्लामी कोट्स व नसीहतें' : 'B. Islamic Quotes & Naseehat'}
              </span>
              <span className="font-mono-num text-[11px] text-[#34D399]">
                हिंदी + اردو · 5–7s
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#9CC0B0]">
              {uiLang === 'hi'
                ? 'ऊपर सुनहरी हिंदी और नीचे ख़ूबसूरत नस्तालीक़ उर्दू अनुवाद एक साथ — काबा शरीफ़ व मस्जिद-ए-नबवी HD बैकग्राउंड और शांत संगीत के साथ।'
                : 'Bilingual golden Hindi (upper) + Nastaliq Urdu (lower) together in every scene over Kaaba & Madinah HD/4K visuals with soft music only.'}
            </p>
          </div>
        </button>
      </div>

      {/* Creation Form: Presets, Topic, Length, Language, Format & Soft Music Mood */}
      <form
        onSubmit={handleCreateAnimatedVideo}
        className="rounded-2xl border border-[#D4AF37]/30 bg-[#04140E] p-4 sm:p-6 space-y-5"
      >
        {/* Step 1: Curated Presets + Topic Input */}
        <div>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <label
              htmlFor="animated-story-topic"
              className="text-xs font-bold text-[#F3D88B]"
            >
              {contentMode === 'quotes'
                ? uiLang === 'hi'
                  ? '1. इस्लामी कोट्स व नसीहत का विषय चुनें या लिखें'
                  : '1. Choose or Enter an Islamic Quotes & Naseehat Theme'
                : uiLang === 'hi'
                  ? '1. इस्लामी इतिहास की कहानी का विषय चुनें या लिखें'
                  : '1. Choose or Enter an Islamic History Story Topic'}
            </label>
            <span className="font-mono-num text-xs text-[#9CC0B0]">
              {sceneCount}{' '}
              {contentMode === 'quotes'
                ? uiLang === 'hi'
                  ? `कोट्स × ${quoteDurationSec}s`
                  : `Quotes × ${quoteDurationSec}s`
                : uiLang === 'hi'
                  ? 'सीन × 5s'
                  : 'Scenes × 5s'}{' '}
              · {formatTimer(sceneCount * formUnitDurationSec, sceneCount * formUnitDurationSec)}
            </span>
          </div>

          <div className="mb-3 flex flex-wrap gap-1.5">
            {activePresets.map((preset) => {
              const selected = topic.trim() === preset.topic;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setTopic(preset.topic);
                    setMusicMood(preset.mood);
                  }}
                  className={`min-h-[36px] rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    selected
                      ? 'border-[#D4AF37] bg-[#0B2A1F] text-[#F3D88B]'
                      : 'border-[#10B981]/20 bg-[#071B14] text-[#A7C4B8] hover:border-[#D4AF37]/50 hover:text-white'
                  }`}
                >
                  {preset.label[uiLang]}
                </button>
              );
            })}
          </div>

          <input
            id="animated-story-topic"
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder={
              contentMode === 'quotes'
                ? uiLang === 'hi'
                  ? 'जैसे: हकीम लुकमान की नसीहतें, सब्र और शुक्र, माँ-बाप की ख़िदमत, ज़िंदगी और आख़िरत...'
                  : 'e.g., Luqman al-Hakim Naseehat, Sabr & Shukr, Namaz, Honoring Parents, Life & Akhirah...'
                : uiLang === 'hi'
                  ? 'जैसे: ग़ज़वा-ए-बद्र, हिजरत-ए-मदीना, बैतुल हिकमा, हज़रत उमर (रज़ि.) का इंसाफ़...'
                  : 'e.g., Battle of Badr, Hijrah to Madinah, House of Wisdom, Justice of Umar (RA)...'
            }
            className="w-full min-h-[48px] rounded-xl border border-[#10B981]/30 bg-[#071B14] px-4 text-sm text-[#F8FAF9] placeholder-[#6E9484] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        {/* Step 2: Scene / Quote Count & Timing Selector */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#F3D88B]">
              {contentMode === 'quotes'
                ? uiLang === 'hi'
                  ? `2. कोट्स की संख्या चुनें (प्रत्येक कोट ${quoteDurationSec} सेकंड)`
                  : `2. Number of Quotes (${quoteDurationSec} Seconds Per Quote)`
                : uiLang === 'hi'
                  ? '2. सीन की संख्या चुनें (प्रत्येक सीन 5 सेकंड)'
                  : '2. Story Length & Scene Count (5 Seconds Per Scene)'}
            </span>
            {contentMode === 'quotes' ? (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#9CC0B0]">
                  {uiLang === 'hi' ? 'प्रति कोट समय:' : 'Time / Quote:'}
                </span>
                {([5, 6, 7] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setQuoteDurationSec(sec)}
                    className={`min-h-[30px] rounded-md border px-2.5 font-mono-num text-[11px] font-bold transition-colors cursor-pointer ${
                      quoteDurationSec === sec
                        ? 'border-[#D4AF37] bg-[#0B2A1F] text-[#F3D88B]'
                        : 'border-[#10B981]/20 bg-[#071B14] text-[#9CC0B0] hover:text-white'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            ) : (
              <span className="text-[11px] text-[#9CC0B0]">
                {uiLang === 'hi'
                  ? 'शॉर्ट्स (9:16) और लॉन्ग वीडियो (16:9) दोनों के लिए तैयार'
                  : 'Ready for both 9:16 Shorts and 16:9 Long Video'}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {activeLengthOptions.map((opt) => {
              const isSelected = sceneCount === opt.count;
              const dynDurSec = opt.count * formUnitDurationSec;
              const dynLabel =
                contentMode === 'quotes'
                  ? uiLang === 'hi'
                    ? `${opt.count} कोट्स · ${dynDurSec >= 60 ? `${Math.floor(dynDurSec / 60)}:${String(dynDurSec % 60).padStart(2, '0')}` : `${dynDurSec}s`}`
                    : `${opt.count} Quotes · ${dynDurSec >= 60 ? `${Math.floor(dynDurSec / 60)}:${String(dynDurSec % 60).padStart(2, '0')}` : `${dynDurSec}s`}`
                  : opt.durationLabel[uiLang];
              return (
                <button
                  key={opt.count}
                  type="button"
                  onClick={() => {
                    setSceneCount(opt.count);
                    setAspectRatio(opt.recommendedAspect);
                  }}
                  className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl border px-2.5 py-2 text-center transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#D4AF37] bg-[#0B2A1F] text-[#F3D88B]'
                      : 'border-[#10B981]/20 bg-[#071B14] text-[#A7C4B8] hover:border-[#D4AF37]/50 hover:text-white'
                  }`}
                >
                  <span className="font-mono-num text-xs font-bold">{dynLabel}</span>
                  <span className="mt-0.5 text-[10px] opacity-80">
                    {opt.subtitle[uiLang]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3–5: Language, Aspect Ratio & Background Music Mood */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="mb-2 block text-xs font-bold text-[#F3D88B]">
              {uiLang === 'hi'
                ? '3. स्क्रीन टेक्स्ट की भाषा'
                : '3. On-Screen Text Language'}
            </span>
            {contentMode === 'quotes' && (
              <button
                type="button"
                onClick={() => {
                  setLanguage('hi');
                  setBilingualHindiUrdu(true);
                }}
                className={`mb-2 flex min-h-[46px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 text-xs font-bold transition-colors cursor-pointer ${
                  bilingualHindiUrdu
                    ? 'border-[#D4AF37] bg-gradient-to-r from-[#0B2A1F] to-[#123325] text-[#F3D88B]'
                    : 'border-[#10B981]/25 bg-[#071B14] text-[#A7C4B8] hover:border-[#D4AF37]/60 hover:text-white'
                }`}
              >
                <span className="truncate">
                  {uiLang === 'hi'
                    ? 'हिंदी + اردو · दोनों भाषाएँ एक साथ (बायलिंगुअल)'
                    : 'Hindi + Urdu (हिंदी + اردو) · Bilingual Cinematic'}
                </span>
                <span className="shrink-0 font-mono-num text-[10px] text-[#34D399]">
                  {uiLang === 'hi' ? 'प्रमुख' : 'Featured'}
                </span>
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              {OUTPUT_LANGS.map((lang) => {
                const isLangActive =
                  contentMode === 'quotes'
                    ? !bilingualHindiUrdu && language === lang.id
                    : language === lang.id;
                return (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => {
                      setLanguage(lang.id);
                      if (contentMode === 'quotes') setBilingualHindiUrdu(false);
                    }}
                    className={`min-h-[42px] rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      isLangActive
                        ? 'border-[#D4AF37] bg-[#0B2A1F] text-[#F3D88B]'
                        : 'border-[#10B981]/20 bg-[#071B14] text-[#A7C4B8] hover:border-[#D4AF37]/50 hover:text-white'
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-3">
            <span className="mb-2 block text-xs font-bold text-[#F3D88B]">
              {uiLang === 'hi' ? '4. वीडियो फ़ॉर्मेट' : '4. Video Format'}
            </span>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
              <button
                type="button"
                onClick={() => setAspectRatio('9:16')}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  aspectRatio === '9:16'
                    ? 'border-[#D4AF37] bg-[#0B2A1F] text-[#F3D88B]'
                    : 'border-[#10B981]/20 bg-[#071B14] text-[#A7C4B8] hover:text-white'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5 shrink-0" />
                <span>9:16 Shorts</span>
              </button>
              <button
                type="button"
                onClick={() => setAspectRatio('16:9')}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  aspectRatio === '16:9'
                    ? 'border-[#D4AF37] bg-[#0B2A1F] text-[#F3D88B]'
                    : 'border-[#10B981]/20 bg-[#071B14] text-[#A7C4B8] hover:text-white'
                }`}
              >
                <Monitor className="h-3.5 w-3.5 shrink-0" />
                <span>16:9 Long</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-4">
            <span className="mb-2 block text-xs font-bold text-[#F3D88B]">
              {uiLang === 'hi'
                ? '5. शांत बैकग्राउंड संगीत (केवल संगीत)'
                : '5. Soft Background Music Only'}
            </span>
            <div className="grid grid-cols-1 gap-2">
              {MUSIC_MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleChangeLiveMood(m.id)}
                  className={`min-h-[38px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    musicMood === m.id
                      ? 'border-[#10B981] bg-[#059669]/25 text-[#D1FAE5]'
                      : 'border-[#10B981]/20 bg-[#071B14] text-[#9CC0B0] hover:text-white'
                  }`}
                >
                  {m.label[uiLang]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Primary CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="submit"
            disabled={isGenerating}
            className="inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#059669] to-[#047857] border border-[#D4AF37]/60 px-7 py-3 text-sm font-extrabold tracking-wide text-white shadow-lg transition-all hover:from-[#10B981] hover:to-[#059669] disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[#F3D88B]" />
                <span>
                  {generatingStage === 'content'
                    ? contentMode === 'quotes'
                      ? uiLang === 'hi'
                        ? `${sceneCount} इस्लामी कोट्स तैयार हो रहे हैं...`
                        : `Creating ${sceneCount} Islamic Quotes...`
                      : uiLang === 'hi'
                        ? `${sceneCount} एनिमेटेड सीन बन रहे हैं...`
                        : `Creating ${sceneCount}-Scene Animated Story...`
                    : uiLang === 'hi'
                      ? 'HD इस्लामी विज़ुअल्स लोड हो रहे हैं...'
                      : 'Loading HD Islamic Visuals...'}
                </span>
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4 text-[#F3D88B]" />
                <span>
                  {contentMode === 'quotes'
                    ? uiLang === 'hi'
                      ? `इस्लामी कोट्स वीडियो बनाएँ (${sceneCount} कोट्स)`
                      : `Create Islamic Quotes Video (${sceneCount} Quotes)`
                    : uiLang === 'hi'
                      ? `इस्लामी स्टोरी वीडियो बनाएँ (${sceneCount} सीन)`
                      : `Create Islamic Story Video (${sceneCount} Scenes)`}
                </span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2 text-xs text-[#9CC0B0]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#D4AF37]" />
            <span>
              {uiLang === 'hi'
                ? 'कोई वॉइसओवर नहीं · केवल शांत बैकग्राउंड संगीत व प्रामाणिक टेक्स्ट'
                : 'No voiceover · Soft copyright-free music & authentic Islamic visuals only'}
            </span>
          </div>
        </div>
      </form>

      {/* Error Banner */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 text-sm text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Generation Progress */}
      {isGenerating && (
        <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#04140E] p-6 space-y-4">
          <div className="flex items-center gap-3 text-sm font-bold text-[#F3D88B]">
            <Loader2 className="h-5 w-5 animate-spin text-[#10B981]" />
            <span>
              {contentMode === 'quotes'
                ? uiLang === 'hi'
                  ? `आपके ${sceneCount} इस्लामी कोट्स व नसीहतों का एनिमेटेड वीडियो तैयार हो रहा है...`
                  : `Building your ${sceneCount}-slide Animated Islamic Quotes & Naseehat video...`
                : uiLang === 'hi'
                  ? `आपकी ${sceneCount}-सीन एनिमेटेड इस्लामी कहानी तैयार हो रही है...`
                  : `Building your ${sceneCount}-scene Animated Islamic History Story...`}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
            <div
              className={`rounded-xl border p-3 ${
                generatingStage === 'content'
                  ? 'border-[#D4AF37] bg-[#0B2A1F] text-[#F3D88B]'
                  : 'border-[#10B981]/40 bg-[#059669]/15 text-[#D1FAE5]'
              }`}
            >
              1.{' '}
              {contentMode === 'quotes'
                ? uiLang === 'hi'
                  ? `${sceneCount} प्रामाणिक इस्लामी कोट्स व संदर्भ`
                  : `${sceneCount} Authentic Islamic Quotes & Attributions`
                : uiLang === 'hi'
                  ? `${sceneCount} सीन की प्रामाणिक कहानी व कैप्शन`
                  : `${sceneCount}-Scene Authentic Narrative & Captions`}
            </div>
            <div
              className={`rounded-xl border p-3 ${
                generatingStage === 'visuals'
                  ? 'border-[#D4AF37] bg-[#0B2A1F] text-[#F3D88B]'
                  : 'border-[#10B981]/15 bg-[#071B14] text-[#6E9484]'
              }`}
            >
              2.{' '}
              {uiLang === 'hi'
                ? 'HD इस्लामी बैकग्राउंड, गोल्डन पार्टिकल्स व शांत संगीत'
                : 'HD Islamic Visuals, Golden Particles & Soft Music'}
            </div>
          </div>
        </div>
      )}

      {/* Pre-generation Premium Islamic Background Gallery (always reachable) */}
      {!story && !isGenerating && (
        <PremiumBackgroundGallery
          uiLang={uiLang}
          hasStory={false}
          activeVisualKey={preferredCatalogBg || undefined}
          activeCustomMediaId={preferredCustomBg?.id}
          currentSceneNumber={1}
          goldenLightPreset={goldenLightPreset}
          onChangeGoldenLight={handleChangeGoldenLight}
          userUploads={userUploads}
          onUploadFiles={handleUploadGalleryFiles}
          onRemoveUpload={handleRemoveUpload}
          onApplyCatalogToCurrent={handleApplyCatalogToCurrent}
          onApplyCatalogToAll={handleApplyCatalogToAll}
          onApplyCustomToCurrent={handleApplyCustomToCurrent}
          onApplyCustomToAll={handleApplyCustomToAll}
          onAutoSacredRotation={handleAutoSacredRotation}
        />
      )}

      {/* LIVE VIDEO PLAYER + MUSIC CONTROLS + MP4 EXPORT + GALLERY + AUTO SEO + SLIDE STRIP */}
      {story && !isGenerating && (
        <div ref={playerSectionRef} className="space-y-6">
          {/* Transparent Demo Mode Notice (Only when server is in Demo Mode) */}
          {story.demoMode && story.demoNotice && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#D4AF37]/35 bg-[#04140E] p-4 text-xs leading-relaxed text-[#F3D88B]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
              <span>{story.demoNotice}</span>
            </div>
          )}

          {/* Main Theater + Controls Card */}
          <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#030F0B] p-4 sm:p-6 space-y-5">
            {/* Top Theater Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#10B981]/20 pb-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CC0B0] font-mono-num">
                  <span className="text-[#F3D88B] font-semibold">
                    {isActiveQuotes
                      ? uiLang === 'hi'
                        ? `इस्लामी कोट्स · ${story.scenes.length} स्लाइड्स`
                        : `Islamic Quotes · ${story.scenes.length} Slides`
                      : uiLang === 'hi'
                        ? `इस्लामी कहानी · ${story.scenes.length} सीन`
                        : `Islamic Story · ${story.scenes.length} Scenes`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatTimer(totalDurationSec, totalDurationSec)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#34D399]">
                    {uiLang === 'hi' ? 'केवल शांत संगीत' : 'Soft Music Only'}
                  </span>
                </div>
                <h3
                  dir={isStoryRtl ? 'rtl' : 'ltr'}
                  className={`mt-1 font-display text-lg sm:text-xl font-bold text-[#F8FAF9] ${
                    isStoryRtl ? 'font-urdu-output text-2xl' : ''
                  }`}
                >
                  {story.title}
                </h3>
              </div>

              {/* Aspect Switcher + Save Project */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 rounded-xl border border-[#10B981]/25 bg-[#04140E] p-1">
                  <button
                    type="button"
                    onClick={() => setAspectRatio('9:16')}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      aspectRatio === '9:16'
                        ? 'bg-[#059669] text-white'
                        : 'text-[#9CC0B0] hover:text-white'
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>9:16 Shorts</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAspectRatio('16:9')}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      aspectRatio === '16:9'
                        ? 'bg-[#059669] text-white'
                        : 'text-[#9CC0B0] hover:text-white'
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                    <span>16:9 Long</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleSaveProject}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#10B981]/30 bg-[#071B14] px-3.5 text-xs font-semibold text-[#D1FAE5] hover:border-[#D4AF37] whitespace-nowrap cursor-pointer"
                >
                  {savedNotice ? (
                    <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  ) : (
                    <Bookmark className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {savedNotice
                      ? uiLang === 'hi'
                        ? 'सेव हो गया'
                        : 'Saved'
                      : uiLang === 'hi'
                        ? 'सेव करें'
                        : 'Save'}
                  </span>
                </button>
              </div>
            </div>

            {/* Live Canvas Video Player Viewport (Full-Screen Vertical 9:16 + 16:9) */}
            <div className="flex flex-col items-center">
              <div
                className={`relative overflow-hidden rounded-2xl border border-[#D4AF37]/45 bg-black shadow-2xl w-full ${
                  aspectRatio === '16:9'
                    ? 'max-w-[880px] aspect-[16/9]'
                    : 'max-w-[380px] aspect-[9/16]'
                }`}
              >
                <canvas
                  ref={previewCanvasRef}
                  width={previewDims.w}
                  height={previewDims.h}
                  onClick={handleTogglePlay}
                  className="h-full w-full cursor-pointer object-contain"
                />

                {!isPlaying && (
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    aria-label="Play video"
                    className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors hover:bg-black/15 cursor-pointer"
                  >
                    <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#F3D88B] bg-[#059669]/90 text-white shadow-xl">
                      <Play className="ml-1 h-7 w-7 fill-current" />
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsFullscreen(true)}
                  aria-label="Full screen preview"
                  className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4AF37]/50 bg-[#04140E]/85 text-[#F3D88B] hover:bg-[#0B2A1F] cursor-pointer"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              </div>

              {/* Player Timeline, Transport & Music Volume Bar */}
              <div className="mt-4 w-full max-w-[880px] space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num text-[#A7C4B8]">
                  <span>
                    {isActiveQuotes
                      ? uiLang === 'hi'
                        ? `कोट ${currentSceneIndex + 1} / ${story.scenes.length}`
                        : `Quote ${currentSceneIndex + 1} / ${story.scenes.length}`
                      : uiLang === 'hi'
                        ? `सीन ${currentSceneIndex + 1} / ${story.scenes.length}`
                        : `Scene ${currentSceneIndex + 1} / ${story.scenes.length}`}
                    {activeScene ? ` · ${activeScene.title}` : ''}
                  </span>
                  <span className="text-[#F3D88B]">
                    {formatTimer(currentTime, totalDurationSec)} /{' '}
                    {formatTimer(totalDurationSec, totalDurationSec)}
                  </span>
                </div>

                {/* Timeline Scrubber */}
                <input
                  type="range"
                  min={0}
                  max={totalDurationSec}
                  step={0.1}
                  value={currentTime}
                  onChange={(e) => handleScrub(parseFloat(e.target.value))}
                  aria-label="Video timeline"
                  className="w-full accent-[#D4AF37] cursor-pointer"
                />

                {/* Playback Transport Row */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleJumpToScene(Math.max(0, currentSceneIndex - 1))}
                      disabled={currentSceneIndex === 0}
                      aria-label="Previous slide"
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#10B981]/25 bg-[#071B14] text-[#D1FAE5] hover:border-[#D4AF37] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>

                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      className="inline-flex h-11 min-w-[126px] items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 text-sm font-bold text-white hover:bg-[#10B981] cursor-pointer"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="h-4 w-4" />
                          <span>{uiLang === 'hi' ? 'रोकें' : 'Pause'}</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 fill-current" />
                          <span>{uiLang === 'hi' ? 'चलाएँ' : 'Play'}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleJumpToScene(
                          Math.min(story.scenes.length - 1, currentSceneIndex + 1)
                        )
                      }
                      disabled={currentSceneIndex >= story.scenes.length - 1}
                      aria-label="Next slide"
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#10B981]/25 bg-[#071B14] text-[#D1FAE5] hover:border-[#D4AF37] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>

                    <button
                      type="button"
                      onClick={handleRestart}
                      className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#10B981]/25 bg-[#071B14] px-3.5 text-xs font-semibold text-[#D1FAE5] hover:border-[#D4AF37] cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>{uiLang === 'hi' ? 'शुरू से' : 'Restart'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsFullscreen(true)}
                      className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#0B2A1F] px-3.5 text-xs font-semibold text-[#F3D88B] hover:border-[#D4AF37] cursor-pointer"
                    >
                      <Maximize2 className="h-4 w-4" />
                      <span>{uiLang === 'hi' ? 'फुल स्क्रीन' : 'Full Screen'}</span>
                    </button>
                  </div>

                  {/* Auto-Next Toggle */}
                  <button
                    type="button"
                    onClick={() => setAutoPlay((prev) => !prev)}
                    className={`inline-flex h-11 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold cursor-pointer ${
                      autoPlay
                        ? 'border-[#10B981]/40 bg-[#059669]/20 text-[#D1FAE5]'
                        : 'border-white/15 bg-[#071B14] text-[#9CC0B0]'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>
                      {autoPlay
                        ? uiLang === 'hi'
                          ? 'ऑटो-नेक्स्ट: चालू'
                          : 'Auto-Next: On'
                        : uiLang === 'hi'
                          ? 'ऑटो-नेक्स्ट: बंद'
                          : 'Auto-Next: Off'}
                    </span>
                  </button>
                </div>

                {/* Dedicated Background Music On/Off + Smooth Volume Control Bar (ZERO Voiceover!) */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#10B981]/25 bg-[#04140E] px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setMusicEnabled((prev) => !prev)}
                      className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-xs font-bold transition-colors cursor-pointer ${
                        musicEnabled
                          ? 'border-[#D4AF37]/50 bg-[#0B2A1F] text-[#F3D88B]'
                          : 'border-white/15 bg-[#071B14] text-[#8BB3A2]'
                      }`}
                    >
                      {musicEnabled ? (
                        <Volume2 className="h-4 w-4 text-[#34D399]" />
                      ) : (
                        <VolumeX className="h-4 w-4 text-rose-400" />
                      )}
                      <span>
                        {musicEnabled
                          ? uiLang === 'hi'
                            ? 'बैकग्राउंड संगीत: चालू'
                            : 'Background Music: On'
                          : uiLang === 'hi'
                            ? 'बैकग्राउंड संगीत: बंद'
                            : 'Background Music: Off'}
                      </span>
                    </button>

                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#8BB3A2]">
                      <Music className="h-3.5 w-3.5 text-[#D4AF37]" />
                      <span>
                        {MUSIC_MOODS.find((m) => m.id === story.musicMood)?.label[uiLang]}
                      </span>
                    </span>
                  </div>

                  {/* Live Music Volume Slider */}
                  <div className="flex flex-1 min-w-[180px] max-w-[300px] items-center gap-3">
                    <span className="text-[11px] font-semibold text-[#9CC0B0] whitespace-nowrap">
                      {uiLang === 'hi' ? 'वॉल्यूम' : 'Volume'}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={musicEnabled ? Math.round(musicVolume * 100) : 0}
                      onChange={(e) => {
                        const pct = parseInt(e.target.value, 10);
                        setMusicVolume(pct / 100);
                        if (pct > 0 && !musicEnabled) setMusicEnabled(true);
                        if (pct === 0 && musicEnabled) setMusicEnabled(false);
                      }}
                      aria-label="Background music volume"
                      className="w-full accent-[#10B981] cursor-pointer"
                    />
                    <span className="w-10 text-end font-mono-num text-xs font-bold text-[#F3D88B]">
                      {musicEnabled ? `${Math.round(musicVolume * 100)}%` : '0%'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Dedicated MP4 Export Panel (Story 9:16, Quotes 9:16, and Long Video 16:9) */}
            <div className="rounded-xl border border-[#D4AF37]/35 bg-[#04140E] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-[#F3D88B]">
                    <Film className="h-4 w-4 text-[#10B981]" />
                    <span>
                      {isActiveQuotes
                        ? uiLang === 'hi'
                          ? 'इस्लामी कोट्स MP4 वीडियो डाउनलोड करें'
                          : 'Download Islamic Quotes MP4 Video'
                        : uiLang === 'hi'
                          ? 'इस्लामी स्टोरी MP4 वीडियो डाउनलोड करें'
                          : 'Download Islamic Story MP4 Video'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#9CC0B0]">
                    {uiLang === 'hi'
                      ? `एनिमेटेड HD विज़ुअल्स, सुनहरे-सफ़ेद टेक्स्ट, इस्लामी पैटर्न, ट्रांज़िशन और शांत बैकग्राउंड संगीत के साथ (${formatTimer(totalDurationSec, totalDurationSec)})।`
                      : `Includes animated HD visuals, golden & white text, Islamic patterns, smooth transitions & soft background music (${formatTimer(totalDurationSec, totalDurationSec)}).`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => handleExportMp4('9:16')}
                    disabled={isExporting}
                    className="inline-flex min-h-[46px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-[#04140E] shadow-md transition-colors hover:bg-[#E8CC75] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  >
                    {exportingAspect === '9:16' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    <span>
                      {isActiveQuotes
                        ? uiLang === 'hi'
                          ? 'कोट्स MP4 (1080×1920)'
                          : 'Download Islamic Quotes MP4 (1080×1920)'
                        : uiLang === 'hi'
                          ? 'स्टोरी MP4 (1080×1920)'
                          : 'Download Islamic Story MP4 (1080×1920)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExportMp4('16:9')}
                    disabled={isExporting}
                    className="inline-flex min-h-[46px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/60 bg-[#0B2A1F] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#F3D88B] transition-colors hover:bg-[#10392B] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  >
                    {exportingAspect === '16:9' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Monitor className="h-4 w-4" />
                    )}
                    <span>
                      {uiLang === 'hi'
                        ? 'लॉन्ग वीडियो MP4 (1920×1080)'
                        : 'Long Video Export (1920×1080)'}
                    </span>
                  </button>
                </div>
              </div>

              {isExporting && exportProgress && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#D1FAE5]">
                    <span>{exportProgress.label}</span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-num text-[#F3D88B]">
                        {exportProgress.percent}%
                      </span>
                      <button
                        type="button"
                        onClick={handleCancelExport}
                        className="rounded-md border border-rose-500/40 bg-rose-950/40 px-2.5 py-0.5 text-[11px] font-semibold text-rose-200 hover:bg-rose-900/50 cursor-pointer"
                      >
                        {uiLang === 'hi' ? 'रद्द करें' : 'Cancel'}
                      </button>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#0A251B]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#10B981] to-[#F3D88B] transition-all duration-150"
                      style={{ width: `${exportProgress.percent}%` }}
                    />
                  </div>
                </div>
              )}

              {exportError && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{exportError}</span>
                </div>
              )}

              {exportedResult && !isExporting && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#10B981]/35 bg-[#059669]/15 px-3.5 py-2.5 text-xs text-[#D1FAE5]">
                  <span>
                    {uiLang === 'hi'
                      ? `तैयार (${exportedResult.width}×${exportedResult.height} · ${exportedResult.durationSec}s · ${exportedResult.extension.toUpperCase()}): ${exportedResult.filename}`
                      : `Exported (${exportedResult.width}×${exportedResult.height} · ${exportedResult.durationSec}s · ${exportedResult.extension.toUpperCase()}): ${exportedResult.filename}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => triggerVideoDownload(exportedResult)}
                    className="inline-flex items-center gap-1 font-bold text-[#F3D88B] hover:underline cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{uiLang === 'hi' ? 'दोबारा डाउनलोड करें' : 'Download Again'}</span>
                  </button>
                </div>
              )}
              {/* Quick Copy Title, Description & Hashtags right alongside Video Export */}
              {videoSeo && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#10B981]/20 pt-3.5">
                  <span className="text-xs font-semibold text-[#F3D88B]">
                    {uiLang === 'hi'
                      ? `वीडियो के साथ तुरंत कॉपी करें (${seoFormat === 'long' ? '16:9 लॉन्ग' : '9:16 शॉर्ट्स'}):`
                      : `Quick Copy with Video (${seoFormat === 'long' ? '16:9 Long' : '9:16 Shorts'}):`}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {(() => {
                      const activeSeoBundle =
                        seoFormat === 'long' ? videoSeo.long : videoSeo.shorts;
                      const primaryTitle = activeSeoBundle.titles[0]?.title || story.title;
                      const hashtagsLine = activeSeoBundle.hashtags.join(' ');
                      return (
                        <>
                          <button
                            type="button"
                            onClick={() => handleQuickCopyExportMeta('exp_title', primaryTitle)}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#071B14] px-3 text-xs font-semibold text-[#F3D88B] hover:border-[#D4AF37] whitespace-nowrap cursor-pointer"
                          >
                            {quickCopyKey === 'exp_title' ? (
                              <Check className="h-3.5 w-3.5 text-[#10B981]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {quickCopyKey === 'exp_title'
                                ? uiLang === 'hi'
                                  ? 'टाइटल कॉपी'
                                  : 'Title Copied'
                                : uiLang === 'hi'
                                  ? 'टाइटल कॉपी करें'
                                  : 'Copy Title'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleQuickCopyExportMeta('exp_desc', activeSeoBundle.description)
                            }
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#10B981]/35 bg-[#071B14] px-3 text-xs font-semibold text-[#D1FAE5] hover:border-[#D4AF37] whitespace-nowrap cursor-pointer"
                          >
                            {quickCopyKey === 'exp_desc' ? (
                              <Check className="h-3.5 w-3.5 text-[#10B981]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {quickCopyKey === 'exp_desc'
                                ? uiLang === 'hi'
                                  ? 'डिस्क्रिप्शन कॉपी'
                                  : 'Desc Copied'
                                : uiLang === 'hi'
                                  ? 'डिस्क्रिप्शन कॉपी'
                                  : 'Copy Description'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleQuickCopyExportMeta('exp_hash', hashtagsLine)}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#10B981]/35 bg-[#071B14] px-3 text-xs font-semibold text-[#D1FAE5] hover:border-[#D4AF37] whitespace-nowrap cursor-pointer"
                          >
                            {quickCopyKey === 'exp_hash' ? (
                              <Check className="h-3.5 w-3.5 text-[#10B981]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {quickCopyKey === 'exp_hash'
                                ? uiLang === 'hi'
                                  ? 'हैशटैग कॉपी'
                                  : 'Hashtags Copied'
                                : uiLang === 'hi'
                                  ? 'हैशटैग कॉपी'
                                  : 'Copy Hashtags'}
                            </span>
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Premium Islamic Background Gallery (Makkah, Madinah, Green Dome, Al-Aqsa, Ramadan, HD Videos & User Uploads) */}
          <PremiumBackgroundGallery
            uiLang={uiLang}
            hasStory={true}
            activeVisualKey={activeScene?.visualKey}
            activeCustomMediaId={activeScene?.customMediaId}
            currentSceneNumber={currentSceneIndex + 1}
            goldenLightPreset={goldenLightPreset}
            onChangeGoldenLight={handleChangeGoldenLight}
            userUploads={userUploads}
            onUploadFiles={handleUploadGalleryFiles}
            onRemoveUpload={handleRemoveUpload}
            onApplyCatalogToCurrent={handleApplyCatalogToCurrent}
            onApplyCatalogToAll={handleApplyCatalogToAll}
            onApplyCustomToCurrent={handleApplyCustomToCurrent}
            onApplyCustomToAll={handleApplyCustomToAll}
            onAutoSacredRotation={handleAutoSacredRotation}
          />

          {/* Automatic YouTube SEO Generator (5 Titles, Description, 25+ Hashtags, Tags, Thumbnail Text, Keywords) */}
          <AutoVideoSeoPanel
            uiLang={uiLang}
            seoData={videoSeo}
            loading={seoLoading}
            error={seoError}
            seoFormat={seoFormat}
            onChangeSeoFormat={setSeoFormat}
            seoLang={seoLang}
            onChangeSeoLang={setSeoLang}
            onRegenerateSeo={(nextLang) => {
              if (story) void fetchAutoVideoSeo(story, nextLang || seoLang);
            }}
          />

          {/* Interactive Slides / Scenes Navigator (100% Viewer-Facing — Zero Prompts or Coding Text) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="font-display text-sm sm:text-base font-bold text-[#F8FAF9]">
                {isActiveQuotes
                  ? uiLang === 'hi'
                    ? `सभी ${story.scenes.length} इस्लामी कोट्स (प्रत्येक ${activeSceneDurationSec} सेकंड · विज़ुअल बदलें)`
                    : `All ${story.scenes.length} Islamic Quotes (${activeSceneDurationSec}s each · Tap to Jump or Swap Visual)`
                  : uiLang === 'hi'
                    ? `सभी ${story.scenes.length} एनिमेटेड सीन (प्रत्येक ${activeSceneDurationSec} सेकंड · विज़ुअल बदलें)`
                    : `All ${story.scenes.length} Animated Scenes (${activeSceneDurationSec}s each · Tap to Jump or Swap Visual)`}
              </h4>
              <span className="font-mono-num text-xs text-[#9CC0B0]">
                {formatTimer(totalDurationSec, totalDurationSec)}
              </span>
            </div>

            <div className="grid max-h-[560px] grid-cols-1 gap-3 overflow-y-auto pe-1 sm:grid-cols-2 lg:grid-cols-4">
              {story.scenes.map((scene, idx) => {
                const asset =
                  ANIMATED_VISUAL_CATALOG[scene.visualKey] ||
                  ANIMATED_VISUAL_CATALOG.makkah_kaaba_night;
                const customMedia = scene.customMediaId
                  ? userUploads.find((u) => u.id === scene.customMediaId)
                  : undefined;
                const isCurrent = idx === currentSceneIndex;
                const isEditing = editingSceneIdx === idx;

                return (
                  <div
                    key={scene.sceneNumber}
                    className={`flex flex-col justify-between rounded-xl border p-3 transition-colors ${
                      isCurrent
                        ? 'border-[#D4AF37] bg-[#0B2A1F]'
                        : 'border-[#10B981]/20 bg-[#04140E]'
                    }`}
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => handleJumpToScene(idx)}
                        className="group relative mb-2.5 block w-full overflow-hidden rounded-lg border border-white/10 aspect-[16/10] cursor-pointer"
                      >
                        {customMedia?.mediaType === 'video' ? (
                          <video
                            src={customMedia.src}
                            muted
                            loop
                            playsInline
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img
                            src={
                              customMedia
                                ? customMedia.src
                                : asset.posterSrc || asset.src
                            }
                            alt={customMedia ? customMedia.name : asset.label[uiLang]}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
                        <div className="absolute top-2 inset-x-2 flex items-center justify-between text-[11px] font-mono-num font-bold text-[#F3D88B]">
                          <span>
                            {isActiveQuotes ? 'Q' : 'S'}
                            {String(scene.sceneNumber).padStart(2, '0')}
                          </span>
                          <span>{formatSlideRange(idx, activeSceneDurationSec)}</span>
                        </div>
                        <div className="absolute bottom-2 inset-x-2 text-start text-[11px] font-semibold text-white truncate">
                          {customMedia ? customMedia.name : asset.label[uiLang]}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleJumpToScene(idx)}
                        className="w-full text-start cursor-pointer"
                      >
                        <h5
                          dir={isStoryRtl ? 'rtl' : 'ltr'}
                          className={`text-xs font-bold text-[#F3D88B] ${
                            isStoryRtl ? 'font-urdu-output text-sm' : ''
                          }`}
                        >
                          {scene.title}
                        </h5>
                        <p
                          dir={isStoryRtl ? 'rtl' : 'ltr'}
                          className={`mt-1 text-xs leading-relaxed ${
                            story.bilingualHindiUrdu && scene.urduCaptionText
                              ? 'font-medium text-[#F9E4A6]'
                              : 'text-[#E2F3EC]'
                          } ${isStoryRtl ? 'font-urdu-output text-sm' : ''}`}
                        >
                          {scene.captionText}
                        </p>
                        {story.bilingualHindiUrdu && scene.urduCaptionText && (
                          <p
                            dir="rtl"
                            className="mt-2 border-t border-[#D4AF37]/20 pt-2 font-urdu-output text-sm leading-[2] text-white"
                          >
                            {scene.urduCaptionText}
                          </p>
                        )}
                        {scene.attribution && (
                          <p
                            dir={isStoryRtl ? 'rtl' : 'ltr'}
                            className={`mt-1.5 text-[11px] font-medium text-[#D4AF37] ${
                              isStoryRtl ? 'font-urdu-output' : ''
                            }`}
                          >
                            — {scene.attribution}
                          </p>
                        )}
                        {story.bilingualHindiUrdu && scene.urduAttribution && (
                          <p
                            dir="rtl"
                            className="mt-0.5 font-urdu-output text-[11px] text-[#9CC0B0]"
                          >
                            {scene.urduAttribution}
                          </p>
                        )}
                      </button>
                    </div>

                    <div className="mt-3 border-t border-[#10B981]/15 pt-2.5">
                      <button
                        type="button"
                        onClick={() => setEditingSceneIdx(isEditing ? null : idx)}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#34D399] hover:text-[#F3D88B] cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>
                          {isEditing
                            ? uiLang === 'hi'
                              ? 'विज़ुअल सूची बंद करें'
                              : 'Close Visuals'
                            : uiLang === 'hi'
                              ? 'बैकग्राउंड बदलें (25 HD/4K)'
                              : 'Change Background (25 HD/4K)'}
                        </span>
                      </button>

                      {isEditing && (
                        <div className="mt-2 grid max-h-40 grid-cols-2 gap-1.5 overflow-y-auto pe-1">
                          {ANIMATED_VISUAL_LIST.map((vis) => (
                            <button
                              key={vis.key}
                              type="button"
                              onClick={() => handleSwapSceneVisual(idx, vis.key)}
                              className={`rounded-md border px-2 py-1 text-[10px] font-medium text-start truncate cursor-pointer ${
                                scene.visualKey === vis.key
                                  ? 'border-[#D4AF37] bg-[#0B2A1F] text-[#F3D88B]'
                                  : 'border-[#10B981]/20 bg-[#071B14] text-[#9CC0B0] hover:text-white'
                              }`}
                            >
                              {vis.label[uiLang]}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Authentic Source & Scholarly Respect Footer */}
          <div className="rounded-xl border border-[#D4AF37]/25 bg-[#04140E] p-4 space-y-2 text-xs">
            <div className="flex items-start gap-2 text-[#D1FAE5]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
              <span>{story.sourceNote}</span>
            </div>
            {story.unverifiedNote && (
              <div className="flex items-start gap-2 text-amber-200/90">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>{story.unverifiedNote}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full Screen Theater Modal (Vertical 9:16 & Widescreen 16:9 with Music Volume Controls) */}
      {isFullscreen && story && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#020A07]/96 p-3 sm:p-6 backdrop-blur-md"
        >
          <div className="mb-3 flex w-full max-w-[960px] items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-mono-num text-xs text-[#F3D88B]">
                {isActiveQuotes
                  ? `Quote ${currentSceneIndex + 1} / ${story.scenes.length}`
                  : `Scene ${currentSceneIndex + 1} / ${story.scenes.length}`}{' '}
                · {formatTimer(currentTime, totalDurationSec)} /{' '}
                {formatTimer(totalDurationSec, totalDurationSec)}
              </div>
              <div className="truncate text-sm font-bold text-white">{story.title}</div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setAspectRatio((prev) => (prev === '9:16' ? '16:9' : '9:16'))
                }
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#10B981]/35 bg-[#071B14] px-3 text-xs font-semibold text-[#D1FAE5] hover:border-[#D4AF37] cursor-pointer"
              >
                {aspectRatio === '9:16' ? (
                  <>
                    <Monitor className="h-3.5 w-3.5" />
                    <span>16:9</span>
                  </>
                ) : (
                  <>
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>9:16</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                aria-label="Exit full screen"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4AF37]/50 bg-[#071B14] text-[#F3D88B] hover:bg-[#0B2A1F] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div
            className={`relative flex-1 min-h-0 flex items-center justify-center w-full ${
              aspectRatio === '16:9' ? 'max-w-[960px]' : 'max-w-[440px]'
            }`}
          >
            <div
              className={`relative overflow-hidden rounded-2xl border border-[#D4AF37]/50 bg-black shadow-2xl max-h-full ${
                aspectRatio === '16:9'
                  ? 'w-full aspect-[16/9]'
                  : 'h-full max-h-[75vh] aspect-[9/16]'
              }`}
            >
              <canvas
                ref={fullscreenCanvasRef}
                width={previewDims.w}
                height={previewDims.h}
                onClick={handleTogglePlay}
                className="h-full w-full cursor-pointer object-contain"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 w-full max-w-[780px]">
            <button
              type="button"
              onClick={() => handleJumpToScene(Math.max(0, currentSceneIndex - 1))}
              disabled={currentSceneIndex === 0}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#10B981]/30 bg-[#071B14] text-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#059669] px-6 text-sm font-bold text-white hover:bg-[#10B981] cursor-pointer"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
              <span>
                {isPlaying
                  ? uiLang === 'hi'
                    ? 'रोकें'
                    : 'Pause'
                  : uiLang === 'hi'
                    ? 'चलाएँ'
                    : 'Play'}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                handleJumpToScene(Math.min(story.scenes.length - 1, currentSceneIndex + 1))
              }
              disabled={currentSceneIndex >= story.scenes.length - 1}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#10B981]/30 bg-[#071B14] text-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#10B981]/30 bg-[#071B14] px-4 text-xs font-semibold text-[#D1FAE5] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{uiLang === 'hi' ? 'शुरू से' : 'Restart'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMusicEnabled((prev) => !prev)}
              className={`inline-flex h-11 items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold cursor-pointer ${
                musicEnabled
                  ? 'border-[#D4AF37]/45 bg-[#0B2A1F] text-[#F3D88B]'
                  : 'border-white/15 bg-[#071B14] text-[#8BB3A2]'
              }`}
            >
              {musicEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              <span>{musicEnabled ? `${Math.round(musicVolume * 100)}%` : 'Muted'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#0B2A1F] px-4 text-xs font-semibold text-[#F3D88B] cursor-pointer"
            >
              <Minimize2 className="h-4 w-4" />
              <span>{uiLang === 'hi' ? 'बाहर निकलें' : 'Exit'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
