import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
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
  ANIMATED_SCENE_LENGTH_OPTIONS,
  ANIMATED_VISUAL_CATALOG,
  ANIMATED_VISUAL_LIST,
} from '../data/animatedShortsCatalog';
import {
  AnimatedAspectRatio,
  AnimatedMusicMood,
  AnimatedSceneCount,
  AnimatedShortStory,
  AnimatedVisualKey,
  OutputLanguage,
  SavedProject,
  ShortsVoiceResponse,
  UILanguage,
} from '../types';
import { postApiJson } from '../utils/apiClient';
import {
  DecodedVoiceMap,
  decodeVoiceClips,
  LiveShortsAudioController,
} from '../utils/shortsAudioEngine';
import {
  getStoryDurationSec,
  LoadedVisualMap,
  preloadStoryVisuals,
  renderAnimatedShortFrame,
  SCENE_DURATION_SEC,
} from '../utils/shortsCanvasRenderer';
import {
  exportAnimatedShortMp4,
  ExportProgressInfo,
  ExportVideoResult,
  triggerVideoDownload,
} from '../utils/shortsMp4Exporter';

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
  { id: 'sanctuary_ambient', label: { en: 'Sanctuary Ambient', hi: 'शांत मस्जिद एम्बियंट' } },
  { id: 'desert_oud', label: { en: 'Hijaz Desert Melody', hi: 'हिजाज़ मरुस्थल धुन' } },
  { id: 'epic_percussion', label: { en: 'Historical Daf Rhythm', hi: 'ऐतिहासिक दफ़ रिदम' } },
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

function formatSceneRange(idx: number): string {
  const start = idx * SCENE_DURATION_SEC;
  const end = (idx + 1) * SCENE_DURATION_SEC;
  const fmt = (s: number) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return `${fmt(start)}–${fmt(end)}`;
}

