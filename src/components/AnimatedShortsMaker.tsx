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
  Music,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import {
  ANIMATED_HISTORY_PRESETS,
  ANIMATED_VISUAL_CATALOG,
  ANIMATED_VISUAL_LIST,
} from '../data/animatedShortsCatalog';
import {
  AnimatedMusicMood,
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
  LoadedVisualMap,
  preloadStoryVisuals,
  renderAnimatedShortFrame,
  SCENE_DURATION_SEC,
  TOTAL_SHORTS_DURATION_SEC,
} from '../utils/shortsCanvasRenderer';
import {
  EXPORT_HEIGHT,
  EXPORT_WIDTH,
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
  { id: 'desert_oud', label: { en: 'Hijaz Desert Reflection', hi: 'हिजाज़ मरुस्थल धुन' } },
  { id: 'epic_percussion', label: { en: 'Historical Daf Rhythm', hi: 'ऐतिहासिक दफ़ रिदम' } },
];

const PREVIEW_CANVAS_W = 540;
const PREVIEW_CANVAS_H = 960;

function formatTimer(sec: number): string {
  const clamped = Math.max(0, Math.min(TOTAL_SHORTS_DURATION_SEC, sec));
  const whole = Math.floor(clamped);
  const tenths = Math.floor((clamped - whole) * 10);
  return `00:${String(whole).padStart(2, '0')}.${tenths}`;
}

