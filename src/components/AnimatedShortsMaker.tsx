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
  Mic,
  MicOff,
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
  HISTORY_ROTATION_KEYS,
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
  FailedVisualAsset,
  GoldenLightPreset,
  OutputLanguage,
  SavedProject,
  SceneVoiceoverTrack,
  UILanguage,
  UserUploadedMedia,
  VideoFormat,
  VoiceoverLanguage,
  VoiceoverVoicePreset,
} from '../types';
import { postApiJson } from '../utils/apiClient';
import {
  LiveShortsAudioController,
  VoiceoverMixOptions,
} from '../utils/shortsAudioEngine';
import {
  getActiveSpokenLineIndex,
  getSceneDurationSec,
  getSceneSliceAtTime,
  getStoryDurationSec,
  getStoryTimeline,
  isVideoMedia,
  LoadedVisualMap,
  preloadSingleCustomMedia,
  preloadStoryVisualsWithReport,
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
  initialContentMode?: AnimatedContentMode;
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

const URDU_VOICEOVER_LANG: VoiceoverLanguage = 'ur';

const URDU_MALE_VOICES: { id: VoiceoverVoicePreset; label: { en: string; hi: string } }[] = [
  {
    id: 'Charon',
    label: {
      en: 'Deep Emotional Urdu Male (Charon)',
      hi: 'गहरी भावुक उर्दू पुरुष आवाज़ (Charon)',
    },
  },
  {
    id: 'Fenrir',
    label: {
      en: 'Warm Storytelling Urdu Male (Fenrir)',
      hi: 'प्रभावशाली किस्सागोई उर्दू पुरुष आवाज़ (Fenrir)',
    },
  },
];

function classifyHonestResolutionBadge(width: number, height: number, isVideo: boolean): string {
  if (!width || !height) return isVideo ? 'MY VIDEO' : 'MY PHOTO';
  const longSide = Math.max(width, height);
  const shortSide = Math.min(width, height);
  if (longSide >= 3840 || shortSide >= 2160) {
    return `4K UHD ${width}×${height}`;
  }
  if (longSide >= 2560 || shortSide >= 1440) {
    return `2K QHD ${width}×${height}`;
  }
  if (longSide >= 1920 || shortSide >= 1080) {
    return isVideo ? `1080p MP4` : `Full HD ${width}×${height}`;
  }
  if (longSide >= 1280 || shortSide >= 720) {
    return `HD ${width}×${height}`;
  }
  return `SD ${width}×${height}`;
}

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
  initialContentMode,
  onSaveProject,
}) => {
  // Primary Content Mode: Islamic History Stories vs Islamic Quotes & Naseehat
  const [contentMode, setContentMode] = useState<AnimatedContentMode>(
    initialContentMode || 'story'
  );
  const [topic, setTopic] = useState<string>(
    initialTopic?.trim() ||
      (initialContentMode === 'quotes'
        ? ANIMATED_QUOTE_PRESETS[0].topic
        : ANIMATED_HISTORY_PRESETS[0].topic)
  );
  const [language, setLanguage] = useState<OutputLanguage>('hi');
  const [bilingualHindiUrdu, setBilingualHindiUrdu] = useState<boolean>(true);
  const [quoteDurationSec, setQuoteDurationSec] = useState<5 | 6 | 7>(6);
  const [musicMood, setMusicMood] = useState<AnimatedMusicMood>('sanctuary_ambient');
  const [sceneCount, setSceneCount] = useState<AnimatedSceneCount>(6);
  const [aspectRatio, setAspectRatio] = useState<AnimatedAspectRatio>('9:16');

  // Generated Visual Deck State
  const [story, setStory] = useState<AnimatedShortStory | null>(null);
  const [generatingStage, setGeneratingStage] = useState<'idle' | 'content' | 'visuals' | 'voice'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [failedVisuals, setFailedVisuals] = useState<FailedVisualAsset[]>([]);
  const [imageMap, setImageMap] = useState<LoadedVisualMap>({});

  // Interactive Video Player & Background Music Controls
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [autoPlay, setAutoPlay] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);
  const [musicVolume, setMusicVolume] = useState<number>(0.45); // Calm low volume by default
  const [editingSceneIdx, setEditingSceneIdx] = useState<number | null>(null);

  // Optional Line-by-Line Urdu Male AI Voiceover Controls (OFF by default to preserve music-only mode)
  const [voiceoverEnabled, setVoiceoverEnabled] = useState<boolean>(false);
  const [voiceoverVoice, setVoiceoverVoice] = useState<VoiceoverVoicePreset>('Charon');
  const [voiceoverSpeed, setVoiceoverSpeed] = useState<number>(1.0);
  const [voiceoverVolume, setVoiceoverVolume] = useState<number>(0.95);
  const [voiceoverTracks, setVoiceoverTracks] = useState<Record<number, SceneVoiceoverTrack>>({});
  const [voiceoverMeta, setVoiceoverMeta] = useState<{
    language: VoiceoverLanguage;
    voiceName: VoiceoverVoicePreset;
  } | null>(null);
  const [voiceoverLoading, setVoiceoverLoading] = useState<boolean>(false);
  const [voiceoverError, setVoiceoverError] = useState<string | null>(null);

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
    if (initialContentMode) {
      setContentMode(initialContentMode);
      if (!initialTopic?.trim()) {
        setTopic(
          initialContentMode === 'quotes'
            ? ANIMATED_QUOTE_PRESETS[0].topic
            : ANIMATED_HISTORY_PRESETS[0].topic
        );
      }
      if (initialContentMode === 'quotes') {
        setSceneCount((prev) => (prev === 24 || prev === 30 ? 8 : prev));
      }
    }
  }, [initialContentMode, initialTopic]);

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

  const activeVoiceoverOptions = useMemo<VoiceoverMixOptions>(
    () => ({
      enabled: voiceoverEnabled && Object.keys(voiceoverTracks).length > 0,
      tracks: voiceoverTracks,
      speed: voiceoverSpeed,
      volume: voiceoverVolume,
    }),
    [voiceoverEnabled, voiceoverTracks, voiceoverSpeed, voiceoverVolume]
  );

  // Smooth real-time music & voiceover volume updates without interrupting playback
  useEffect(() => {
    if (isPlaying) {
      audioControllerRef.current?.setVolume(
        musicEnabled,
        musicVolume,
        activeVoiceoverOptions.enabled,
        voiceoverVolume
      );
    }
  }, [musicEnabled, musicVolume, activeVoiceoverOptions.enabled, voiceoverVolume, isPlaying]);

  const activePresets =
    contentMode === 'quotes' ? ANIMATED_QUOTE_PRESETS : ANIMATED_HISTORY_PRESETS;
  const activeLengthOptions =
    contentMode === 'quotes' ? ANIMATED_QUOTE_LENGTH_OPTIONS : ANIMATED_SCENE_LENGTH_OPTIONS;
  const formUnitDurationSec = contentMode === 'quotes' ? quoteDurationSec : 5;

  const activeTimeline = useMemo(
    () => getStoryTimeline(story, activeVoiceoverOptions),
    [story, activeVoiceoverOptions]
  );
  const activeSceneDurationSec = getSceneDurationSec(story);
  const totalScenes = story?.scenes.length || sceneCount;
  const totalDurationSec = activeTimeline.totalDurationSec;
  const currentSliceInfo = getSceneSliceAtTime(story, currentTime, activeVoiceoverOptions);
  const currentSceneIndex = currentSliceInfo.slice
    ? currentSliceInfo.slice.sceneIndex
    : Math.min(Math.max(0, totalScenes - 1), Math.floor(currentTime / activeSceneDurationSec));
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
    (timeSec: number, voiceOverride?: VoiceoverMixOptions) => {
      if (!story) return;
      const vo = voiceOverride ?? activeVoiceoverOptions;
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
          timeSec,
          vo
        );
      }
    },
    [story, imageMap, activeVoiceoverOptions]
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
  }, [story, imageMap, aspectRatio, isFullscreen, activeVoiceoverOptions, paintFrameAt]);

  const stopPlayback = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    audioControllerRef.current?.stop();
    syncStoryVideoElements(story, imageMap, playTimeRef.current, false, activeVoiceoverOptions);
    setIsPlaying(false);
  }, [story, imageMap, activeVoiceoverOptions]);

  const startPlaybackFrom = useCallback(
    (
      startSec: number,
      storyOverride?: AnimatedShortStory,
      visualsOverride?: LoadedVisualMap,
      voiceOverride?: VoiceoverMixOptions
    ) => {
      const activeStory = storyOverride || story;
      if (!activeStory || activeStory.scenes.length === 0) return;

      const activeImages = visualsOverride || imageMap;
      const activeVoice = voiceOverride ?? activeVoiceoverOptions;
      const timeline = getStoryTimeline(activeStory, activeVoice);
      const durationSec = timeline.totalDurationSec;
      const safeStart = startSec >= durationSec - 0.05 ? 0 : Math.max(0, startSec);
      playTimeRef.current = safeStart;
      setCurrentTime(safeStart);

      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      setIsPlaying(true);

      const { slice: startSlice } = getSceneSliceAtTime(activeStory, safeStart, activeVoice);
      const stopLimitSec = autoPlay
        ? durationSec
        : Math.min(durationSec, startSlice ? startSlice.endSec : durationSec);

      audioControllerRef.current?.startFrom({
        story: activeStory,
        startTimeSec: safeStart,
        musicEnabled,
        musicVolume,
        voiceover: activeVoice,
      });
      syncStoryVideoElements(activeStory, activeImages, safeStart, true, activeVoice);

      lastFrameTsRef.current = performance.now();

      const tick = (now: number) => {
        const dt = Math.min(0.1, (now - lastFrameTsRef.current) / 1000);
        lastFrameTsRef.current = now;
        const nextTime = playTimeRef.current + dt;

        if (nextTime >= stopLimitSec) {
          const finalT = stopLimitSec >= durationSec ? durationSec : stopLimitSec;
          playTimeRef.current = finalT;
          setCurrentTime(finalT);
          syncStoryVideoElements(activeStory, activeImages, finalT, false, activeVoice);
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
              Math.min(durationSec - 0.01, finalT),
              activeVoice
            );
          }
          audioControllerRef.current?.stop();
          syncStoryVideoElements(activeStory, activeImages, finalT, false, activeVoice);
          setIsPlaying(false);
          rafRef.current = null;
          return;
        }

        playTimeRef.current = nextTime;
        setCurrentTime(nextTime);
        syncStoryVideoElements(activeStory, activeImages, nextTime, true, activeVoice);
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
            nextTime,
            activeVoice
          );
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [story, autoPlay, musicEnabled, musicVolume, imageMap, activeVoiceoverOptions]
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
    const clampedIdx = Math.max(0, Math.min(story.scenes.length - 1, sceneIdx));
    const targetSlice = activeTimeline.slices[clampedIdx];
    const targetSec = targetSlice ? targetSlice.startSec : clampedIdx * getSceneDurationSec(story);
    if (isPlaying) {
      startPlaybackFrom(targetSec);
    } else {
      playTimeRef.current = targetSec;
      setCurrentTime(targetSec);
      syncStoryVideoElements(story, imageMap, targetSec, false, activeVoiceoverOptions);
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
      syncStoryVideoElements(story, imageMap, clamped, false, activeVoiceoverOptions);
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
        voiceover: activeVoiceoverOptions,
      });
    }
  };

  // Real Gemini 3.8 TTS Line-by-Line Voiceover Generator (ZERO fake sample audio)
  const generateVoiceoverForStory = useCallback(
    async (
      targetStory: AnimatedShortStory,
      voiceOverride?: VoiceoverVoicePreset
    ): Promise<Record<number, SceneVoiceoverTrack> | null> => {
      const targetVoice = voiceOverride ?? voiceoverVoice;
      setVoiceoverLoading(true);
      setVoiceoverError(null);
      try {
        const res = await postApiJson<{
          language: VoiceoverLanguage;
          voiceName: VoiceoverVoicePreset;
          totalVoiceDurationSec: number;
          tracks: SceneVoiceoverTrack[];
        }>(
          '/api/voiceover',
          {
            scenes: targetStory.scenes,
            contentMode: targetStory.contentMode,
            language: URDU_VOICEOVER_LANG,
            voiceName: targetVoice,
            topic: targetStory.topic,
          },
          uiLang
        );

        if (!res.ok) {
          setVoiceoverError(res.error);
          return null;
        }

        const trackMap: Record<number, SceneVoiceoverTrack> = {};
        for (const t of res.data.tracks || []) {
          if (t && typeof t.sceneNumber === 'number' && t.audioBase64) {
            trackMap[t.sceneNumber] = t;
          }
        }

        if (Object.keys(trackMap).length === 0) {
          setVoiceoverError('Urdu AI Voiceover returned no audio tracks. Please retry.');
          return null;
        }

        setVoiceoverTracks(trackMap);
        setVoiceoverMeta({ language: URDU_VOICEOVER_LANG, voiceName: targetVoice });
        setExportedResult(null);
        return trackMap;
      } catch (err) {
        setVoiceoverError(
          err instanceof Error
            ? err.message
            : 'Could not generate Urdu AI voiceover. Please try again.'
        );
        return null;
      } finally {
        setVoiceoverLoading(false);
      }
    },
    [voiceoverVoice, uiLang]
  );

  const handleToggleVoiceover = async () => {
    const nextEnabled = !voiceoverEnabled;
    setVoiceoverEnabled(nextEnabled);
    setVoiceoverError(null);
    setExportedResult(null);

    if (!nextEnabled) {
      // Switching OFF returns immediately to music-only mode
      if (isPlaying && story) {
        startPlaybackFrom(0, story, imageMap, {
          enabled: false,
          tracks: {},
          speed: voiceoverSpeed,
          volume: voiceoverVolume,
        });
      }
      return;
    }

    // Turning ON: if a story is already loaded and tracks don't match current Urdu male voice, synthesize now
    if (story) {
      const needsSynth =
        Object.keys(voiceoverTracks).length !== story.scenes.length ||
        voiceoverMeta?.language !== URDU_VOICEOVER_LANG ||
        voiceoverMeta?.voiceName !== voiceoverVoice;
      if (needsSynth) {
        stopPlayback();
        const generatedTracks = await generateVoiceoverForStory(story, voiceoverVoice);
        if (generatedTracks) {
          startPlaybackFrom(0, story, imageMap, {
            enabled: true,
            tracks: generatedTracks,
            speed: voiceoverSpeed,
            volume: voiceoverVolume,
          });
        }
      } else if (isPlaying) {
        startPlaybackFrom(0, story, imageMap, {
          enabled: true,
          tracks: voiceoverTracks,
          speed: voiceoverSpeed,
          volume: voiceoverVolume,
        });
      }
    }
  };

  const handleChangeVoiceSpeed = (nextSpeed: number) => {
    setVoiceoverSpeed(nextSpeed);
    setExportedResult(null);
    if (isPlaying && story && activeVoiceoverOptions.enabled) {
      startPlaybackFrom(0, story, imageMap, {
        ...activeVoiceoverOptions,
        speed: nextSpeed,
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
    setVoiceoverTracks({});
    setVoiceoverMeta(null);
    setVoiceoverError(null);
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
      setFailedVisuals([]);
      setGeneratingStage('visuals');

      // Kick off Automatic YouTube SEO Generation in parallel with media preloading
      void fetchAutoVideoSeo(generated, generated.language);

      const visualKeys = generated.scenes.map((s) => s.visualKey);
      const { mediaMap: loadedVisuals, failedAssets } = await preloadStoryVisualsWithReport(
        visualKeys,
        userUploads
      );
      if (generationRunIdRef.current !== runId) return;

      const mergedImages = { ...imageMap, ...loadedVisuals };
      setImageMap(mergedImages);
      setFailedVisuals(failedAssets);

      let initialVoiceOptions: VoiceoverMixOptions = {
        enabled: false,
        tracks: {},
        speed: voiceoverSpeed,
        volume: voiceoverVolume,
      };

      if (voiceoverEnabled) {
        setGeneratingStage('voice');
        const generatedTracks = await generateVoiceoverForStory(
          generated,
          voiceoverVoice
        );
        if (generationRunIdRef.current !== runId) return;
        if (generatedTracks) {
          initialVoiceOptions = {
            enabled: true,
            tracks: generatedTracks,
            speed: voiceoverSpeed,
            volume: voiceoverVolume,
          };
        }
      }

      setGeneratingStage('idle');
      playTimeRef.current = 0;
      setCurrentTime(0);

      setTimeout(() => {
        playerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (failedAssets.length === 0) {
          startPlaybackFrom(0, generated, mergedImages, initialVoiceOptions);
        }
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

  const handleRetryFailedVisuals = async () => {
    if (!story) return;
    setFailedVisuals([]);
    const visualKeys = story.scenes.map((s) => s.visualKey);
    const { mediaMap: loadedVisuals, failedAssets } = await preloadStoryVisualsWithReport(
      visualKeys,
      userUploads
    );
    const mergedImages = { ...imageMap, ...loadedVisuals };
    setImageMap(mergedImages);
    setFailedVisuals(failedAssets);
    if (failedAssets.length === 0) {
      paintFrameAt(playTimeRef.current);
    }
  };

  const handleSwapSceneVisual = async (sceneIdx: number, visualKey: AnimatedVisualKey) => {
    if (!story) return;
    let nextMap = imageMap;
    if (!imageMap[visualKey]) {
      const { mediaMap: loaded, failedAssets } = await preloadStoryVisualsWithReport([visualKey]);
      if (failedAssets.length > 0) {
        setFailedVisuals(failedAssets);
        return;
      }
      setFailedVisuals((prev) => prev.filter((f) => f.key !== visualKey));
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
      const { mediaMap: loaded, failedAssets } = await preloadStoryVisualsWithReport([key]);
      if (failedAssets.length > 0) {
        setFailedVisuals(failedAssets);
        return;
      }
      setFailedVisuals([]);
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
    const dimensionUpdates = new Map<
      string,
      { width: number; height: number; resolutionBadge: string }
    >();
    for (const [id, mediaEl] of loadedEntries) {
      if (mediaEl) {
        additions[id] = mediaEl;
        const isVid = isVideoMedia(mediaEl);
        const w = isVid
          ? mediaEl.videoWidth || 0
          : mediaEl instanceof HTMLCanvasElement
            ? mediaEl.width || 0
            : mediaEl.naturalWidth || 0;
        const h = isVid
          ? mediaEl.videoHeight || 0
          : mediaEl instanceof HTMLCanvasElement
            ? mediaEl.height || 0
            : mediaEl.naturalHeight || 0;
        dimensionUpdates.set(id, {
          width: w,
          height: h,
          resolutionBadge: classifyHonestResolutionBadge(w, h, isVid),
        });
      }
    }
    if (dimensionUpdates.size > 0) {
      setUserUploads((prev) =>
        prev.map((item) => {
          const info = dimensionUpdates.get(item.id);
          return info ? { ...item, ...info } : item;
        })
      );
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
        syncStoryVideoElements(updatedStory, mergedMap, playTimeRef.current, true, activeVoiceoverOptions);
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
    const rotationPool =
      story.contentMode === 'story' ? HISTORY_ROTATION_KEYS : SACRED_ROTATION_KEYS;
    const neededKeys = story.scenes.map((_, idx) => rotationPool[idx % rotationPool.length]);
    const { mediaMap: loaded, failedAssets } = await preloadStoryVisualsWithReport(neededKeys);
    setFailedVisuals(failedAssets);
    const nextMap = { ...imageMap, ...loaded };
    setImageMap(nextMap);
    const updatedStory: AnimatedShortStory = {
      ...story,
      scenes: story.scenes.map((sc, idx) => ({
        ...sc,
        visualKey: neededKeys[idx],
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
      let exportVoiceOptions = activeVoiceoverOptions;
      if (voiceoverEnabled && Object.keys(voiceoverTracks).length !== story.scenes.length) {
        setExportProgress({
          stage: 'audio',
          percent: 3,
          label:
            uiLang === 'hi'
              ? 'उर्दू AI वॉइसओवर तैयार हो रहा है...'
              : 'Generating synchronized Urdu male voiceover...',
        });
        const freshTracks = await generateVoiceoverForStory(story, voiceoverVoice);
        if (!freshTracks) {
          throw new Error(
            voiceoverError ||
              'Could not generate Urdu AI voiceover before export. Switch Voiceover OFF to export music-only MP4, or retry.'
          );
        }
        exportVoiceOptions = {
          enabled: true,
          tracks: freshTracks,
          speed: voiceoverSpeed,
          volume: voiceoverVolume,
        };
      }

      const exported = await exportAnimatedShortMp4({
        story,
        imageMap,
        customMediaList: userUploads,
        aspectRatio: targetAspect,
        musicEnabled,
        musicVolume,
        voiceover: exportVoiceOptions,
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

    const durSec = getStoryDurationSec(story, activeVoiceoverOptions);
    onSaveProject({
      type: 'islamic',
      title: `${isQuotes ? (story.bilingualHindiUrdu ? 'Bilingual Hindi+Urdu Quotes Video' : 'Islamic Quotes Video') : 'Islamic Story Video'} (${story.scenes.length} · ${formatTimer(durSec, durSec)}): ${story.title}`,
      format: aspectRatio === '16:9' ? 'long' : 'shorts',
      outputLang: story.language,
      summary: `${story.scenes.length} ${isQuotes ? `Quotes × ${slideDur}s${story.bilingualHindiUrdu ? ' · हिंदी + اردو' : ''}` : 'Scenes'} · ${activeVoiceoverOptions.enabled ? 'Urdu Male Voiceover + Subtle Music' : 'Soft Music Only'} · 9:16 & 16:9 MP4`,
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
              ? 'border-[#16834A] bg-[#ECFDF3] shadow-lg'
              : 'border-[#E5E7EB] bg-[#F5F5F5] hover:border-[#16834A]/35'
          }`}
        >
          <span
            className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
              contentMode === 'story'
                ? 'border-[#16834A]/35 bg-[#ECFDF3] text-[#16834A]'
                : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#16834A]'
            }`}
          >
            <BookOpen className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`font-display text-sm sm:text-base font-bold ${
                  contentMode === 'story' ? 'text-[#16834A]' : 'text-[#111111]'
                }`}
              >
                {uiLang === 'hi' ? 'A. इस्लामी इतिहास की कहानियाँ' : 'A. Islamic History Stories'}
              </span>
              <span className="font-mono-num text-[11px] text-[#16834A]">5s / Scene</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#666666]">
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
              ? 'border-[#16834A] bg-[#ECFDF3] shadow-lg'
              : 'border-[#E5E7EB] bg-[#F5F5F5] hover:border-[#16834A]/35'
          }`}
        >
          <span
            className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
              contentMode === 'quotes'
                ? 'border-[#16834A]/35 bg-[#ECFDF3] text-[#16834A]'
                : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#16834A]'
            }`}
          >
            <Quote className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`font-display text-sm sm:text-base font-bold ${
                  contentMode === 'quotes' ? 'text-[#16834A]' : 'text-[#111111]'
                }`}
              >
                {uiLang === 'hi' ? 'B. इस्लामी कोट्स व नसीहतें' : 'B. Islamic Quotes & Naseehat'}
              </span>
              <span className="font-mono-num text-[11px] text-[#16834A]">
                हिंदी + اردو · 5–7s
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#666666]">
              {uiLang === 'hi'
                ? 'ऊपर सुनहरी हिंदी और नीचे ख़ूबसूरत नस्तालीक़ उर्दू अनुवाद एक साथ — काबा शरीफ़, मस्जिद-ए-नबवी, क़ुरआन क्लोज़-अप व 1080p सिनेमा वीडियो बैकग्राउंड और शांत संगीत के साथ।'
                : 'Bilingual golden Hindi (upper) + Nastaliq Urdu (lower) together in every scene over Kaaba, Madinah, Quran & 1080p cinema backgrounds with soft music only.'}
            </p>
          </div>
        </button>
      </div>

      {/* Creation Form: Presets, Topic, Length, Language, Format & Soft Music Mood */}
      <form
        onSubmit={handleCreateAnimatedVideo}
        className="rounded-2xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 sm:p-6 space-y-5"
      >
        {/* Step 1: Curated Presets + Topic Input */}
        <div>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <label
              htmlFor="animated-story-topic"
              className="text-xs font-bold text-[#16834A]"
            >
              {contentMode === 'quotes'
                ? uiLang === 'hi'
                  ? '1. इस्लामी कोट्स व नसीहत का विषय चुनें या लिखें'
                  : '1. Choose or Enter an Islamic Quotes & Naseehat Theme'
                : uiLang === 'hi'
                  ? '1. इस्लामी इतिहास की कहानी का विषय चुनें या लिखें'
                  : '1. Choose or Enter an Islamic History Story Topic'}
            </label>
            <span className="font-mono-num text-xs text-[#666666]">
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
                      ? 'border-[#16834A] bg-[#ECFDF3] text-[#16834A]'
                      : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666] hover:border-[#16834A]/35 hover:text-[#111111]'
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
            className="w-full min-h-[48px] rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-4 text-sm text-[#111111] placeholder-[#888888] focus:border-[#16834A] focus:outline-none"
          />
        </div>

        {/* Step 2: Scene / Quote Count & Timing Selector */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#16834A]">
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
                <span className="text-[11px] text-[#666666]">
                  {uiLang === 'hi' ? 'प्रति कोट समय:' : 'Time / Quote:'}
                </span>
                {([5, 6, 7] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setQuoteDurationSec(sec)}
                    className={`min-h-[30px] rounded-md border px-2.5 font-mono-num text-[11px] font-bold transition-colors cursor-pointer ${
                      quoteDurationSec === sec
                        ? 'border-[#16834A] bg-[#ECFDF3] text-[#16834A]'
                        : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666] hover:text-[#111111]'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            ) : (
              <span className="text-[11px] text-[#666666]">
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
                      ? 'border-[#16834A] bg-[#ECFDF3] text-[#16834A]'
                      : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666] hover:border-[#16834A]/35 hover:text-[#111111]'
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
            <span className="mb-2 block text-xs font-bold text-[#16834A]">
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
                    ? 'border-[#16834A] bg-[#ECFDF3] text-[#16834A]'
                    : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666] hover:border-[#16834A]/35 hover:text-[#111111]'
                }`}
              >
                <span className="truncate">
                  {uiLang === 'hi'
                    ? 'हिंदी + اردو · दोनों भाषाएँ एक साथ (बायलिंगुअल)'
                    : 'Hindi + Urdu (हिंदी + اردو) · Bilingual Cinematic'}
                </span>
                <span className="shrink-0 font-mono-num text-[10px] text-[#16834A]">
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
                        ? 'border-[#16834A] bg-[#ECFDF3] text-[#16834A]'
                        : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666] hover:border-[#16834A]/35 hover:text-[#111111]'
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-3">
            <span className="mb-2 block text-xs font-bold text-[#16834A]">
              {uiLang === 'hi' ? '4. वीडियो फ़ॉर्मेट' : '4. Video Format'}
            </span>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
              <button
                type="button"
                onClick={() => setAspectRatio('9:16')}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  aspectRatio === '9:16'
                    ? 'border-[#16834A] bg-[#ECFDF3] text-[#16834A]'
                    : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666] hover:text-[#111111]'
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
                    ? 'border-[#16834A] bg-[#ECFDF3] text-[#16834A]'
                    : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666] hover:text-[#111111]'
                }`}
              >
                <Monitor className="h-3.5 w-3.5 shrink-0" />
                <span>16:9 Long</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-2.5">
            <span className="block text-xs font-bold text-[#16834A]">
              {uiLang === 'hi'
                ? '5. संगीत व वैकल्पिक उर्दू वॉइसओवर'
                : '5. Music & Optional Urdu Voiceover'}
            </span>
            <div className="grid grid-cols-1 gap-2">
              {MUSIC_MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleChangeLiveMood(m.id)}
                  className={`min-h-[36px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    musicMood === m.id
                      ? 'border-[#16834A] bg-[#ECFDF3] text-[#111111]'
                      : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666] hover:text-[#111111]'
                  }`}
                >
                  {m.label[uiLang]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setVoiceoverEnabled((prev) => !prev)}
              className={`flex w-full min-h-[38px] items-center justify-between rounded-xl border px-3 text-xs font-bold transition-colors cursor-pointer ${
                voiceoverEnabled
                  ? 'border-[#16834A] bg-[#ECFDF3] text-[#16834A]'
                  : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666] hover:text-[#111111]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {voiceoverEnabled ? (
                  <Mic className="h-3.5 w-3.5 text-[#16834A]" />
                ) : (
                  <MicOff className="h-3.5 w-3.5 text-[#666666]" />
                )}
                <span>
                  {uiLang === 'hi'
                    ? 'उर्दू पुरुष वॉइसओवर (اردو)'
                    : 'Urdu Male Voiceover (اردو)'}
                </span>
              </span>
              <span className={voiceoverEnabled ? 'text-[#16834A]' : 'text-[#666666]'}>
                {voiceoverEnabled
                  ? uiLang === 'hi'
                    ? 'चालू (ON)'
                    : 'ON'
                  : uiLang === 'hi'
                    ? 'बंद (OFF)'
                    : 'OFF'}
              </span>
            </button>
          </div>
        </div>

        {/* Primary CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="submit"
            disabled={isGenerating}
            className="inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl bg-[#D62828] px-7 py-3 text-sm font-extrabold tracking-wide text-white shadow-sm transition-all hover:bg-[#B91C1C] disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-white" />
                <span>
                  {generatingStage === 'content'
                    ? contentMode === 'quotes'
                      ? uiLang === 'hi'
                        ? `${sceneCount} इस्लामी कोट्स तैयार हो रहे हैं...`
                        : `Creating ${sceneCount} Islamic Quotes...`
                      : uiLang === 'hi'
                        ? `${sceneCount} एनिमेटेड सीन बन रहे हैं...`
                        : `Creating ${sceneCount}-Scene Animated Story...`
                    : generatingStage === 'voice'
                      ? uiLang === 'hi'
                        ? 'उर्दू पुरुष वॉइसओवर और उर्दू सबटाइटल सिंक हो रहे हैं...'
                        : 'Synthesizing Line-by-Line Urdu Male Voiceover...'
                      : uiLang === 'hi'
                        ? 'HD इस्लामी विज़ुअल्स लोड हो रहे हैं...'
                        : 'Loading HD Islamic Visuals...'}
                </span>
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4 text-white" />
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

          <div className="flex items-center gap-2 text-xs text-[#666666]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#16834A]" />
            <span>
              {voiceoverEnabled
                ? uiLang === 'hi'
                  ? 'उर्दू पुरुष वॉइसओवर चालू · लाइन-बाय-लाइन उर्दू सबटाइटल सिंक + हल्का संगीत'
                  : 'Urdu Male Voiceover ON · Line-by-line Urdu subtitle sync + subtle lower music'
                : uiLang === 'hi'
                  ? 'वॉइसओवर बंद · शांत बैकग्राउंड संगीत व प्रामाणिक टेक्स्ट मोड'
                  : 'Voiceover OFF · Soft copyright-free music & authentic Islamic visuals'}
            </span>
          </div>
        </div>
      </form>

      {/* Error Banner */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D62828]" />
          <span>{error}</span>
        </div>
      )}

      {/* Generation Progress */}
      {isGenerating && (
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#F5F5F5] p-6 space-y-4">
          <div className="flex items-center gap-3 text-sm font-bold text-[#16834A]">
            <Loader2 className="h-5 w-5 animate-spin text-[#16834A]" />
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
                  ? 'border-[#16834A] bg-[#ECFDF3] text-[#16834A]'
                  : 'border-[#16834A]/40 bg-[#ECFDF3] text-[#111111]'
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
                  ? 'border-[#16834A] bg-[#ECFDF3] text-[#16834A]'
                  : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666]'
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
            <div className="flex items-start gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 text-xs leading-relaxed text-[#16834A]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#16834A]" />
              <span>{story.demoNotice}</span>
            </div>
          )}

          {/* Honest Visual Asset Load Error Banner (Never silently substitutes low-res/blank visuals) */}
          {failedVisuals.length > 0 && (
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-xs text-[#991B1B]">
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D62828]" />
                <div className="space-y-1">
                  <p className="font-bold text-[#991B1B]">
                    {uiLang === 'hi'
                      ? `${failedVisuals.length} प्रीमियम HD बैकग्राउंड लोड नहीं हो सके`
                      : `${failedVisuals.length} required HD visual asset(s) failed to load`}
                  </p>
                  <p className="text-[#991B1B]/90">
                    {failedVisuals
                      .slice(0, 3)
                      .map((a) => `${a.label}: ${a.reason}`)
                      .join(' · ')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRetryFailedVisuals}
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-[#FCA5A5] bg-[#FEE2E2] px-3 text-xs font-semibold text-[#111111] hover:bg-[#D62828] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{uiLang === 'hi' ? 'पुनः लोड करें' : 'Retry Visuals'}</span>
              </button>
            </div>
          )}

          {/* Main Theater + Controls Card */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 sm:p-6 space-y-5">
            {/* Top Theater Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#666666] font-mono-num">
                  <span className="text-[#16834A] font-semibold">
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
                  <span className="text-[#16834A]">
                    {activeVoiceoverOptions.enabled
                      ? uiLang === 'hi'
                        ? 'उर्दू पुरुष वॉइसओवर + हल्का संगीत'
                        : 'Urdu Male Voiceover + Subtle Music'
                      : uiLang === 'hi'
                        ? 'केवल शांत संगीत'
                        : 'Soft Music Only'}
                  </span>
                </div>
                <h3
                  dir={isStoryRtl ? 'rtl' : 'ltr'}
                  className={`mt-1 font-display text-lg sm:text-xl font-bold text-[#111111] ${
                    isStoryRtl ? 'font-urdu-output text-2xl' : ''
                  }`}
                >
                  {story.title}
                </h3>
              </div>

              {/* Aspect Switcher + Save Project */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-1">
                  <button
                    type="button"
                    onClick={() => setAspectRatio('9:16')}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      aspectRatio === '9:16'
                        ? 'bg-[#16834A] text-white'
                        : 'text-[#666666] hover:text-[#111111]'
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
                        ? 'bg-[#16834A] text-white'
                        : 'text-[#666666] hover:text-[#111111]'
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                    <span>16:9 Long</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleSaveProject}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-3.5 text-xs font-semibold text-[#111111] hover:border-[#16834A] whitespace-nowrap cursor-pointer"
                >
                  {savedNotice ? (
                    <Check className="h-3.5 w-3.5 text-[#16834A]" />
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
                className={`relative overflow-hidden rounded-2xl border border-[#16834A]/35 bg-black shadow-2xl w-full ${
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
                    <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#16834A] bg-[#ECFDF3] text-white shadow-xl">
                      <Play className="ml-1 h-7 w-7 fill-current" />
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsFullscreen(true)}
                  aria-label="Full screen preview"
                  className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-xl border border-[#16834A]/35 bg-[#F5F5F5] text-[#16834A] hover:bg-[#ECFDF3] cursor-pointer"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              </div>

              {/* Player Timeline, Transport & Music Volume Bar */}
              <div className="mt-4 w-full max-w-[880px] space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num text-[#666666]">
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
                  <span className="text-[#16834A]">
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
                  className="w-full accent-[#16834A] cursor-pointer"
                />

                {/* Playback Transport Row */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleJumpToScene(Math.max(0, currentSceneIndex - 1))}
                      disabled={currentSceneIndex === 0}
                      aria-label="Previous slide"
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#111111] hover:border-[#16834A] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>

                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      className="inline-flex h-11 min-w-[126px] items-center justify-center gap-2 rounded-xl bg-[#16834A] px-5 text-sm font-bold text-white hover:bg-[#147040] cursor-pointer"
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
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#111111] hover:border-[#16834A] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>

                    <button
                      type="button"
                      onClick={handleRestart}
                      className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-3.5 text-xs font-semibold text-[#111111] hover:border-[#16834A] cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>{uiLang === 'hi' ? 'शुरू से' : 'Restart'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsFullscreen(true)}
                      className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#ECFDF3] px-3.5 text-xs font-semibold text-[#16834A] hover:border-[#16834A] cursor-pointer"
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
                        ? 'border-[#16834A]/40 bg-[#ECFDF3] text-[#111111]'
                        : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666]'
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

                {/* Dedicated Background Music On/Off + Smooth Volume Control Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setMusicEnabled((prev) => !prev)}
                      className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-xs font-bold transition-colors cursor-pointer ${
                        musicEnabled
                          ? 'border-[#16834A]/35 bg-[#ECFDF3] text-[#16834A]'
                          : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666]'
                      }`}
                    >
                      {musicEnabled ? (
                        <Volume2 className="h-4 w-4 text-[#16834A]" />
                      ) : (
                        <VolumeX className="h-4 w-4 text-[#D62828]" />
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

                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#666666]">
                      <Music className="h-3.5 w-3.5 text-[#16834A]" />
                      <span>
                        {MUSIC_MOODS.find((m) => m.id === story.musicMood)?.label[uiLang]}
                      </span>
                    </span>
                  </div>

                  {/* Live Music Volume Slider */}
                  <div className="flex flex-1 min-w-[180px] max-w-[300px] items-center gap-3">
                    <span className="text-[11px] font-semibold text-[#666666] whitespace-nowrap">
                      {uiLang === 'hi' ? 'संगीत वॉल्यूम' : 'Music Vol'}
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
                      className="w-full accent-[#16834A] cursor-pointer"
                    />
                    <span className="w-10 text-end font-mono-num text-xs font-bold text-[#16834A]">
                      {musicEnabled ? `${Math.round(musicVolume * 100)}%` : '0%'}
                    </span>
                  </div>
                </div>

                {/* Optional Line-by-Line Urdu Male AI Voiceover Studio Bar */}
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleToggleVoiceover}
                        disabled={voiceoverLoading}
                        className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${
                          voiceoverEnabled
                            ? 'border-[#16834A] bg-[#ECFDF3] text-[#16834A]'
                            : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666] hover:text-[#111111]'
                        }`}
                      >
                        {voiceoverLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin text-[#16834A]" />
                        ) : voiceoverEnabled ? (
                          <Mic className="h-4 w-4 text-[#16834A]" />
                        ) : (
                          <MicOff className="h-4 w-4 text-[#666666]" />
                        )}
                        <span>
                          {voiceoverEnabled
                            ? uiLang === 'hi'
                              ? 'उर्दू वॉइसओवर: चालू (ON)'
                              : 'Urdu Voiceover: ON'
                            : uiLang === 'hi'
                              ? 'उर्दू वॉइसओवर: बंद (केवल संगीत)'
                              : 'Urdu Voiceover: OFF (Music Only)'}
                        </span>
                      </button>

                      {activeVoiceoverOptions.enabled && (
                        <span className="text-[11px] font-mono-num text-[#16834A]">
                          {uiLang === 'hi'
                            ? `اردو सिंक तैयार · ${Object.keys(voiceoverTracks).length}/${story.scenes.length} सीन · ${totalDurationSec.toFixed(1)}s`
                            : `Urdu Synced · ${Object.keys(voiceoverTracks).length}/${story.scenes.length} scenes · ${totalDurationSec.toFixed(1)}s`}
                        </span>
                      )}
                    </div>

                    {voiceoverEnabled && (
                      <button
                        type="button"
                        disabled={voiceoverLoading}
                        onClick={async () => {
                          stopPlayback();
                          const tracks = await generateVoiceoverForStory(story, voiceoverVoice);
                          if (tracks) {
                            startPlaybackFrom(0, story, imageMap, {
                              enabled: true,
                              tracks,
                              speed: voiceoverSpeed,
                              volume: voiceoverVolume,
                            });
                          }
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D62828] px-3.5 text-xs font-extrabold text-white hover:bg-[#B91C1C] disabled:opacity-60 cursor-pointer"
                      >
                        {voiceoverLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {voiceoverLoading
                            ? uiLang === 'hi'
                              ? 'उर्दू वॉइस बन रही है...'
                              : 'Generating Urdu Voice...'
                            : Object.keys(voiceoverTracks).length > 0 &&
                                voiceoverMeta?.voiceName === voiceoverVoice
                              ? uiLang === 'hi'
                                ? 'उर्दू वॉइस दोबारा बनाएँ'
                                : 'Regenerate Urdu Voice'
                              : uiLang === 'hi'
                                ? 'उर्दू वॉइसओवर बनाएँ'
                                : 'Generate Urdu Voiceover'}
                        </span>
                      </button>
                    )}
                  </div>

                  {voiceoverEnabled && (
                    <div className="space-y-3 border-t border-[#E5E7EB] pt-3">
                      {/* Urdu Male Voice Only Info & Deep Male Preset Selector */}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <span className="mb-1.5 block text-[11px] font-semibold text-[#666666]">
                            {uiLang === 'hi' ? 'वॉइस भाषा (केवल उर्दू)' : 'Voiceover Language (Urdu Only)'}
                          </span>
                          <div className="flex min-h-[36px] items-center justify-between gap-2 rounded-lg border border-[#16834A]/35 bg-[#ECFDF3] px-3 text-xs font-bold text-[#16834A]">
                            <span className="font-urdu-output text-sm">اردو (پاکستانی / ہندوستانی مردانہ آواز)</span>
                            <span className="shrink-0 font-mono-num text-[10px] text-[#16834A]">
                              URDU MALE
                            </span>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="voiceover-voice-select"
                            className="mb-1.5 block text-[11px] font-semibold text-[#666666]"
                          >
                            {uiLang === 'hi' ? 'गहरी उर्दू पुरुष आवाज़ चुनें' : 'Deep Pakistani/Indian Urdu Male Voice'}
                          </label>
                          <select
                            id="voiceover-voice-select"
                            value={voiceoverVoice}
                            onChange={(e) =>
                              setVoiceoverVoice(e.target.value as VoiceoverVoicePreset)
                            }
                            className="min-h-[36px] w-full rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-3 text-xs font-semibold text-[#111111] focus:border-[#16834A] focus:outline-none"
                          >
                            {URDU_MALE_VOICES.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.label[uiLang]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Speed & Voice Volume Sliders */}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="flex items-center gap-3">
                          <span className="text-[11px] font-semibold text-[#666666] whitespace-nowrap">
                            {uiLang === 'hi' ? 'वॉइस स्पीड' : 'Voice Speed'}
                          </span>
                          <input
                            type="range"
                            min={0.8}
                            max={1.25}
                            step={0.05}
                            value={voiceoverSpeed}
                            onChange={(e) => handleChangeVoiceSpeed(parseFloat(e.target.value))}
                            aria-label="Voiceover speed"
                            className="w-full accent-[#16834A] cursor-pointer"
                          />
                          <span className="w-12 text-end font-mono-num text-xs font-bold text-[#16834A]">
                            {voiceoverSpeed.toFixed(2)}×
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-[11px] font-semibold text-[#666666] whitespace-nowrap">
                            {uiLang === 'hi' ? 'वॉइस वॉल्यूम' : 'Voice Vol'}
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={Math.round(voiceoverVolume * 100)}
                            onChange={(e) =>
                              setVoiceoverVolume(parseInt(e.target.value, 10) / 100)
                            }
                            aria-label="Voiceover volume"
                            className="w-full accent-[#16834A] cursor-pointer"
                          />
                          <span className="w-10 text-end font-mono-num text-xs font-bold text-[#16834A]">
                            {Math.round(voiceoverVolume * 100)}%
                          </span>
                        </div>
                      </div>

                      {/* Synchronized Line-by-Line Urdu Subtitle Highlight Preview for Active Scene */}
                      {activeScene &&
                        voiceoverTracks[activeScene.sceneNumber]?.lines &&
                        voiceoverTracks[activeScene.sceneNumber].lines.length > 0 && (() => {
                          const activeTrack = voiceoverTracks[activeScene.sceneNumber];
                          const activeLineState = getActiveSpokenLineIndex(
                            activeTrack,
                            currentSliceInfo.localTimeSec,
                            voiceoverSpeed
                          );
                          return (
                            <div className="rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-3 py-2.5 space-y-1.5">
                              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#666666]">
                                {uiLang === 'hi'
                                  ? `सीन ${activeScene.sceneNumber} — लाइव उर्दू लाइन-बाय-लाइन सिंक`
                                  : `Scene ${activeScene.sceneNumber} — Live Urdu Line-by-Line Sync`}
                              </span>
                              <div dir="rtl" className="space-y-1.5">
                                {activeTrack.lines.map((ln) => {
                                  const isCurr = ln.lineIndex === activeLineState.lineIndex;
                                  return (
                                    <div
                                      key={ln.lineIndex}
                                      className={`flex items-center justify-between gap-3 rounded-md px-3 py-1.5 font-urdu-output text-sm transition-colors ${
                                        isCurr
                                          ? 'bg-[#ECFDF3] font-bold text-[#16834A] border border-[#16834A]/35'
                                          : 'text-[#666666]'
                                      }`}
                                    >
                                      <span>{ln.text}</span>
                                      <span
                                        dir="ltr"
                                        className="shrink-0 font-mono-num text-[10px] opacity-75"
                                      >
                                        {ln.startSec.toFixed(1)}s–{ln.endSec.toFixed(1)}s
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })()}

                      {voiceoverError && (
                        <div className="flex items-start gap-2 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-2.5 text-xs text-[#991B1B]">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D62828]" />
                          <span>{voiceoverError}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Dedicated MP4 Export Panel (Story 9:16, Quotes 9:16, and Long Video 16:9) */}
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-[#16834A]">
                    <Film className="h-4 w-4 text-[#16834A]" />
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
                  <p className="mt-1 text-xs text-[#666666]">
                    {activeVoiceoverOptions.enabled
                      ? uiLang === 'hi'
                        ? `HD विज़ुअल्स, लाइन-बाय-लाइन उर्दू सबटाइटल सिंक, उर्दू पुरुष वॉइसओवर, ट्रांज़िशन और हल्के बैकग्राउंड संगीत के साथ (${formatTimer(totalDurationSec, totalDurationSec)})।`
                        : `Includes HD visuals, synchronized Urdu line-by-line subtitles, deep Urdu male voiceover, transitions & subtle lower background music (${formatTimer(totalDurationSec, totalDurationSec)}).`
                      : uiLang === 'hi'
                        ? `एनिमेटेड HD विज़ुअल्स, सुनहरे-सफ़ेद टेक्स्ट, इस्लामी पैटर्न, ट्रांज़िशन और शांत बैकग्राउंड संगीत के साथ (${formatTimer(totalDurationSec, totalDurationSec)})।`
                        : `Includes animated HD visuals, golden & white text, Islamic patterns, smooth transitions & soft background music (${formatTimer(totalDurationSec, totalDurationSec)}).`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => handleExportMp4('9:16')}
                    disabled={isExporting}
                    className="inline-flex min-h-[46px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-[#D62828] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-md transition-colors hover:bg-[#B91C1C] disabled:opacity-60 whitespace-nowrap cursor-pointer"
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
                    className="inline-flex min-h-[46px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl border border-[#D62828]/35 bg-[#FEF2F2] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#D62828] transition-colors hover:bg-[#FEE2E2] disabled:opacity-60 whitespace-nowrap cursor-pointer"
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
                  <div className="flex items-center justify-between gap-2 text-xs text-[#111111]">
                    <span>{exportProgress.label}</span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-num text-[#16834A]">
                        {exportProgress.percent}%
                      </span>
                      <button
                        type="button"
                        onClick={handleCancelExport}
                        className="rounded-md border border-[#FCA5A5] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                      >
                        {uiLang === 'hi' ? 'रद्द करें' : 'Cancel'}
                      </button>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#ECFDF3]">
                    <div
                      className="h-full rounded-full bg-[#16834A] transition-all duration-150"
                      style={{ width: `${exportProgress.percent}%` }}
                    />
                  </div>
                </div>
              )}

              {exportError && (
                <div className="flex items-start gap-2 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D62828]" />
                  <span>{exportError}</span>
                </div>
              )}

              {exportedResult && !isExporting && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#16834A]/40 bg-[#ECFDF3] px-3.5 py-2.5 text-xs text-[#111111]">
                  <span>
                    {uiLang === 'hi'
                      ? `तैयार (${exportedResult.width}×${exportedResult.height} · ${exportedResult.durationSec}s · ${exportedResult.extension.toUpperCase()}): ${exportedResult.filename}`
                      : `Exported (${exportedResult.width}×${exportedResult.height} · ${exportedResult.durationSec}s · ${exportedResult.extension.toUpperCase()}): ${exportedResult.filename}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => triggerVideoDownload(exportedResult)}
                    className="inline-flex items-center gap-1 font-bold text-[#16834A] hover:underline cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{uiLang === 'hi' ? 'दोबारा डाउनलोड करें' : 'Download Again'}</span>
                  </button>
                </div>
              )}
              {/* Quick Copy Title, Description & Hashtags right alongside Video Export */}
              {videoSeo && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-3.5">
                  <span className="text-xs font-semibold text-[#16834A]">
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
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#16834A]/35 bg-[#FFFFFF] shadow-xs px-3 text-xs font-semibold text-[#16834A] hover:border-[#16834A] whitespace-nowrap cursor-pointer"
                          >
                            {quickCopyKey === 'exp_title' ? (
                              <Check className="h-3.5 w-3.5 text-[#16834A]" />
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
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#16834A]/40 bg-[#FFFFFF] shadow-xs px-3 text-xs font-semibold text-[#111111] hover:border-[#16834A] whitespace-nowrap cursor-pointer"
                          >
                            {quickCopyKey === 'exp_desc' ? (
                              <Check className="h-3.5 w-3.5 text-[#16834A]" />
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
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#16834A]/40 bg-[#FFFFFF] shadow-xs px-3 text-xs font-semibold text-[#111111] hover:border-[#16834A] whitespace-nowrap cursor-pointer"
                          >
                            {quickCopyKey === 'exp_hash' ? (
                              <Check className="h-3.5 w-3.5 text-[#16834A]" />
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
              <h4 className="font-display text-sm sm:text-base font-bold text-[#111111]">
                {isActiveQuotes
                  ? uiLang === 'hi'
                    ? `सभी ${story.scenes.length} इस्लामी कोट्स (प्रत्येक ${activeSceneDurationSec} सेकंड · विज़ुअल बदलें)`
                    : `All ${story.scenes.length} Islamic Quotes (${activeSceneDurationSec}s each · Tap to Jump or Swap Visual)`
                  : uiLang === 'hi'
                    ? `सभी ${story.scenes.length} एनिमेटेड सीन (प्रत्येक ${activeSceneDurationSec} सेकंड · विज़ुअल बदलें)`
                    : `All ${story.scenes.length} Animated Scenes (${activeSceneDurationSec}s each · Tap to Jump or Swap Visual)`}
              </h4>
              <span className="font-mono-num text-xs text-[#666666]">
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
                        ? 'border-[#16834A] bg-[#ECFDF3]'
                        : 'border-[#E5E7EB] bg-[#F5F5F5]'
                    }`}
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => handleJumpToScene(idx)}
                        className="group relative mb-2.5 block w-full overflow-hidden rounded-lg border border-[#E5E7EB] aspect-[16/10] cursor-pointer"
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
                        <div className="absolute top-2 inset-x-2 flex items-center justify-between text-[11px] font-mono-num font-bold text-[#16834A]">
                          <span>
                            {isActiveQuotes ? 'Q' : 'S'}
                            {String(scene.sceneNumber).padStart(2, '0')}
                          </span>
                          <span>{formatSlideRange(idx, activeSceneDurationSec)}</span>
                        </div>
                        <div className="absolute bottom-2 inset-x-2 text-start text-[11px] font-semibold text-[#111111] truncate">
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
                          className={`text-xs font-bold text-[#16834A] ${
                            isStoryRtl ? 'font-urdu-output text-sm' : ''
                          }`}
                        >
                          {scene.title}
                        </h5>
                        <p
                          dir={isStoryRtl ? 'rtl' : 'ltr'}
                          className={`mt-1 text-xs leading-relaxed ${
                            story.bilingualHindiUrdu && scene.urduCaptionText
                              ? 'font-medium text-[#111111]'
                              : 'text-[#111111]'
                          } ${isStoryRtl ? 'font-urdu-output text-sm' : ''}`}
                        >
                          {scene.captionText}
                        </p>
                        {story.bilingualHindiUrdu && scene.urduCaptionText && (
                          <p
                            dir="rtl"
                            className="mt-2 border-t border-[#E5E7EB] pt-2 font-urdu-output text-sm leading-[2] text-[#111111]"
                          >
                            {scene.urduCaptionText}
                          </p>
                        )}
                        {scene.attribution && (
                          <p
                            dir={isStoryRtl ? 'rtl' : 'ltr'}
                            className={`mt-1.5 text-[11px] font-medium text-[#16834A] ${
                              isStoryRtl ? 'font-urdu-output' : ''
                            }`}
                          >
                            — {scene.attribution}
                          </p>
                        )}
                        {story.bilingualHindiUrdu && scene.urduAttribution && (
                          <p
                            dir="rtl"
                            className="mt-0.5 font-urdu-output text-[11px] text-[#666666]"
                          >
                            {scene.urduAttribution}
                          </p>
                        )}
                      </button>
                    </div>

                    <div className="mt-3 border-t border-[#E5E7EB] pt-2.5">
                      <button
                        type="button"
                        onClick={() => setEditingSceneIdx(isEditing ? null : idx)}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#16834A] hover:text-[#16834A] cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>
                          {isEditing
                            ? uiLang === 'hi'
                              ? 'विज़ुअल सूची बंद करें'
                              : 'Close Visuals'
                            : uiLang === 'hi'
                              ? 'बैकग्राउंड बदलें (34 सिनेमा HD)'
                              : 'Change Background (34 Cinema HD)'}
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
                                  ? 'border-[#16834A] bg-[#ECFDF3] text-[#16834A]'
                                  : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666] hover:text-[#111111]'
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
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 space-y-2 text-xs">
            <div className="flex items-start gap-2 text-[#111111]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#16834A]" />
              <span>{story.sourceNote}</span>
            </div>
            {story.unverifiedNote && (
              <div className="flex items-start gap-2 text-amber-900/90">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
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
              <div className="font-mono-num text-xs text-[#16834A]">
                {isActiveQuotes
                  ? `Quote ${currentSceneIndex + 1} / ${story.scenes.length}`
                  : `Scene ${currentSceneIndex + 1} / ${story.scenes.length}`}{' '}
                · {formatTimer(currentTime, totalDurationSec)} /{' '}
                {formatTimer(totalDurationSec, totalDurationSec)}
              </div>
              <div className="truncate text-sm font-bold text-[#111111]">{story.title}</div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setAspectRatio((prev) => (prev === '9:16' ? '16:9' : '9:16'))
                }
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#16834A]/40 bg-[#FFFFFF] shadow-xs px-3 text-xs font-semibold text-[#111111] hover:border-[#16834A] cursor-pointer"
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
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#16834A]/35 bg-[#FFFFFF] shadow-xs text-[#16834A] hover:bg-[#ECFDF3] cursor-pointer"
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
              className={`relative overflow-hidden rounded-2xl border border-[#16834A]/35 bg-black shadow-2xl max-h-full ${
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
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#111111] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#16834A] px-6 text-sm font-bold text-white hover:bg-[#147040] cursor-pointer"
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
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#111111] disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-4 text-xs font-semibold text-[#111111] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{uiLang === 'hi' ? 'शुरू से' : 'Restart'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMusicEnabled((prev) => !prev)}
              className={`inline-flex h-11 items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold cursor-pointer ${
                musicEnabled
                  ? 'border-[#16834A]/35 bg-[#ECFDF3] text-[#16834A]'
                  : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666]'
              }`}
            >
              {musicEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              <span>{musicEnabled ? `${Math.round(musicVolume * 100)}%` : 'Muted'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#16834A]/35 bg-[#ECFDF3] px-4 text-xs font-semibold text-[#16834A] cursor-pointer"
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