export const AnimatedShortsMaker: React.FC<AnimatedShortsMakerProps> = ({
  uiLang,
  initialTopic,
  onSaveProject,
}) => {
  // Creation controls
  const [topic, setTopic] = useState<string>(
    initialTopic?.trim() || ANIMATED_HISTORY_PRESETS[0].topic
  );
  const [language, setLanguage] = useState<OutputLanguage>('hi');
  const [musicMood, setMusicMood] = useState<AnimatedMusicMood>('epic_percussion');
  const [sceneCount, setSceneCount] = useState<AnimatedSceneCount>(20);
  const [aspectRatio, setAspectRatio] = useState<AnimatedAspectRatio>('9:16');

  // Story + Visuals + Batched Voice state
  const [story, setStory] = useState<AnimatedShortStory | null>(null);
  const [generatingStage, setGeneratingStage] = useState<
    'idle' | 'story' | 'scenes' | 'voice'
  >('idle');
  const [error, setError] = useState<string | null>(null);
  const [imageMap, setImageMap] = useState<LoadedVisualMap>({});
  const [voiceMode, setVoiceMode] = useState<'ai_tts' | 'demo'>('demo');
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [voiceBuffers, setVoiceBuffers] = useState<DecodedVoiceMap>({});
  const [voiceBatchProgress, setVoiceBatchProgress] = useState<{
    ready: number;
    total: number;
    loading: boolean;
  }>({ ready: 0, total: 0, loading: false });

  // Interactive Video Player state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [autoPlay, setAutoPlay] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);
  const [editingSceneIdx, setEditingSceneIdx] = useState<number | null>(null);

  // Dual Format MP4 Export state (1080x1920 & 1920x1080)
  const [exportingAspect, setExportingAspect] = useState<AnimatedAspectRatio | null>(null);
  const [exportProgress, setExportProgress] = useState<ExportProgressInfo | null>(null);
  const [exportedResult, setExportedResult] = useState<ExportVideoResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  // Refs for smooth 60fps animation & clean cancellation
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerSectionRef = useRef<HTMLDivElement | null>(null);
  const audioControllerRef = useRef<LiveShortsAudioController | null>(null);
  const rafRef = useRef<number | null>(null);
  const playTimeRef = useRef<number>(0);
  const lastFrameTsRef = useRef<number>(0);
  const voiceBuffersRef = useRef<DecodedVoiceMap>({});
  const generationRunIdRef = useRef<number>(0);
  const exportAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    voiceBuffersRef.current = voiceBuffers;
  }, [voiceBuffers]);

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

  const totalScenes = story?.scenes.length || sceneCount;
  const totalDurationSec = getStoryDurationSec(story);
  const currentSceneIndex = Math.min(
    Math.max(0, totalScenes - 1),
    Math.floor(currentTime / SCENE_DURATION_SEC)
  );
  const previewDims = getPreviewDimensions(aspectRatio);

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
    }
  }, [story, imageMap, aspectRatio, isFullscreen, paintFrameAt]);

  const stopPlayback = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    audioControllerRef.current?.stop();
    setIsPlaying(false);
  }, []);

  const startPlaybackFrom = useCallback(
    (
      startSec: number,
      storyOverride?: AnimatedShortStory,
      buffersOverride?: DecodedVoiceMap,
      visualsOverride?: LoadedVisualMap
    ) => {
      const activeStory = storyOverride || story;
      if (!activeStory || activeStory.scenes.length === 0) return;

      const activeImages = visualsOverride || imageMap;
      const durationSec = getStoryDurationSec(activeStory);
      const safeStart = startSec >= durationSec - 0.05 ? 0 : Math.max(0, startSec);
      playTimeRef.current = safeStart;
      setCurrentTime(safeStart);

      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      setIsPlaying(true);

      const startSceneIdx = Math.min(
        activeStory.scenes.length - 1,
        Math.floor(safeStart / SCENE_DURATION_SEC)
      );
      const stopLimitSec = autoPlay
        ? durationSec
        : Math.min(durationSec, (startSceneIdx + 1) * SCENE_DURATION_SEC);

      const activeBuffers = buffersOverride || voiceBuffersRef.current;

      audioControllerRef.current?.startFrom({
        story: activeStory,
        voiceBuffers: activeBuffers,
        startTimeSec: safeStart,
        musicEnabled,
        sfxEnabled,
        voiceEnabled,
      });

      lastFrameTsRef.current = performance.now();

      const tick = (now: number) => {
        const dt = Math.min(0.1, (now - lastFrameTsRef.current) / 1000);
        lastFrameTsRef.current = now;
        const nextTime = playTimeRef.current + dt;

        if (nextTime >= stopLimitSec) {
          const finalT = stopLimitSec >= durationSec ? durationSec : stopLimitSec;
          playTimeRef.current = finalT;
          setCurrentTime(finalT);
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
          setIsPlaying(false);
          rafRef.current = null;
          return;
        }

        playTimeRef.current = nextTime;
        setCurrentTime(nextTime);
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
        audioControllerRef.current?.syncVoiceOnTick(
          activeStory,
          nextTime,
          voiceEnabled,
          voiceBuffersRef.current
        );

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [story, autoPlay, musicEnabled, sfxEnabled, voiceEnabled, imageMap]
  );

  const restartAudioIfPlaying = useCallback(
    (overrides?: {
      voiceEnabled?: boolean;
      musicEnabled?: boolean;
      sfxEnabled?: boolean;
    }) => {
      if (!isPlaying || !story) return;
      audioControllerRef.current?.startFrom({
        story,
        voiceBuffers: voiceBuffersRef.current,
        startTimeSec: playTimeRef.current,
        musicEnabled: overrides?.musicEnabled ?? musicEnabled,
        sfxEnabled: overrides?.sfxEnabled ?? sfxEnabled,
        voiceEnabled: overrides?.voiceEnabled ?? voiceEnabled,
      });
    },
    [isPlaying, story, musicEnabled, sfxEnabled, voiceEnabled]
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
    const targetSec = clampedIdx * SCENE_DURATION_SEC;
    if (isPlaying) {
      startPlaybackFrom(targetSec);
    } else {
      playTimeRef.current = targetSec;
      setCurrentTime(targetSec);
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
      paintFrameAt(clamped);
    }
  };

  // Stream AI voice batches in chunks of 4 scenes so 20-30 scene stories start playing immediately!
  const streamRemainingVoiceBatches = async (
    runId: number,
    generatedStory: AnimatedShortStory,
    lang: OutputLanguage,
    initialMap: DecodedVoiceMap
  ) => {
    const total = generatedStory.scenes.length;
    let combined: DecodedVoiceMap = { ...initialMap };
    let readyCount = Object.keys(combined).length;

    if (total <= 4) {
      setVoiceBatchProgress({ ready: readyCount, total, loading: false });
      return;
    }

    setVoiceBatchProgress({ ready: readyCount, total, loading: true });

    for (let start = 4; start < total; start += 4) {
      if (generationRunIdRef.current !== runId) return;
      const chunk = generatedStory.scenes.slice(start, start + 4);
      const batchRes = await postApiJson<ShortsVoiceResponse>(
        '/api/shorts-voice',
        {
          language: lang,
          scenes: chunk.map((s) => ({
            sceneNumber: s.sceneNumber,
            narration: s.narration,
          })),
        },
        uiLang
      );

      if (generationRunIdRef.current !== runId) return;

      if (
        batchRes.ok &&
        batchRes.data.voiceMode === 'ai_tts' &&
        batchRes.data.clips.length > 0
      ) {
        const decodedBatch = await decodeVoiceClips(batchRes.data.clips);
        if (generationRunIdRef.current !== runId) return;
        combined = { ...combined, ...decodedBatch };
        readyCount = Object.keys(combined).length;
        setVoiceBuffers(combined);
        setVoiceBatchProgress({ ready: readyCount, total, loading: start + 4 < total });
      } else {
        // Stop background TTS batches cleanly if server is in Demo Voice Mode or quota-paused
        setVoiceBatchProgress({ ready: readyCount, total, loading: false });
        return;
      }
    }

    setVoiceBatchProgress({ ready: readyCount, total, loading: false });
  };

  // Main Action: CREATE ANIMATED STORY (Generates 4-30 five-second scenes + visuals + synced voice)
  const handleCreateAnimatedStory = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanTopic = topic.trim();
    if (cleanTopic.length < 2) {
      setError(
        uiLang === 'hi'
          ? 'कृपया इस्लामी इतिहास का विषय लिखें या ऊपर दिए गए विकल्पों में से चुनें।'
          : 'Please enter or select an Islamic History topic (at least 2 characters).'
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
    setVoiceNotice(null);
    setVoiceBuffers({});
    setVoiceBatchProgress({ ready: 0, total: sceneCount, loading: false });
    setGeneratingStage('story');

    try {
      const storyRes = await postApiJson<AnimatedShortStory>(
        '/api/shorts-story',
        {
          topic: cleanTopic,
          language,
          mood: musicMood,
          sceneCount,
        },
        uiLang
      );

      if (generationRunIdRef.current !== runId) return;

      if (!storyRes.ok) {
        setError(storyRes.error);
        setGeneratingStage('idle');
        return;
      }

      const generatedStory = storyRes.data;
      setStory(generatedStory);
      setGeneratingStage('scenes');

      // Preload all unique historical visuals used across all scenes
      const visualKeys = generatedStory.scenes.map((s) => s.visualKey);
      const loadedVisuals = await preloadStoryVisuals(visualKeys);
      if (generationRunIdRef.current !== runId) return;
      setImageMap((prev) => ({ ...prev, ...loadedVisuals }));

      // Synthesize opening batch (Scenes 1–4) immediately so playback starts fast
      setGeneratingStage('voice');
      const firstBatchScenes = generatedStory.scenes.slice(0, 4);
      const voiceRes = await postApiJson<ShortsVoiceResponse>(
        '/api/shorts-voice',
        {
          language,
          scenes: firstBatchScenes.map((s) => ({
            sceneNumber: s.sceneNumber,
            narration: s.narration,
          })),
        },
        uiLang
      );

      if (generationRunIdRef.current !== runId) return;

      let initialVoiceMap: DecodedVoiceMap = {};
      if (
        voiceRes.ok &&
        voiceRes.data.voiceMode === 'ai_tts' &&
        voiceRes.data.clips.length > 0
      ) {
        initialVoiceMap = await decodeVoiceClips(voiceRes.data.clips);
        if (generationRunIdRef.current !== runId) return;
        setVoiceBuffers(initialVoiceMap);
        voiceBuffersRef.current = initialVoiceMap;
        setVoiceMode('ai_tts');
        setVoiceNotice(null);

        // Stream remaining batches (Scenes 5..30) in background while viewer watches Scenes 1..4!
        if (generatedStory.scenes.length > 4) {
          void streamRemainingVoiceBatches(runId, generatedStory, language, initialVoiceMap);
        } else {
          setVoiceBatchProgress({
            ready: Object.keys(initialVoiceMap).length,
            total: generatedStory.scenes.length,
            loading: false,
          });
        }
      } else {
        setVoiceBuffers({});
        voiceBuffersRef.current = {};
        setVoiceMode('demo');
        setVoiceBatchProgress({ ready: 0, total: generatedStory.scenes.length, loading: false });
        setVoiceNotice(
          voiceRes.ok && voiceRes.data.demoNotice
            ? voiceRes.data.demoNotice
            : uiLang === 'hi'
              ? 'डेमो वॉइस मोड सक्रिय: डिवाइस वॉइस और बैकग्राउंड संगीत के साथ प्लेबैक तैयार है।'
              : 'Demo Voice Mode active: Playing with device narration + synthesized ambient soundtrack.'
        );
      }

      const mergedImages = { ...imageMap, ...loadedVisuals };
      setGeneratingStage('idle');
      playTimeRef.current = 0;
      setCurrentTime(0);

      setTimeout(() => {
        playerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        startPlaybackFrom(0, generatedStory, initialVoiceMap, mergedImages);
      }, 140);
    } catch (err) {
      if (generationRunIdRef.current !== runId) return;
      setError(
        err instanceof Error
          ? err.message
          : 'Could not generate animated story. Please try again.'
      );
      setGeneratingStage('idle');
    }
  };

  const handleSwapSceneVisual = async (sceneIdx: number, visualKey: AnimatedVisualKey) => {
    if (!story) return;
    if (!imageMap[visualKey]) {
      const loaded = await preloadStoryVisuals([visualKey]);
      setImageMap((prev) => ({ ...prev, ...loaded }));
    }
    const updatedScenes = story.scenes.map((sc, idx) =>
      idx === sceneIdx ? { ...sc, visualKey } : sc
    );
    setStory({ ...story, scenes: updatedScenes });
    setExportedResult(null);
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
      const keys = story.scenes.map((s) => s.visualKey);
      const ensuredMap = { ...imageMap, ...(await preloadStoryVisuals(keys)) };
      setImageMap(ensuredMap);

      const exported = await exportAnimatedShortMp4({
        story,
        imageMap: ensuredMap,
        voiceBuffers: voiceBuffersRef.current,
        aspectRatio: targetAspect,
        musicEnabled,
        sfxEnabled,
        voiceEnabled,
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

  const handleSaveStoryProject = () => {
    if (!story) return;
    const summaryLines = story.scenes
      .map(
        (s, idx) =>
          `Scene ${s.sceneNumber} (${formatSceneRange(idx)}): ${s.title}\n${s.narration}`
      )
      .join('\n\n');

    const durSec = getStoryDurationSec(story);
    onSaveProject({
      type: 'islamic',
      title: `Animated Story (${story.scenes.length} Scenes · ${durSec}s): ${story.title}`,
      format: aspectRatio === '16:9' ? 'long' : 'shorts',
      outputLang: story.language,
      summary: `${story.scenes.length} Animated Scenes × 5s = ${formatTimer(durSec, durSec)} · 9:16 & 16:9 MP4 Ready`,
      fullText: `${story.title}\n\n${summaryLines}\n\nSource Note: ${story.sourceNote}`,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
  };

  const isGenerating = generatingStage !== 'idle';
  const isStoryRtl = story?.language === 'ur';
  const isExporting = exportingAspect !== null;

  const activeScene = useMemo(() => {
    if (!story) return null;
    return story.scenes[currentSceneIndex] || story.scenes[0] || null;
  }, [story, currentSceneIndex]);

  return (
    <div className="space-y-6">
      {/* Story Creation Form: Topic, Scene Count (4-30), Language, Aspect Ratio & CTA */}
      <form
        onSubmit={handleCreateAnimatedStory}
        className="rounded-2xl border border-[#D4AF37]/30 bg-[#04140E] p-4 sm:p-6 space-y-5"
      >
        {/* Topic Input + Curated Islamic History Presets */}
        <div>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <label
              htmlFor="animated-story-topic"
              className="text-xs font-bold text-[#F3D88B]"
            >
              {uiLang === 'hi'
                ? '1. इस्लामी इतिहास की कहानी का विषय चुनें या लिखें'
                : '1. Choose or Enter an Islamic History Story Topic'}
            </label>
            <span className="font-mono-num text-xs text-[#9CC0B0]">
              {sceneCount} {uiLang === 'hi' ? 'सीन × 5s' : 'Scenes × 5s'} ·{' '}
              {formatTimer(sceneCount * 5, sceneCount * 5)}
            </span>
          </div>

          <div className="mb-3 flex flex-wrap gap-1.5">
            {ANIMATED_HISTORY_PRESETS.map((preset) => {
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
              uiLang === 'hi'
                ? 'जैसे: ग़ज़वा-ए-बद्र, हिजरत-ए-मदीना, बैतुल हिकमा, हज़रत उमर (रज़ि.) का इंसाफ़...'
                : 'e.g., Battle of Badr, Hijrah to Madinah, House of Wisdom, Justice of Umar (RA)...'
            }
            className="w-full min-h-[48px] rounded-xl border border-[#10B981]/30 bg-[#071B14] px-4 text-sm text-[#F8FAF9] placeholder-[#6E9484] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        {/* Story Length Selector (4, 12, 20, 24, 30 Animated Scenes — 5s each!) */}
        <div>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-xs font-bold text-[#F3D88B]">
              {uiLang === 'hi'
                ? '2. कहानी की लंबाई और एनिमेटेड सीन संख्या (प्रत्येक 5 सेकंड)'
                : '2. Story Length & Scene Count (5 Seconds Per Scene)'}
            </span>
            <span className="text-[11px] text-[#9CC0B0]">
              {uiLang === 'hi'
                ? '20–30 सीन की पूर्ण डॉक्यूमेंट्री कहानी उपलब्ध'
                : 'Supports full 20–30 scene documentary stories'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {ANIMATED_SCENE_LENGTH_OPTIONS.map((opt) => {
              const isSelected = sceneCount === opt.count;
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
                  <span className="font-mono-num text-xs font-bold">
                    {opt.durationLabel[uiLang]}
                  </span>
                  <span className="mt-0.5 text-[10px] opacity-80">
                    {opt.subtitle[uiLang]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Language, Video Format (9:16 vs 16:9) & Soundtrack Mood */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="mb-2 block text-xs font-bold text-[#F3D88B]">
              {uiLang === 'hi'
                ? '3. भाषा (कहानी, वॉइस व कैप्शन)'
                : '3. Language (Story, Voice & Captions)'}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {OUTPUT_LANGS.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setLanguage(lang.id)}
                  className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    language === lang.id
                      ? 'border-[#D4AF37] bg-[#0B2A1F] text-[#F3D88B]'
                      : 'border-[#10B981]/20 bg-[#071B14] text-[#A7C4B8] hover:border-[#D4AF37]/50 hover:text-white'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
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
              {uiLang === 'hi' ? '5. बैकग्राउंड ऑडियो मूड' : '5. Background Audio Mood'}
            </span>
            <div className="grid grid-cols-1 gap-2">
              {MUSIC_MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMusicMood(m.id)}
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
                  {generatingStage === 'story'
                    ? uiLang === 'hi'
                      ? `${sceneCount} एनिमेटेड सीन की कहानी बन रही है...`
                      : `Creating ${sceneCount}-Scene Animated Story...`
                    : generatingStage === 'scenes'
                      ? uiLang === 'hi'
                        ? 'ऐतिहासिक दृश्य तैयार हो रहे हैं...'
                        : 'Preparing Historical Visuals...'
                      : uiLang === 'hi'
                        ? 'AI वॉइस नैरेशन जुड़ रही है...'
                        : 'Synthesizing Voice Narration...'}
                </span>
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4 text-[#F3D88B]" />
                <span>
                  {uiLang === 'hi'
                    ? `एनिमेटेड स्टोरी वीडियो बनाएँ (${sceneCount} सीन)`
                    : `Create Animated Story (${sceneCount} Scenes)`}
                </span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2 text-xs text-[#9CC0B0]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#D4AF37]" />
            <span>
              {uiLang === 'hi'
                ? 'सम्मानजनक ऐतिहासिक चित्रण · नबियों के चेहरे नहीं'
                : 'Respectful non-figurative Islamic visuals · Zero Prophet faces'}
            </span>
          </div>
        </div>
      </form>

      {/* Error State */}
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
              {uiLang === 'hi'
                ? `आपकी ${sceneCount}-सीन (${formatTimer(sceneCount * 5, sceneCount * 5)}) एनिमेटेड इस्लामी कहानी तैयार हो रही है...`
                : `Building your ready-to-play ${sceneCount}-scene (${formatTimer(sceneCount * 5, sceneCount * 5)}) Animated Story...`}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
            <div
              className={`rounded-xl border p-3 ${
                generatingStage === 'story'
                  ? 'border-[#D4AF37] bg-[#0B2A1F] text-[#F3D88B]'
                  : 'border-[#10B981]/40 bg-[#059669]/15 text-[#D1FAE5]'
              }`}
            >
              1. {uiLang === 'hi' ? `${sceneCount} सीन की कहानी` : `${sceneCount}-Scene Narrative`}
            </div>
            <div
              className={`rounded-xl border p-3 ${
                generatingStage === 'scenes'
                  ? 'border-[#D4AF37] bg-[#0B2A1F] text-[#F3D88B]'
                  : generatingStage === 'voice'
                    ? 'border-[#10B981]/40 bg-[#059669]/15 text-[#D1FAE5]'
                    : 'border-[#10B981]/15 bg-[#071B14] text-[#6E9484]'
              }`}
            >
              2. {uiLang === 'hi' ? '5s एनिमेटेड दृश्य व ट्रांज़िशन' : '5s Animated Visuals & Transitions'}
            </div>
            <div
              className={`rounded-xl border p-3 ${
                generatingStage === 'voice'
                  ? 'border-[#D4AF37] bg-[#0B2A1F] text-[#F3D88B]'
                  : 'border-[#10B981]/15 bg-[#071B14] text-[#6E9484]'
              }`}
            >
              3. {uiLang === 'hi' ? 'AI वॉइस नैरेशन व कैप्शन' : 'AI Voice Narration & Captions'}
            </div>
          </div>
        </div>
      )}

      {/* LIVE ANIMATED STORY VIDEO PLAYER + EXPORT + SCENE CHAPTERS */}
      {story && !isGenerating && (
        <div ref={playerSectionRef} className="space-y-6">
          {/* Transparent Demo Mode / Voice Mode Notice (Only when active) */}
          {(story.demoMode || voiceMode === 'demo') && (
            <div className="flex flex-col gap-2 rounded-xl border border-[#D4AF37]/35 bg-[#04140E] p-4 text-xs leading-relaxed text-[#F3D88B]">
              {story.demoMode && story.demoNotice && (
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                  <span>{story.demoNotice}</span>
                </div>
              )}
              {voiceMode === 'demo' && voiceNotice && (
                <div className="flex items-start gap-2 text-[#D1FAE5]">
                  <Mic className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" />
                  <span>{voiceNotice}</span>
                </div>
              )}
            </div>
          )}

          {/* Main Theater + Controls Section */}
          <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#030F0B] p-4 sm:p-6 space-y-5">
            {/* Top Theater Header: Story Title, Aspect Switcher & Voice Status */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#10B981]/20 pb-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CC0B0] font-mono-num">
                  <span className="text-[#F3D88B] font-semibold">
                    {story.scenes.length} {uiLang === 'hi' ? 'सीन' : 'Scenes'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {formatTimer(totalDurationSec, totalDurationSec)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {voiceMode === 'ai_tts'
                      ? voiceBatchProgress.loading
                        ? uiLang === 'hi'
                          ? `AI वॉइस तैयार: ${voiceBatchProgress.ready}/${voiceBatchProgress.total}`
                          : `AI Voice loading: ${voiceBatchProgress.ready}/${voiceBatchProgress.total}`
                        : uiLang === 'hi'
                          ? `AI वॉइस सिंक (${voiceBatchProgress.ready}/${story.scenes.length})`
                          : `AI Voice synced (${voiceBatchProgress.ready}/${story.scenes.length})`
                      : uiLang === 'hi'
                        ? 'डेमो वॉइस मोड'
                        : 'Demo Voice Mode'}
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

              {/* Live Aspect Ratio Switcher (Preview in 9:16 Shorts OR 16:9 Long Video!) */}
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
                  onClick={handleSaveStoryProject}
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
                        ? 'प्रोजेक्ट सेव'
                        : 'Save'}
                  </span>
                </button>
              </div>
            </div>

            {/* Live Canvas Video Player Viewport (Adapts cleanly to 9:16 OR 16:9!) */}
            <div className="flex flex-col items-center">
              <div
                className={`relative overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-black shadow-2xl w-full ${
                  aspectRatio === '16:9'
                    ? 'max-w-[880px] aspect-[16/9]'
                    : 'max-w-[360px] aspect-[9/16]'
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
                    aria-label="Play animated story"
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

              {/* Player Timeline & Transport Bar */}
              <div className="mt-4 w-full max-w-[880px] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num text-[#A7C4B8]">
                  <span>
                    {uiLang === 'hi'
                      ? `सीन ${currentSceneIndex + 1} / ${story.scenes.length}`
                      : `Scene ${currentSceneIndex + 1} / ${story.scenes.length}`}
                    {activeScene ? ` · ${activeScene.title}` : ''}
                  </span>
                  <span className="text-[#F3D88B]">
                    {formatTimer(currentTime, totalDurationSec)} /{' '}
                    {formatTimer(totalDurationSec, totalDurationSec)}
                  </span>
                </div>

                {/* Interactive Timeline Scrubber */}
                <input
                  type="range"
                  min={0}
                  max={totalDurationSec}
                  step={0.1}
                  value={currentTime}
                  onChange={(e) => handleScrub(parseFloat(e.target.value))}
                  aria-label="Story video timeline"
                  className="w-full accent-[#D4AF37] cursor-pointer"
                />

                {/* Transport Controls: Prev, Play/Pause, Next, Restart, Fullscreen, Audio toggles */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-1 min-w-[240px] items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleJumpToScene(Math.max(0, currentSceneIndex - 1))}
                      disabled={currentSceneIndex === 0}
                      aria-label="Previous scene"
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#10B981]/25 bg-[#071B14] text-[#D1FAE5] hover:border-[#D4AF37] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>

                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      className="inline-flex h-11 flex-1 sm:flex-initial sm:min-w-[160px] items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 text-sm font-bold text-white hover:bg-[#10B981] whitespace-nowrap cursor-pointer"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="h-4 w-4" />
                          <span>{uiLang === 'hi' ? 'रोकें (Pause)' : 'Pause'}</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 fill-current" />
                          <span>{uiLang === 'hi' ? 'चलाएँ (Play)' : 'Play Story'}</span>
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
                      aria-label="Next scene"
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#10B981]/25 bg-[#071B14] text-[#D1FAE5] hover:border-[#D4AF37] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>

                    <button
                      type="button"
                      onClick={handleRestart}
                      aria-label="Restart story"
                      className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#10B981]/25 bg-[#071B14] px-3.5 text-xs font-semibold text-[#F3D88B] hover:border-[#D4AF37] whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span className="hidden sm:inline">
                        {uiLang === 'hi' ? 'शुरू से' : 'Restart'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsFullscreen(true)}
                      aria-label="Full screen"
                      className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#071B14] px-3.5 text-xs font-semibold text-[#F3D88B] hover:bg-[#0B2A1F] whitespace-nowrap cursor-pointer"
                    >
                      <Maximize2 className="h-4 w-4" />
                      <span className="hidden sm:inline">
                        {uiLang === 'hi' ? 'फुल स्क्रीन' : 'Full Screen'}
                      </span>
                    </button>
                  </div>

                  {/* Audio & Auto-Advance Controls */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setAutoPlay((prev) => !prev)}
                      className={`min-h-[40px] rounded-xl border px-3 font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        autoPlay
                          ? 'border-[#10B981] bg-[#059669]/25 text-[#D1FAE5]'
                          : 'border-[#10B981]/20 bg-[#071B14] text-[#6E9484]'
                      }`}
                    >
                      {autoPlay
                        ? uiLang === 'hi'
                          ? 'ऑटो-नेक्स्ट: ON'
                          : 'Auto Next: ON'
                        : uiLang === 'hi'
                          ? 'ऑटो-नेक्स्ट: OFF'
                          : 'Auto Next: OFF'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const next = !voiceEnabled;
                        setVoiceEnabled(next);
                        restartAudioIfPlaying({ voiceEnabled: next });
                      }}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 font-semibold whitespace-nowrap cursor-pointer ${
                        voiceEnabled
                          ? 'border-[#D4AF37]/50 bg-[#0B2A1F] text-[#F3D88B]'
                          : 'border-[#10B981]/20 bg-[#071B14] text-[#6E9484]'
                      }`}
                    >
                      {voiceEnabled ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                      <span>{uiLang === 'hi' ? 'वॉइस' : 'Voice'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const next = !musicEnabled;
                        setMusicEnabled(next);
                        restartAudioIfPlaying({ musicEnabled: next });
                      }}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 font-semibold whitespace-nowrap cursor-pointer ${
                        musicEnabled
                          ? 'border-[#D4AF37]/50 bg-[#0B2A1F] text-[#F3D88B]'
                          : 'border-[#10B981]/20 bg-[#071B14] text-[#6E9484]'
                      }`}
                    >
                      <Music className="h-3.5 w-3.5" />
                      <span>{uiLang === 'hi' ? 'म्यूज़िक' : 'Music'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const next = !sfxEnabled;
                        setSfxEnabled(next);
                        restartAudioIfPlaying({ sfxEnabled: next });
                      }}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 font-semibold whitespace-nowrap cursor-pointer ${
                        sfxEnabled
                          ? 'border-[#D4AF37]/50 bg-[#0B2A1F] text-[#F3D88B]'
                          : 'border-[#10B981]/20 bg-[#071B14] text-[#6E9484]'
                      }`}
                    >
                      {sfxEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                      <span>SFX</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Dual Format MP4 Export Panel: 1080×1920 (9:16 Shorts) AND 1920×1080 (16:9 Long Video) */}
          <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#04140E] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h4 className="font-display text-base font-bold text-[#F3D88B]">
                  {uiLang === 'hi'
                    ? 'MP4 वीडियो एक्सपोर्ट (YouTube Shorts & Long Video)'
                    : 'Export Complete MP4 Video (YouTube Shorts & Long Video)'}
                </h4>
                <p className="mt-1 text-xs text-[#9CC0B0]">
                  {uiLang === 'hi'
                    ? `सभी ${story.scenes.length} एनिमेटेड सीन (${formatTimer(totalDurationSec, totalDurationSec)}), कैप्शन, AI वॉइस, बैकग्राउंड ऑडियो और सिनेमैटिक ट्रांज़िशन के साथ।`
                    : `Combines all ${story.scenes.length} animated scenes (${formatTimer(totalDurationSec, totalDurationSec)}), synced captions, narration, background audio & cinematic transitions.`}
                </p>
              </div>
              {voiceBatchProgress.loading && (
                <div className="inline-flex items-center gap-2 text-xs text-[#34D399] font-mono-num">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>
                    {uiLang === 'hi'
                      ? `वॉइस तैयार हो रही है: ${voiceBatchProgress.ready}/${voiceBatchProgress.total}`
                      : `Preparing voice: ${voiceBatchProgress.ready}/${voiceBatchProgress.total}`}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleExportMp4('9:16')}
                disabled={isExporting}
                className="inline-flex min-h-[48px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2.5 text-sm font-extrabold text-[#04140E] transition-colors hover:bg-[#E8CC75] disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                {exportingAspect === '9:16' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{exportProgress ? `${exportProgress.percent}%` : 'Exporting...'}</span>
                  </>
                ) : (
                  <>
                    <Smartphone className="h-4 w-4" />
                    <span>
                      {uiLang === 'hi'
                        ? 'MP4 Shorts एक्सपोर्ट (1080×1920)'
                        : 'Export Shorts MP4 (1080×1920)'}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleExportMp4('16:9')}
                disabled={isExporting}
                className="inline-flex min-h-[48px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl border border-[#D4AF37] bg-[#0B2A1F] px-5 py-2.5 text-sm font-extrabold text-[#F3D88B] transition-colors hover:bg-[#059669] hover:text-white disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                {exportingAspect === '16:9' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{exportProgress ? `${exportProgress.percent}%` : 'Exporting...'}</span>
                  </>
                ) : (
                  <>
                    <Monitor className="h-4 w-4" />
                    <span>
                      {uiLang === 'hi'
                        ? 'MP4 Long Video एक्सपोर्ट (1920×1080)'
                        : 'Export Long MP4 (1920×1080)'}
                    </span>
                  </>
                )}
              </button>

              {isExporting && (
                <button
                  type="button"
                  onClick={handleCancelExport}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 text-xs font-semibold text-rose-200 hover:bg-rose-900/50 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                  <span>{uiLang === 'hi' ? 'रद्द करें' : 'Cancel'}</span>
                </button>
              )}

              {exportedResult && !isExporting && (
                <button
                  type="button"
                  onClick={() => triggerVideoDownload(exportedResult)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#10B981] bg-[#059669]/20 px-4 text-xs font-bold text-[#D1FAE5] hover:bg-[#059669]/35 cursor-pointer"
                >
                  <Download className="h-4 w-4 text-[#34D399]" />
                  <span>
                    {uiLang === 'hi' ? 'फिर से डाउनलोड करें' : 'Download Again'} ({exportedResult.width}×{exportedResult.height} ·{' '}
                    {(exportedResult.blob.size / (1024 * 1024)).toFixed(2)} MB ·{' '}
                    {exportedResult.extension.toUpperCase()})
                  </span>
                </button>
              )}
            </div>

            {isExporting && exportProgress && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#F3D88B]">
                  <span>{exportProgress.label}</span>
                  <span className="font-mono-num">{exportProgress.percent}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#071B14]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#10B981] to-[#D4AF37] transition-all duration-150"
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
          </div>

          {/* Clean Viewer-Friendly Scene Chapters (NO image prompts, NO coding text!) */}
          <div className="rounded-2xl border border-[#10B981]/25 bg-[#04140E] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="text-sm font-bold text-[#F3D88B]">
                {uiLang === 'hi'
                  ? `कहानी के सभी ${story.scenes.length} एनिमेटेड सीन (प्रत्येक 5 सेकंड)`
                  : `All ${story.scenes.length} Animated Story Scenes (5 Seconds Each)`}
              </h4>
              <span className="text-xs text-[#9CC0B0]">
                {uiLang === 'hi'
                  ? 'सीधे चलाने के लिए किसी भी सीन पर टैप करें'
                  : 'Tap any scene to jump directly in the player'}
              </span>
            </div>

            <div className="grid max-h-[540px] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
              {story.scenes.map((scene, idx) => {
                const isActive = idx === currentSceneIndex;
                const asset =
                  ANIMATED_VISUAL_CATALOG[scene.visualKey] ||
                  ANIMATED_VISUAL_CATALOG.mountain_dawn;
                const isSwapping = editingSceneIdx === idx;

                return (
                  <div
                    key={scene.sceneNumber}
                    className={`rounded-xl border p-3 transition-all ${
                      isActive
                        ? 'border-[#D4AF37] bg-[#0B2A1F]'
                        : 'border-[#10B981]/20 bg-[#071B14] hover:border-[#D4AF37]/50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => handleJumpToScene(idx)}
                        className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-[#D4AF37]/40 cursor-pointer"
                      >
                        <img
                          src={asset.src}
                          alt={asset.label.en}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-0 inset-x-0 bg-black/75 py-0.5 text-center font-mono-num text-[9px] font-bold text-[#F3D88B]">
                          {formatSceneRange(idx)}
                        </span>
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => handleJumpToScene(idx)}
                            className="text-left font-mono-num text-[11px] font-bold text-[#D4AF37] cursor-pointer"
                          >
                            {uiLang === 'hi' ? 'सीन' : 'Scene'}{' '}
                            {String(scene.sceneNumber).padStart(2, '0')} · 5s
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSceneIdx(isSwapping ? null : idx)}
                            className="inline-flex items-center gap-1 rounded border border-[#10B981]/30 px-2 py-0.5 text-[10px] font-semibold text-[#34D399] hover:border-[#D4AF37] cursor-pointer"
                          >
                            <RefreshCw className="h-2.5 w-2.5" />
                            <span>{uiLang === 'hi' ? 'दृश्य' : 'Scene'}</span>
                          </button>
                        </div>

                        <h5
                          dir={isStoryRtl ? 'rtl' : 'ltr'}
                          className={`mt-1 text-xs font-bold text-white ${
                            isStoryRtl ? 'font-urdu-output text-sm' : ''
                          }`}
                        >
                          {scene.title}
                        </h5>
                        <p
                          dir={isStoryRtl ? 'rtl' : 'ltr'}
                          className={`mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#D1FAE5] ${
                            isStoryRtl ? 'font-urdu-output text-xs leading-loose' : ''
                          }`}
                        >
                          {scene.narration}
                        </p>
                      </div>
                    </div>

                    {/* Visual Swapper across all 14 non-figurative historical scenes */}
                    {isSwapping && (
                      <div className="mt-3 border-t border-[#10B981]/20 pt-2.5">
                        <div className="mb-1.5 text-[11px] font-semibold text-[#F3D88B]">
                          {uiLang === 'hi'
                            ? 'इस सीन के लिए ऐतिहासिक दृश्य चुनें:'
                            : 'Choose historical visual for this scene:'}
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {ANIMATED_VISUAL_LIST.map((v) => (
                            <button
                              key={v.key}
                              type="button"
                              onClick={() => {
                                handleSwapSceneVisual(idx, v.key);
                                setEditingSceneIdx(null);
                              }}
                              className={`overflow-hidden rounded-md border text-center cursor-pointer ${
                                scene.visualKey === v.key
                                  ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]'
                                  : 'border-[#10B981]/25 hover:border-[#D4AF37]/60'
                              }`}
                              title={v.label[uiLang]}
                            >
                              <img
                                src={v.src}
                                alt={v.label.en}
                                referrerPolicy="no-referrer"
                                className="h-11 w-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Respectful Islamic Authenticity Note */}
          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#04140E] p-4 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-[#F3D88B]">
              <ShieldCheck className="h-4 w-4 text-[#10B981]" />
              <span>
                {uiLang === 'hi'
                  ? 'इस्लामी प्रामाणिकता और स्रोत नोट'
                  : 'Islamic Historical Authenticity Note'}
              </span>
            </div>
            <p className="leading-relaxed text-[#D1FAE5]">{story.sourceNote}</p>
            {story.unverifiedNote && (
              <p className="text-amber-200/90">{story.unverifiedNote}</p>
            )}
          </div>
        </div>
      )}

      {/* Initial Empty State Guidance */}
      {!story && !isGenerating && (
        <div className="rounded-2xl border border-dashed border-[#D4AF37]/30 bg-[#04140E] p-6 text-center space-y-2.5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#071B14] text-[#F3D88B]">
            <Sparkles className="h-5 w-5" />
          </div>
          <h3 className="font-display text-base font-bold text-[#F8FAF9]">
            {uiLang === 'hi'
              ? 'ISLAMIC HISTORY AI — एनिमेटेड स्टोरी वीडियो प्लेयर'
              : 'ISLAMIC HISTORY AI — Animated Story Video Mode'}
          </h3>
          <p className="mx-auto max-w-2xl text-xs leading-relaxed text-[#9CC0B0]">
            {uiLang === 'hi'
              ? 'विषय, सीन संख्या (4 से 30 सीन) और भाषा चुनें — ऐप अपने आप हर 5 सेकंड में बदलने वाले एनिमेटेड दृश्य, हिंदी/उर्दू/अंग्रेज़ी कैप्शन, AI वॉइस नैरेशन, बैकग्राउंड ऑडियो और 1080×1920 (Shorts) व 1920×1080 (Long) MP4 एक्सपोर्ट तैयार कर देगा।'
              : 'Select a topic, length (4 to 30 scenes), and language — the studio automatically builds an animated video with 5-second historical scenes, smooth transitions, Hindi/Urdu/English captions, AI voice narration, ambient audio, and both 1080×1920 (9:16) and 1920×1080 (16:9) MP4 export.'}
          </p>
        </div>
      )}

      {/* Full Screen Cinema Preview Modal (Supports both 9:16 Vertical and 16:9 Landscape!) */}
      {isFullscreen && story && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 p-3 sm:p-6">
          <div
            className={`flex w-full items-center justify-between pb-3 text-xs text-[#F3D88B] ${
              aspectRatio === '16:9' ? 'max-w-[960px]' : 'max-w-[440px]'
            }`}
          >
            <span className="font-mono-num font-bold">
              {uiLang === 'hi' ? 'सीन' : 'Scene'} {currentSceneIndex + 1}/{story.scenes.length} ·{' '}
              {formatTimer(currentTime, totalDurationSec)} /{' '}
              {formatTimer(totalDurationSec, totalDurationSec)}
            </span>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#071B14] px-3 font-semibold text-white hover:border-[#D4AF37] cursor-pointer"
            >
              <Minimize2 className="h-4 w-4" />
              <span>{uiLang === 'hi' ? 'बंद करें' : 'Exit Full Screen'}</span>
            </button>
          </div>

          <div
            className={`relative overflow-hidden rounded-2xl border border-[#D4AF37]/45 bg-black shadow-2xl ${
              aspectRatio === '16:9'
                ? 'w-full max-w-[960px] aspect-[16/9] max-h-[72vh]'
                : 'aspect-[9/16] max-h-[74vh] w-auto'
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

          <div
            className={`mt-4 w-full space-y-2 ${
              aspectRatio === '16:9' ? 'max-w-[960px]' : 'max-w-[440px]'
            }`}
          >
            <input
              type="range"
              min={0}
              max={totalDurationSec}
              step={0.1}
              value={currentTime}
              onChange={(e) => handleScrub(parseFloat(e.target.value))}
              aria-label="Full screen video timeline"
              className="w-full accent-[#D4AF37] cursor-pointer"
            />
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => handleJumpToScene(Math.max(0, currentSceneIndex - 1))}
                disabled={currentSceneIndex === 0}
                aria-label="Previous scene"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#10B981]/30 bg-[#071B14] text-white disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 text-sm font-bold text-white hover:bg-[#10B981] cursor-pointer"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleJumpToScene(Math.min(story.scenes.length - 1, currentSceneIndex + 1))
                }
                disabled={currentSceneIndex >= story.scenes.length - 1}
                aria-label="Next scene"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#10B981]/30 bg-[#071B14] text-white disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={handleRestart}
                aria-label="Restart"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#071B14] text-[#F3D88B] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
