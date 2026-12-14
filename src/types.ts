export type UILanguage = 'en' | 'hi';
export type OutputLanguage = 'en' | 'hi' | 'ur' | 'hinglish';
export type VideoFormat = 'shorts' | 'long';
export type StudioPage = 'home' | 'seo' | 'content' | 'growth' | 'islamic';

export type IslamicToolId =
  | 'quran_seo'
  | 'sahih_hadith'
  | 'islamic_history'
  | 'seerat_studio'
  | 'naat_seo'
  | 'jummah_special'
  | 'islamic_shorts'
  | 'islamic_thumbnail'
  | 'hi_ur_converter'
  | 'islamic_titles';

export type ConversionDirection = 'hi_to_ur' | 'ur_to_hi';

export interface IslamicReferenceItem {
  sourceType: 'Quran' | 'Sahih al-Bukhari' | 'Sahih Muslim' | 'Other Hadith Collection' | 'Classical Seerah / History' | 'Verification Required';
  citation: string;
  authenticityLabel: string;
  notes: string;
}

export interface IslamicShortsPage {
  pageNumber: number;
  pageTitle: string;
  duration: string;
  aspectRatio: '9:16';
  narration: string;
  onScreenText: string;
  imagePrompt: string;
}

export interface IslamicToolResult {
  toolId: IslamicToolId;
  headline: string;
  primaryContent: string;
  arabicNote: string;
  titles: SEOTitleItem[];
  description: string;
  hashtags: string[];
  tags: string[];
  references: IslamicReferenceItem[];
  sourceClassification: string;
  unverifiedWarning: string;
  scenePrompts: ScenePromptItem[];
  shortsPages?: IslamicShortsPage[];
  thumbnailTexts: string[];
  thumbnailConcept: ThumbnailConcept;
  transliterationGuide: string;
  practicalTips: string[];
  whatsappShareText: string;
  demoMode?: boolean;
  demoNotice?: string;
}

export type ContentToolMode =
  | 'script'
  | 'islamic_story'
  | 'islamic_ideas'
  | 'scene_prompts'
  | 'thumbnail_kit';

export interface SEOTitleItem {
  title: string;
  angle: string;
}

export interface SEOResult {
  titles: SEOTitleItem[];
  description: string;
  hashtags: string[];
  tags: string[];
  seoTips: string[];
  demoMode?: boolean;
  demoNotice?: string;
}

export interface ScenePromptItem {
  timestamp: string;
  visualPrompt: string;
  cameraCue: string;
  audioCue: string;
}

export interface ThumbnailConcept {
  primaryText: string;
  secondaryText: string;
  badgeText: string;
  suggestedPalette: 'crimson' | 'gold' | 'islamic' | 'studio';
  artDirection: string;
}

export interface ContentResult {
  headline: string;
  hook: string;
  mainContent: string;
  scenePrompts: ScenePromptItem[];
  thumbnailTexts: string[];
  thumbnailConcept: ThumbnailConcept;
  editingTips: string[];
  sourceNote: string;
  demoMode?: boolean;
  demoNotice?: string;
}

export interface PublicYouTubeVideo {
  title: string;
  publishedAt: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
}

export interface RealPublicChannelData {
  dataSource: 'youtube_data_api_v3' | 'public_oembed' | 'url_strategy_only';
  channelTitle?: string;
  channelHandle?: string;
  description?: string;
  subscriberCount?: number | null;
  viewCount?: number | null;
  videoCount?: number | null;
  publishedAt?: string;
  recentVideos: PublicYouTubeVideo[];
  oEmbedVideoTitle?: string;
  apiNotice: string;
}

export interface GrowthStrategy {
  channelSummary: string;
  performanceReview: string;
  newVideoIdeas: {
    title: string;
    format: string;
    hook: string;
    whyItWorks: string;
  }[];
  competitorAnalysis: string[];
  growthRecommendations: string[];
  uploadPlan: {
    day: string;
    format: string;
    topicAngle: string;
    focus: string;
  }[];
}

export interface GrowthResponse {
  channelData: RealPublicChannelData;
  parsedUrl: string;
  strategy: GrowthStrategy;
  demoMode?: boolean;
  demoNotice?: string;
}

export interface SavedProject {
  id: string;
  type: 'seo' | 'content' | 'growth' | 'islamic';
  title: string;
  format: VideoFormat | 'channel';
  outputLang?: OutputLanguage;
  summary: string;
  fullText: string;
  createdAt: string;
}

export interface StudioPrefill {
  topic?: string;
  format?: VideoFormat;
  contentMode?: ContentToolMode;
  islamicTool?: IslamicToolId;
}

export type AnimatedVisualKey =
  | 'mountain_dawn'
  | 'desert_oasis'
  | 'manuscript_desk'
  | 'house_of_wisdom'
  | 'courtyard_sanctuary'
  | 'emerald_arch'
  | 'lantern_hall'
  | 'golden_citadel'
  | 'caravan_dunes'
  | 'madinah_palms'
  | 'observatory_dome'
  | 'andalusia_arches'
  | 'historic_harbor'
  | 'turquoise_dome';

export type AnimatedAspectRatio = '9:16' | '16:9';

export type AnimatedSceneCount = 4 | 12 | 20 | 24 | 30;

export type AnimatedCameraMotion =
  | 'zoom_in'
  | 'pan_right'
  | 'pan_left'
  | 'zoom_out_parallax';

export type AnimatedTransitionType =
  | 'crossfade'
  | 'gold_wipe'
  | 'zoom_dissolve'
  | 'lantern_glow';

export type AnimatedAmbientEffect =
  | 'golden_dust'
  | 'crescent_stars'
  | 'warm_embers'
  | 'light_rays';

export type AnimatedSfxCue = 'whoosh' | 'chime' | 'page_turn' | 'deep_drum';

export type AnimatedMusicMood =
  | 'sanctuary_ambient'
  | 'desert_oud'
  | 'epic_percussion';

export interface AnimatedShortScene {
  sceneNumber: number;
  durationSec: 5;
  title: string;
  narration: string;
  captionLines: string[];
  visualKey: AnimatedVisualKey;
  cameraMotion: AnimatedCameraMotion;
  transition: AnimatedTransitionType;
  ambientEffect: AnimatedAmbientEffect;
  sfxCue: AnimatedSfxCue;
}

export interface AnimatedShortStory {
  topic: string;
  language: OutputLanguage;
  title: string;
  sceneCount?: number;
  totalDurationSec: number;
  musicMood: AnimatedMusicMood;
  sourceNote: string;
  unverifiedNote: string;
  scenes: AnimatedShortScene[];
  demoMode?: boolean;
  demoNotice?: string;
}

export interface ShortsVoiceClip {
  sceneNumber: number;
  mimeType: string;
  audioBase64: string;
}

export interface ShortsVoiceResponse {
  voiceMode: 'ai_tts' | 'demo';
  language: OutputLanguage;
  clips: ShortsVoiceClip[];
  demoNotice?: string;
}