export const AnimatedShortsMaker: React.FC<AnimatedShortsMakerProps> = ({
  uiLang,
  initialTopic,
  onSaveProject,
}) => {
  // Step 1 & 2 state
  const [topic, setTopic] = useState<string>(
    initialTopic?.trim() || ANIMATED_HISTORY_PRESETS[0].topic
  );
  const [language, setLanguage] = useState<OutputLanguage>('hi');
  const [musicMood, setMusicMood] = useState<AnimatedMusicMood>('sanctuary_ambient');

  // Step 3 & 4 state (Story + Auto-created 4 Scenes + Voice Audio)
  const [story, setStory] = useState<AnimatedShortStory | null>(null);
  const [generatingStage, setGeneratingStage] = useState<
    'idle' | 'story' | 'scenes' | 'voice'
  >('idle');
  const [error, setError] = useState<string | null>(null);
  const [imageMap, setImageMap] = useState<LoadedVisualMap>({});
  const [voiceMode, setVoiceMode] = useState<'ai_tts' | 'demo'>('demo');
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [voiceBuffers, setVoiceBuffers] = useState<DecodedVoiceMap>({});

  // Step 5 state (Real Interactive 9:16 Video Player)
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [autoPlay, setAutoPlay] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);
  const [editingSceneIdx, setEditingSceneIdx] = useState<number | null>(null);

  // Step 6 state (1080×1920 MP4 Export)
  const [exporting, setExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<ExportProgressInfo | null>(null);
  const [exportedResult, setExportedResult] = useState<ExportVideoResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  // Refs for smooth 60fps canvas animation without React re-render bottlenecks
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerSectionRef = useRef<HTMLDivElement | null>(null);
  const audioControllerRef = useRef<LiveShortsAudioController | null>(null);
  const rafRef = useRef<number | null>(null);
  const playTimeRef = useRef<number>(0);
  const lastFrameTsRef = useRef<number>(0);

  useEffect(() => {
    if (initialTopic && initialTopic.trim()) {
      setTopic(initialTopic.trim());
    }
  }, [initialTopic]);

  // Ensure audio controller exists and cleans up on unmount
  useEffect(() => {
    audioControllerRef.current = new LiveShortsAudioController();
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      audioControllerRef.current?.stop();
    };
  }, []);

  const currentSceneIndex = Math.min(3, Math.floor(currentTime / SCENE_DURATION_SEC));

  // Compute current active step (1..6) for the guided workflow tracker
  const activeStep = useMemo(() => {
    if (exportedResult || exporting) return 6;
    if (story && generatingStage === 'idle') return 5;
    if (generatingStage === 'voice' || generatingStage === 'scenes') return 4;
    if (generatingStage === 'story') return 3;
    return 1;
  }, [exportedResult, exporting, story, generatingStage]);

  // Paint frame onto visible canvas(es)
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

  // Repaint whenever story, visuals, fullscreen modal, or scrubbed time changes while paused
  useEffect(() => {
    if (story) {
      paintFrameAt(playTimeRef.current);
    }
  }, [story, imageMap, isFullscreen, paintFrameAt]);

  const stopPlayback = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    audioControllerRef.current?.stop();
    setIsPlaying(false);
  }, []);

  const startPlaybackFrom = useCallback(
    (startSec: number) => {
      if (!story) return;
      const safeStart =
        startSec >= TOTAL_SHORTS_DURATION_SEC - 0.05 ? 0 : Math.max(0, startSec);
      playTimeRef.current = safeStart;
      setCurrentTime(safeStart);

      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      setIsPlaying(true);

      const startSceneIndex = Math.min(3, Math.floor(safeStart / SCENE_DURATION_SEC));
      const stopLimitSec = autoPlay
        ? TOTAL_SHORTS_DURATION_SEC
        : Math.min(TOTAL_SHORTS_DURATION_SEC, (startSceneIndex + 1) * SCENE_DURATION_SEC);

      audioControllerRef.current?.startFrom({
        story,
        voiceBuffers,
        startTimeSec: safeStart,
        musicEnabled,
        sfxEnabled,
        voiceEnabled,
        isDemoVoice: voiceMode === 'demo' || Object.keys(voiceBuffers).length === 0,
      });

      lastFrameTsRef.current = performance.now();

      const tick = (now: number) => {
        const dt = Math.min(0.1, (now - lastFrameTsRef.current) / 1000);
        lastFrameTsRef.current = now;
        const nextTime = playTimeRef.current + dt;

        if (nextTime >= stopLimitSec) {
          const finalT = stopLimitSec >= TOTAL_SHORTS_DURATION_SEC ? TOTAL_SHORTS_DURATION_SEC : stopLimitSec;
          playTimeRef.current = finalT;
          setCurrentTime(finalT);
          paintFrameAt(Math.min(TOTAL_SHORTS_DURATION_SEC - 0.01, finalT));
          audioControllerRef.current?.stop();
          setIsPlaying(false);
          rafRef.current = null;
          return;
        }

        playTimeRef.current = nextTime;
        setCurrentTime(nextTime);
        paintFrameAt(nextTime);
        audioControllerRef.current?.syncDemoSpeechOnTick(
          story,
          nextTime,
          voiceEnabled,
          voiceMode === 'demo' || Object.keys(voiceBuffers).length === 0
        );

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [
      story,
      autoPlay,
      voiceBuffers,
      musicEnabled,
      sfxEnabled,
      voiceEnabled,
      voiceMode,
      paintFrameAt,
    ]
  );

  // Keep live playback audio synced if user toggles sound/voice while playing
  const restartAudioIfPlaying = useCallback(
    (overrides?: {
      voiceEnabled?: boolean;
      musicEnabled?: boolean;
      sfxEnabled?: boolean;
    }) => {
      if (!isPlaying || !story) return;
      audioControllerRef.current?.startFrom({
        story,
        voiceBuffers,
        startTimeSec: playTimeRef.current,
        musicEnabled: overrides?.musicEnabled ?? musicEnabled,
        sfxEnabled: overrides?.sfxEnabled ?? sfxEnabled,
        voiceEnabled: overrides?.voiceEnabled ?? voiceEnabled,
        isDemoVoice: voiceMode === 'demo' || Object.keys(voiceBuffers).length === 0,
      });
    },
    [isPlaying, story, voiceBuffers, musicEnabled, sfxEnabled, voiceEnabled, voiceMode]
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
    const targetSec = Math.max(0, Math.min(3, sceneIdx)) * SCENE_DURATION_SEC;
    if (isPlaying) {
      startPlaybackFrom(targetSec);
    } else {
      playTimeRef.current = targetSec;
      setCurrentTime(targetSec);
      paintFrameAt(targetSec);
    }
  };

  const handleScrub = (nextSec: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_SHORTS_DURATION_SEC, nextSec));
    if (isPlaying) {
      startPlaybackFrom(clamped);
    } else {
      playTimeRef.current = clamped;
      setCurrentTime(clamped);
      paintFrameAt(clamped);
    }
  };

  // Main Action: CREATE ANIMATED SHORT (Steps 3 -> 4 -> 5 auto-pipeline!)
  const handleCreateAnimatedShort = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanTopic = topic.trim();
    if (cleanTopic.length < 2) {
      setError(
        uiLang === 'hi'
          ? 'कृपया इस्लामी इतिहास का विषय लिखें या ऊपर दिए गए विकल्पों में से चुनें।'
          : 'Please enter or pick an Islamic History topic (at least 2 characters).'
      );
      return;
    }

    stopPlayback();
    setError(null);
    setExportError(null);
    setExportedResult(null);
    setExportProgress(null);
    setSavedNotice(false);
    setVoiceNotice(null);
    setGeneratingStage('story');

    try {
      // Step 3: Generate complete 20s 4x5s animated historical story
      const storyRes = await postApiJson<AnimatedShortStory>(
        '/api/shorts-story',
        {
          topic: cleanTopic,
          language,
          mood: musicMood,
        },
        uiLang
      );

      if (!storyRes.ok) {
        setError(storyRes.error);
        setGeneratingStage('idle');
        return;
      }

      const generatedStory = storyRes.data;
      setStory(generatedStory);
      setGeneratingStage('scenes');

      // Step 4A: Preload all 4 distinct historical scene illustrations into memory
      const visualKeys = generatedStory.scenes.map((s) => s.visualKey);
      const loadedVisuals = await preloadStoryVisuals(visualKeys);
      setImageMap((prev) => ({ ...prev, ...loadedVisuals }));

      // Step 4B: Synthesize synchronized Hindi / Urdu / English / Hinglish voice narration
      setGeneratingStage('voice');
      const voiceRes = await postApiJson<ShortsVoiceResponse>(
        '/api/shorts-voice',
        {
          language,
          scenes: generatedStory.scenes.map((s) => ({
            sceneNumber: s.sceneNumber,
            narration: s.narration,
          })),
        },
        uiLang
      );

      let decodedMap: DecodedVoiceMap = {};
      if (voiceRes.ok && voiceRes.data.voiceMode === 'ai_tts' && voiceRes.data.clips.length > 0) {
        decodedMap = await decodeVoiceClips(voiceRes.data.clips);
        setVoiceBuffers(decodedMap);
        setVoiceMode('ai_tts');
        setVoiceNotice(null);
      } else {
        setVoiceBuffers({});
        setVoiceMode('demo');
        setVoiceNotice(
          voiceRes.ok && voiceRes.data.demoNotice
            ? voiceRes.data.demoNotice
            : uiLang === 'hi'
              ? 'डेमो वॉइस मोड सक्रिय: डिवाइस वॉइस व बैकग्राउंड संगीत के साथ प्लेबैक तैयार है।'
              : 'Demo Voice Mode active: Playing with device narration (when available) + synthesized soundtrack.'
        );
      }

      setGeneratingStage('idle');
      playTimeRef.current = 0;
      setCurrentTime(0);

      // Scroll smoothly to the live Animated Video Preview player
      setTimeout(() => {
        playerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not generate animated short. Please try again.'
      );
      setGeneratingStage('idle');
    }
  };

  // Swap any individual scene's historical visual illustration cleanly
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

  // Step 6: Real 1080 × 1920 (9:16) 20s MP4 Export
  const handleExportMp4 = async () => {
    if (!story || exporting) return;
    stopPlayback();
    setExporting(true);
    setExportError(null);
    setExportedResult(null);
    setExportProgress({
      stage: 'audio',
      percent: 2,
      label: uiLang === 'hi' ? '1080×1920 MP4 तैयार हो रहा है...' : 'Initializing 1080×1920 MP4 export...',
    });

    try {
      // Ensure every active visual is preloaded before offline rendering
      const keys = story.scenes.map((s) => s.visualKey);
      const ensuredMap = { ...imageMap, ...(await preloadStoryVisuals(keys)) };
      setImageMap(ensuredMap);

      const exported = await exportAnimatedShortMp4({
        story,
        imageMap: ensuredMap,
        voiceBuffers,
        musicEnabled,
        sfxEnabled,
        voiceEnabled,
        onProgress: (info) => setExportProgress(info),
      });

      setExportedResult(exported);
      triggerVideoDownload(exported);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'MP4 export failed on this browser. Please try Chrome or Safari.'
      );
    } finally {
      setExporting(false);
    }
  };

  const handleSaveShortProject = () => {
    if (!story) return;
    const summaryLines = story.scenes
      .map(
        (s) =>
          `Scene ${s.sceneNumber} (${(s.sceneNumber - 1) * 5}s–${s.sceneNumber * 5}s): ${s.title}\n${s.narration}`
      )
      .join('\n\n');

    onSaveProject({
      type: 'islamic',
      title: `Animated Short (20s): ${story.title}`,
      format: 'shorts',
      outputLang: story.language,
      summary: `${story.scenes.length} Animated Scenes × 5s = 20s · 1080×1920 MP4 Ready`,
      fullText: `${story.title}\n\n${summaryLines}\n\nSource Note: ${story.sourceNote}`,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
  };

  const isGenerating = generatingStage !== 'idle';
  const isStoryRtl = story?.language === 'ur';

  const workflowSteps = [
    { num: 1, label: uiLang === 'hi' ? '1. विषय चुनें' : '1. Topic' },
    { num: 2, label: uiLang === 'hi' ? '2. भाषा व धुन' : '2. Language' },
    { num: 3, label: uiLang === 'hi' ? '3. कहानी' : '3. Story' },
    { num: 4, label: uiLang === 'hi' ? '4. 4 एनिमेटेड सीन' : '4. 4 Scenes' },
    { num: 5, label: uiLang === 'hi' ? '5. वीडियो प्लेयर' : '5. Preview' },
    { num: 6, label: uiLang === 'hi' ? '6. MP4 एक्सपोर्ट' : '6. Export MP4' },
  ];

  return (
    <div className="space-y-6">
      {/* 6-Step Guided Workflow Bar */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {workflowSteps.map((st) => {
          const isReached = activeStep >= st.num;
          const isCurrent = activeStep === st.num;
          return (
            <div
              key={st.num}
              className={`rounded-xl border px-2.5 py-2 text-center text-[11px] font-semibold transition-colors ${
                isCurrent
                  ? 'border-[#D4AF37] bg-[#0B2A1F] text-[#F3D88B]'
                  : isReached
                    ? 'border-[#10B981]/40 bg-[#059669]/15 text-[#D1FAE5]'
                    : 'border-[#10B981]/15 bg-[#04140E] text-[#6E9484]'
              }`}
            >
              {st.label}
            </div>
          );
        })}
      </div>

      {/* Step 1 & Step 2: Topic Selection + Language & Mood + CREATE ANIMATED SHORT CTA */}
      <form
        onSubmit={handleCreateAnimatedShort}
        className="rounded-2xl border border-[#D4AF37]/30 bg-[#04140E] p-4 sm:p-6 space-y-5"
      >
        {/* Step 1: Topic Selection */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="animated-short-topic"
              className="text-xs font-bold text-[#F3D88B]"
            >
              {uiLang === 'hi'
                ? 'चरण 1: इस्लामी इतिहास का विषय चुनें या लिखें'
                : 'Step 1: Select or Enter an Islamic History Topic'}
            </label>
            <span className="font-mono-num text-[11px] text-[#34D399]">
              4 Scenes × 5s = 20s · 1080×1920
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
                  className={`min-h-[34px] rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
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
            id="animated-short-topic"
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

        {/* Step 2: Language & Soundtrack Mood */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <span className="mb-2 block text-xs font-bold text-[#F3D88B]">
              {uiLang === 'hi'
                ? 'चरण 2: कहानी, आवाज़ और सबटाइटल की भाषा'
                : 'Step 2: Story, Voice & Subtitle Language'}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {OUTPUT_LANGS.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setLanguage(lang.id)}
                  className={`min-h-[42px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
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

          <div>
            <span className="mb-2 block text-xs font-bold text-[#F3D88B]">
              {uiLang === 'hi'
                ? 'बैकग्राउंड म्यूज़िक और साउंड मूड'
                : 'Background Music & Sound Mood'}
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {MUSIC_MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMusicMood(m.id)}
                  className={`min-h-[42px] rounded-xl border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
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

        {/* Primary CTA: CREATE ANIMATED SHORT */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="submit"
            disabled={isGenerating}
            className="inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#059669] to-[#047857] border border-[#D4AF37]/60 px-7 py-3 text-sm font-extrabold tracking-wide text-white shadow-lg transition-all hover:from-[#10B981] hover:to-[#059669] disabled:opacity-60 cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[#F3D88B]" />
                <span>
                  {generatingStage === 'story'
                    ? uiLang === 'hi'
                      ? 'कहानी तैयार हो रही है...'
                      : 'Generating 20s Historical Story...'
                    : generatingStage === 'scenes'
                      ? uiLang === 'hi'
                        ? '4 एनिमेटेड सीन लोड हो रहे हैं...'
                        : 'Assembling 4 Animated Scenes...'
                      : uiLang === 'hi'
                        ? 'आवाज़ (Voice Narration) बन रही है...'
                        : 'Synthesizing Voice Narration...'}
                </span>
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4 text-[#F3D88B]" />
                <span>CREATE ANIMATED SHORT</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2 text-xs text-[#9CC0B0]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#D4AF37]" />
            <span>
              {uiLang === 'hi'
                ? 'सम्मानजनक गैर-चित्रात्मक ऐतिहासिक दृश्य · कोई पैग़म्बर चित्रण नहीं'
                : 'Authentic non-figurative Islamic history · Zero Prophet depictions'}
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

      {/* Animated Loading Pipeline Status */}
      {isGenerating && (
        <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#04140E] p-6 space-y-4">
          <div className="flex items-center gap-3 text-sm font-bold text-[#F3D88B]">
            <Loader2 className="h-5 w-5 animate-spin text-[#10B981]" />
            <span>
              {uiLang === 'hi'
                ? 'आपका 20-सेकंड का Animated Islamic History Short तैयार हो रहा है...'
                : 'Building your ready-to-play 20-second Animated Islamic History Short...'}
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
              1. {uiLang === 'hi' ? 'प्रामाणिक 4-सीन कहानी' : 'Authentic 4-Scene Story'}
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
              2. {uiLang === 'hi' ? '4 × 5s एनिमेटेड दृश्य' : '4 × 5s Animated Visuals'}
            </div>
            <div
              className={`rounded-xl border p-3 ${
                generatingStage === 'voice'
                  ? 'border-[#D4AF37] bg-[#0B2A1F] text-[#F3D88B]'
                  : 'border-[#10B981]/15 bg-[#071B14] text-[#6E9484]'
              }`}
            >
              3. {uiLang === 'hi' ? 'सिंक वॉइस नैरेशन व सबटाइटल' : 'Synced Voice & Subtitles'}
            </div>
          </div>
        </div>
      )}

      {/* Ready-to-Play Animated Video Player + 4 Scene Cards + MP4 Export */}
      {story && !isGenerating && (
        <div ref={playerSectionRef} className="space-y-6">
          {/* Demo Mode / Voice Mode Transparency Notices */}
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

          {/* Main 2-Column Studio: Left = Live 9:16 Video Player, Right = Scenes + Controls + MP4 Export */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            {/* LEFT: Actual 9:16 Animated Canvas Video Player */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="w-full max-w-[360px] rounded-2xl border border-[#D4AF37]/40 bg-[#030F0B] p-3 shadow-2xl space-y-3">
                {/* Top Player Status Bar */}
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-mono-num font-bold text-[#F3D88B]">
                    <Film className="h-3.5 w-3.5 text-[#10B981]" />
                    9:16 · 1080×1920
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 font-semibold ${
                      voiceMode === 'ai_tts'
                        ? 'bg-[#059669]/25 text-[#34D399]'
                        : 'bg-[#D4AF37]/20 text-[#F3D88B]'
                    }`}
                  >
                    {voiceMode === 'ai_tts'
                      ? uiLang === 'hi'
                        ? 'AI वॉइस सिंक'
                        : 'AI Voice Synced'
                      : uiLang === 'hi'
                        ? 'डेमो वॉइस मोड'
                        : 'Demo Voice Mode'}
                  </span>
                </div>

                {/* Live 60fps 9:16 Animated Canvas Viewport */}
                <div className="relative overflow-hidden rounded-xl border border-[#10B981]/30 bg-black aspect-[9/16] w-full">
                  <canvas
                    ref={previewCanvasRef}
                    width={PREVIEW_CANVAS_W}
                    height={PREVIEW_CANVAS_H}
                    onClick={handleTogglePlay}
                    className="h-full w-full cursor-pointer object-contain"
                  />

                  {/* Center Play Overlay when Paused */}
                  {!isPlaying && (
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      aria-label="Play animated short"
                      className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors hover:bg-black/15 cursor-pointer"
                    >
                      <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#F3D88B] bg-[#059669]/90 text-white shadow-xl">
                        <Play className="ml-1 h-7 w-7 fill-current" />
                      </span>
                    </button>
                  )}

                  {/* Fullscreen Preview Button */}
                  <button
                    type="button"
                    onClick={() => setIsFullscreen(true)}
                    aria-label="Full screen preview"
                    className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4AF37]/50 bg-[#04140E]/85 text-[#F3D88B] hover:bg-[#0B2A1F] cursor-pointer"
                  >
                    <Maximize2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Interactive Timeline + 4 Scene Duration Markers */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono-num text-[#A7C4B8]">
                    <span>
                      {uiLang === 'hi'
                        ? `सीन ${currentSceneIndex + 1}/4 (5.0s)`
                        : `Scene ${currentSceneIndex + 1}/4 (5.0s)`}
                    </span>
                    <span className="text-[#F3D88B]">
                      {formatTimer(currentTime)} / 00:20.0
                    </span>
                  </div>

                  {/* Clickable 4-Scene Segment Bar */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {story.scenes.map((sc, idx) => {
                      const isCurrent = idx === currentSceneIndex;
                      const isPast = idx < currentSceneIndex;
                      return (
                        <button
                          key={sc.sceneNumber}
                          type="button"
                          onClick={() => handleJumpToScene(idx)}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            isCurrent
                              ? 'bg-[#D4AF37]'
                              : isPast
                                ? 'bg-[#10B981]'
                                : 'bg-[#10B981]/25 hover:bg-[#10B981]/50'
                          }`}
                          title={`Scene ${idx + 1}: ${sc.title} (${idx * 5}s–${(idx + 1) * 5}s)`}
                        />
                      );
                    })}
                  </div>

                  {/* Smooth Scrubber */}
                  <input
                    type="range"
                    min={0}
                    max={TOTAL_SHORTS_DURATION_SEC}
                    step={0.1}
                    value={currentTime}
                    onChange={(e) => handleScrub(parseFloat(e.target.value))}
                    aria-label="Video timeline"
                    className="w-full accent-[#D4AF37] cursor-pointer"
                  />
                </div>

                {/* Video Player Transport Controls: Prev, Play/Pause, Next, Restart, Fullscreen */}
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleJumpToScene(Math.max(0, currentSceneIndex - 1))}
                    disabled={currentSceneIndex === 0}
                    aria-label="Previous scene"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#10B981]/25 bg-[#071B14] text-[#D1FAE5] hover:border-[#D4AF37] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>

                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-[#059669] px-4 text-xs font-bold text-white hover:bg-[#10B981] cursor-pointer"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-4 w-4" />
                        <span>{uiLang === 'hi' ? 'रोकें (Pause)' : 'Pause'}</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 fill-current" />
                        <span>{uiLang === 'hi' ? 'चलाएँ (Play)' : 'Play 20s'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleJumpToScene(Math.min(3, currentSceneIndex + 1))}
                    disabled={currentSceneIndex === 3}
                    aria-label="Next scene"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#10B981]/25 bg-[#071B14] text-[#D1FAE5] hover:border-[#D4AF37] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>

                  <button
                    type="button"
                    onClick={handleRestart}
                    aria-label="Restart video"
                    title={uiLang === 'hi' ? 'फिर से शुरू करें' : 'Restart'}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#10B981]/25 bg-[#071B14] text-[#F3D88B] hover:border-[#D4AF37] cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>

                {/* Audio, Auto-Play & Fullscreen Toggle Strip */}
                <div className="grid grid-cols-4 gap-1.5 pt-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setAutoPlay((prev) => !prev)}
                    className={`min-h-[34px] rounded-lg border px-2 font-semibold transition-colors cursor-pointer ${
                      autoPlay
                        ? 'border-[#10B981] bg-[#059669]/25 text-[#D1FAE5]'
                        : 'border-[#10B981]/20 bg-[#071B14] text-[#6E9484]'
                    }`}
                  >
                    {autoPlay ? 'Auto: ON' : 'Auto: OFF'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !voiceEnabled;
                      setVoiceEnabled(next);
                      restartAudioIfPlaying({ voiceEnabled: next });
                    }}
                    className={`inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg border px-2 font-semibold cursor-pointer ${
                      voiceEnabled
                        ? 'border-[#D4AF37]/50 bg-[#0B2A1F] text-[#F3D88B]'
                        : 'border-[#10B981]/20 bg-[#071B14] text-[#6E9484]'
                    }`}
                  >
                    {voiceEnabled ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                    <span>Voice</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !musicEnabled;
                      setMusicEnabled(next);
                      restartAudioIfPlaying({ musicEnabled: next });
                    }}
                    className={`inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg border px-2 font-semibold cursor-pointer ${
                      musicEnabled
                        ? 'border-[#D4AF37]/50 bg-[#0B2A1F] text-[#F3D88B]'
                        : 'border-[#10B981]/20 bg-[#071B14] text-[#6E9484]'
                    }`}
                  >
                    <Music className="h-3.5 w-3.5" />
                    <span>Music</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !sfxEnabled;
                      setSfxEnabled(next);
                      restartAudioIfPlaying({ sfxEnabled: next });
                    }}
                    className={`inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg border px-2 font-semibold cursor-pointer ${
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

            {/* RIGHT: Export MP4 Panel + 4 Interactive 5s Scene Cards + Source Authenticity */}
            <div className="lg:col-span-7 space-y-5">
              {/* Step 6: Real 1080×1920 MP4 Export Card */}
              <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#04140E] p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-[#D4AF37]">
                      {uiLang === 'hi'
                        ? 'चरण 6: YouTube Shorts रेडी वीडियो एक्सपोर्ट'
                        : 'Step 6: Export YouTube Shorts Ready Video'}
                    </div>
                    <h3
                      dir={isStoryRtl ? 'rtl' : 'ltr'}
                      className={`mt-1 font-display text-lg font-bold text-[#F8FAF9] ${
                        isStoryRtl ? 'font-urdu-output text-xl' : ''
                      }`}
                    >
                      {story.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#9CC0B0]">
                      {EXPORT_WIDTH} × {EXPORT_HEIGHT} · 9:16 Vertical · 20s (4 × 5s) ·{' '}
                      {uiLang === 'hi'
                        ? 'सभी सीन, एनिमेशन, टेक्स्ट, वॉइस व ट्रांज़िशन शामिल'
                        : 'Includes all 4 animated scenes, captions, voice, music & transitions'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveShortProject}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#10B981]/30 bg-[#071B14] px-3 text-xs font-semibold text-[#D1FAE5] hover:border-[#D4AF37] cursor-pointer"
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
                          : 'Save Project'}
                    </span>
                  </button>
                </div>

                {/* Export Button */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleExportMp4}
                    disabled={exporting}
                    className="inline-flex min-h-[48px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-6 py-2.5 text-sm font-extrabold text-[#04140E] transition-colors hover:bg-[#E8CC75] disabled:opacity-60 cursor-pointer"
                  >
                    {exporting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>
                          {exportProgress
                            ? `${exportProgress.percent}%`
                            : 'Exporting...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4" />
                        <span>
                          {uiLang === 'hi'
                            ? 'MP4 एक्सपोर्ट करें (1080×1920)'
                            : 'Export MP4 (1080×1920)'}
                        </span>
                      </>
                    )}
                  </button>

                  {exportedResult && !exporting && (
                    <button
                      type="button"
                      onClick={() => triggerVideoDownload(exportedResult)}
                      className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#10B981] bg-[#059669]/20 px-4 text-xs font-bold text-[#D1FAE5] hover:bg-[#059669]/35 cursor-pointer"
                    >
                      <Check className="h-4 w-4 text-[#34D399]" />
                      <span>
                        {uiLang === 'hi' ? 'फिर से डाउनलोड करें' : 'Download Again'} (
                        {(exportedResult.blob.size / (1024 * 1024)).toFixed(2)} MB ·{' '}
                        {exportedResult.extension.toUpperCase()})
                      </span>
                    </button>
                  )}
                </div>

                {/* Live Render Progress Bar */}
                {exporting && exportProgress && (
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

              {/* 4 Animated Scenes Storyboard (5s Each — Click to Jump or Swap Visual) */}
              <div className="rounded-2xl border border-[#10B981]/25 bg-[#04140E] p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-[#F3D88B]">
                    {uiLang === 'hi'
                      ? '4 एनिमेटेड सीन (प्रत्येक 5 सेकंड · कुल 20 सेकंड)'
                      : '4 Animated Scenes (5 Seconds Each · 20s Total)'}
                  </h4>
                  <span className="text-[11px] text-[#9CC0B0]">
                    {uiLang === 'hi'
                      ? 'प्रीव्यू के लिए किसी भी सीन पर टैप करें'
                      : 'Tap any scene to jump directly'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                            className="relative h-20 w-12 shrink-0 overflow-hidden rounded-lg border border-[#D4AF37]/40 cursor-pointer"
                          >
                            <img
                              src={asset.src}
                              alt={asset.label.en}
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute bottom-0 inset-x-0 bg-black/75 py-0.5 text-center font-mono-num text-[9px] font-bold text-[#F3D88B]">
                              {idx * 5}–{(idx + 1) * 5}s
                            </span>
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <button
                                type="button"
                                onClick={() => handleJumpToScene(idx)}
                                className="text-left text-[11px] font-mono-num font-bold text-[#D4AF37] cursor-pointer"
                              >
                                SCENE 0{scene.sceneNumber} · 5s
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingSceneIdx(isSwapping ? null : idx)
                                }
                                className="inline-flex items-center gap-1 rounded border border-[#10B981]/30 px-1.5 py-0.5 text-[10px] font-semibold text-[#34D399] hover:border-[#D4AF37] cursor-pointer"
                              >
                                <RefreshCw className="h-2.5 w-2.5" />
                                <span>{uiLang === 'hi' ? 'दृश्य बदलें' : 'Visual'}</span>
                              </button>
                            </div>

                            <h5
                              dir={isStoryRtl ? 'rtl' : 'ltr'}
                              className={`mt-0.5 text-xs font-bold text-white ${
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
                            <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] text-[#8BB3A2] font-mono-num">
                              <span>{scene.cameraMotion.replace(/_/g, ' ')}</span>
                              <span>·</span>
                              <span>{scene.transition.replace(/_/g, ' ')}</span>
                            </div>
                          </div>
                        </div>

                        {/* Optional Inline Historical Visual Swapper */}
                        {isSwapping && (
                          <div className="mt-3 border-t border-[#10B981]/20 pt-2.5">
                            <div className="mb-1.5 text-[10px] font-semibold text-[#F3D88B]">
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

              {/* Islamic Historical Authenticity Box */}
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
          </div>
        </div>
      )}

      {/* Initial Empty State Guidance (before first generation) */}
      {!story && !isGenerating && (
        <div className="rounded-2xl border border-dashed border-[#D4AF37]/30 bg-[#04140E] p-6 text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#071B14] text-[#F3D88B]">
            <Sparkles className="h-5 w-5" />
          </div>
          <h3 className="font-display text-base font-bold text-[#F8FAF9]">
            {uiLang === 'hi'
              ? 'तैयार 20-सेकंड का Animated Islamic History Short बनाएँ'
              : 'Ready-to-Play 20-Second Animated Islamic History Short'}
          </h3>
          <p className="mx-auto max-w-xl text-xs leading-relaxed text-[#9CC0B0]">
            {uiLang === 'hi'
              ? 'ऊपर विषय और भाषा चुनें और "CREATE ANIMATED SHORT" दबाएँ — ऐप अपने आप 5-5 सेकंड के 4 एनिमेटेड सीन, कैमरा मोशन, सबटाइटल, आवाज़ और 1080×1920 MP4 एक्सपोर्ट तैयार कर देगा।'
              : 'Pick a topic and language above, then tap "CREATE ANIMATED SHORT" — the studio automatically creates 4 animated 5-second scenes with camera motion, synced captions, voice narration, soundtrack, and 1080×1920 MP4 export.'}
          </p>
        </div>
      )}

      {/* Full Screen Preview Modal (Works cleanly on Android mobile, iOS & iframes) */}
      {isFullscreen && story && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 p-3 sm:p-6">
          <div className="flex w-full max-w-[440px] items-center justify-between pb-3 text-xs text-[#F3D88B]">
            <span className="font-mono-num font-bold">
              Scene {currentSceneIndex + 1}/4 · {formatTimer(currentTime)} / 00:20.0
            </span>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#071B14] px-3 font-semibold text-white hover:border-[#D4AF37] cursor-pointer"
            >
              <Minimize2 className="h-4 w-4" />
              <span>{uiLang === 'hi' ? 'बंद करें' : 'Exit Fullscreen'}</span>
            </button>
          </div>

          <div className="relative aspect-[9/16] max-h-[76vh] w-auto overflow-hidden rounded-2xl border border-[#D4AF37]/45 bg-black shadow-2xl">
            <canvas
              ref={fullscreenCanvasRef}
              width={PREVIEW_CANVAS_W}
              height={PREVIEW_CANVAS_H}
              onClick={handleTogglePlay}
              className="h-full w-full cursor-pointer object-contain"
            />
          </div>

          <div className="mt-4 flex w-full max-w-[440px] items-center justify-center gap-2">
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
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 text-sm font-bold text-white hover:bg-[#10B981] cursor-pointer"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleJumpToScene(Math.min(3, currentSceneIndex + 1))}
              disabled={currentSceneIndex === 3}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#10B981]/30 bg-[#071B14] text-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#071B14] text-[#F3D88B] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
