import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Bookmark,
  BookOpen,
  Calendar,
  Check,
  Copy,
  Film,
  Hash,
  Image as ImageIcon,
  Languages,
  Loader2,
  MoonStar,
  Music,
  PlaySquare,
  ScrollText,
  Share2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  ISLAMIC_CREATOR_TOOLS,
  MY_ISLAMIC_CHANNEL_HASHTAGS,
  MY_ISLAMIC_CHANNEL_TAGS,
} from '../data/islamicCreatorData';
import {
  AnimatedContentMode,
  ConversionDirection,
  IslamicToolId,
  IslamicToolResult,
  OutputLanguage,
  SavedProject,
  StudioPrefill,
  UILanguage,
  VideoFormat,
} from '../types';
import { postApiJson } from '../utils/apiClient';
import { copyText, shareContent } from '../utils/studioShare';
import { AnimatedShortsMaker } from './AnimatedShortsMaker';
import { IslamicThumbnailCanvas } from './IslamicThumbnailCanvas';

interface IslamicCreatorPageProps {
  uiLang: UILanguage;
  prefill: StudioPrefill | null;
  onClearPrefill: () => void;
  onSaveProject: (entry: Omit<SavedProject, 'id' | 'createdAt'>) => void;
}

const TOOL_ICONS: Record<
  IslamicToolId,
  React.ComponentType<{ className?: string }>
> = {
  quran_seo: BookOpen,
  sahih_hadith: ScrollText,
  islamic_history: Film,
  seerat_studio: MoonStar,
  naat_seo: Music,
  jummah_special: Calendar,
  islamic_shorts: PlaySquare,
  islamic_thumbnail: ImageIcon,
  hi_ur_converter: Languages,
  islamic_titles: Hash,
};

const OUTPUT_LANGS: { id: OutputLanguage; label: string }[] = [
  { id: 'hi', label: 'हिंदी (Hindi)' },
  { id: 'ur', label: 'اردو (Urdu)' },
  { id: 'en', label: 'English' },
  { id: 'hinglish', label: 'Hinglish' },
];

export const IslamicCreatorPage: React.FC<IslamicCreatorPageProps> = ({
  uiLang,
  prefill,
  onClearPrefill,
  onSaveProject,
}) => {
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  const [activeToolId, setActiveToolId] = useState<IslamicToolId>('quran_seo');
  const [animatedModePrefill, setAnimatedModePrefill] =
    useState<AnimatedContentMode | undefined>(undefined);
  const [inputText, setInputText] = useState<string>('');
  const [format, setFormat] = useState<VideoFormat>('long');
  const [outputLang, setOutputLang] = useState<OutputLanguage>('hi');
  const [subOption, setSubOption] = useState<string>('');
  const [conversionDirection, setConversionDirection] =
    useState<ConversionDirection>('hi_to_ur');

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IslamicToolResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const [selectedShortsPage, setSelectedShortsPage] = useState<number | 'all'>('all');

  const activeTool = useMemo(
    () =>
      ISLAMIC_CREATOR_TOOLS.find((tool) => tool.id === activeToolId) ||
      ISLAMIC_CREATOR_TOOLS[0],
    [activeToolId]
  );

  // Apply prefill if user navigated from Home Dashboard spotlight
  useEffect(() => {
    if (!prefill) return;
    if (prefill.islamicTool) {
      const target = ISLAMIC_CREATOR_TOOLS.find(
        (t) => t.id === prefill.islamicTool
      );
      if (target) {
        setActiveToolId(target.id);
        setFormat(prefill.format || target.defaultFormat);
        setSubOption(target.subOptions?.[0]?.value || '');
      }
    }
    if (prefill.animatedMode) {
      setAnimatedModePrefill(prefill.animatedMode);
    }
    if (prefill.topic) {
      setInputText(prefill.topic);
    }
    if (prefill.islamicTool) {
      window.setTimeout(() => {
        workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
    onClearPrefill();
  }, [prefill, onClearPrefill]);

  // Keep subOption synced when activeTool changes
  useEffect(() => {
    if (activeTool.subOptions && activeTool.subOptions.length > 0) {
      const exists = activeTool.subOptions.some((o) => o.value === subOption);
      if (!exists) {
        setSubOption(activeTool.subOptions[0].value);
      }
    } else {
      setSubOption('');
    }
  }, [activeTool, subOption]);

  const handleSelectTool = (toolId: IslamicToolId) => {
    const next = ISLAMIC_CREATOR_TOOLS.find((t) => t.id === toolId);
    if (!next) return;
    setActiveToolId(toolId);
    setFormat(next.defaultFormat);
    setSubOption(next.subOptions?.[0]?.value || '');
    setError(null);
    setResult(null);
    setSavedNotice(false);
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyText(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  const buildFullTextSummary = (res: IslamicToolResult): string => {
    const lines: string[] = [];
    lines.push(res.headline);
    lines.push('');
    if (res.sourceClassification) {
      lines.push(`SOURCE CLASSIFICATION: ${res.sourceClassification}`);
    }
    if (res.references.length > 0) {
      lines.push('REFERENCES:');
      res.references.forEach((r) => {
        lines.push(`- [${r.sourceType}] ${r.citation} (${r.authenticityLabel})`);
      });
    }
    if (res.unverifiedWarning) {
      lines.push(`AUTHENTICITY NOTE: ${res.unverifiedWarning}`);
    }
    lines.push('');
    if (res.shortsPages && res.shortsPages.length > 0) {
      lines.push(`9:16 VERTICAL SHORTS WORKFLOW (${res.shortsPages.length} PAGES):`);
      res.shortsPages.forEach((p) => {
        lines.push(`--- Page ${p.pageNumber}: ${p.pageTitle} (${p.duration} · ${p.aspectRatio}) ---`);
        lines.push(`Narration: ${p.narration}`);
        lines.push(`On-Screen Caption: ${p.onScreenText}`);
        lines.push(`9:16 Image Prompt: ${p.imagePrompt}`);
        lines.push('');
      });
    }
    if (res.primaryContent) {
      lines.push(res.primaryContent);
      lines.push('');
    }
    if (res.arabicNote) {
      lines.push(`ARABIC / VERIFICATION NOTE:\n${res.arabicNote}`);
      lines.push('');
    }
    if (res.transliterationGuide) {
      lines.push(`PRONUNCIATION GUIDE:\n${res.transliterationGuide}`);
      lines.push('');
    }
    if (res.titles.length > 0) {
      lines.push('TITLES:');
      res.titles.forEach((t, i) => lines.push(`${i + 1}. ${t.title}`));
      lines.push('');
    }
    if (res.description) {
      lines.push(`DESCRIPTION:\n${res.description}`);
      lines.push('');
    }
    if (res.hashtags.length > 0) {
      lines.push(`HASHTAGS:\n${res.hashtags.join(' ')}`);
      lines.push('');
    }
    if (res.tags.length > 0) {
      lines.push(`TAGS:\n${res.tags.join(', ')}`);
      lines.push('');
    }
    if (res.scenePrompts.length > 0) {
      lines.push('NON-FIGURATIVE SCENE PROMPTS:');
      res.scenePrompts.forEach((s) => {
        lines.push(`${s.timestamp}: ${s.visualPrompt} | Camera: ${s.cameraCue} | Audio: ${s.audioCue}`);
      });
    }
    return lines.join('\n').trim();
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (inputText.trim().length < 2) {
      setError(
        uiLang === 'hi'
          ? 'कृपया कम से कम 2 अक्षरों का विषय या टेक्स्ट लिखें।'
          : 'Please enter a topic, Surah/Hadith subject, or text (at least 2 characters).'
      );
      return;
    }

    setLoading(true);
    setError(null);
    setSavedNotice(false);

    try {
      const response = await postApiJson<IslamicToolResult>(
        '/api/islamic',
        {
          toolId: activeToolId,
          input: inputText.trim(),
          format: activeTool.supportsFormatToggle
            ? format
            : activeTool.defaultFormat,
          outputLang:
            activeToolId === 'hi_ur_converter'
              ? conversionDirection === 'hi_to_ur'
                ? 'ur'
                : 'hi'
              : outputLang,
          subOption,
          conversionDirection,
        },
        uiLang
      );

      if (!response.ok) {
        setError(response.error);
        return;
      }

      setSelectedShortsPage('all');
      setResult(response.data);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!result) return;
    const effectiveLang: OutputLanguage =
      activeToolId === 'hi_ur_converter'
        ? conversionDirection === 'hi_to_ur'
          ? 'ur'
          : 'hi'
        : outputLang;
    onSaveProject({
      type: 'islamic',
      title: `${activeTool.shortName[uiLang]}: ${result.headline}`,
      format: activeTool.supportsFormatToggle ? format : activeTool.defaultFormat,
      outputLang: effectiveLang,
      summary:
        result.sourceClassification ||
        result.primaryContent.slice(0, 140),
      fullText: buildFullTextSummary(result),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
  };

  const isOutputRtl =
    activeToolId === 'hi_ur_converter'
      ? conversionDirection === 'hi_to_ur'
      : outputLang === 'ur';

  const tagsJoined = result ? result.tags.join(', ') : '';

  return (
    <div className="space-y-8 pb-8">
      {/* Emerald & Gold Islamic Creator Mode Hero Banner */}
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#16834A]">
                <MoonStar className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {uiLang === 'hi'
                    ? 'इस्लामिक क्रिएटर मोड · 10 प्रामाणिक YouTube टूल्स'
                    : 'Islamic Creator Mode · 10 Authentic YouTube Tools'}
                </span>
              </div>

              <h1 className="mt-3 font-display text-2xl sm:text-4xl font-bold leading-tight text-[#111111] text-balance">
                {uiLang === 'hi'
                  ? 'क़ुरआन, सहीह हदीस, सीरत और इस्लामी इतिहास क्रिएटर स्टूडियो'
                  : 'Authentic Islamic YouTube Creator Dashboard'}
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#666666]">
                {uiLang === 'hi'
                  ? 'हिंदी, उर्दू, अंग्रेज़ी और हिंग्लिश में प्रामाणिक क़ुरआन SEO, सहीह बुखारी हदीस स्क्रिप्ट, सीरत-उन-नबी ﷺ, डॉक्यूमेंट्री, नात SEO, जुमा स्पेशल और तैयार 20-सेकंड Animated Islamic Shorts बनाएँ।'
                  : 'Craft dignified Quran SEO, verified Sahih Hadith scripts, Seerat-un-Nabi ﷺ episodes, history documentaries, Naat SEO, Jummah specials, and ready-to-play 20-second Animated Islamic History Shorts.'}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectTool('islamic_shorts')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D62828] px-5 py-2.5 text-xs font-extrabold tracking-wide text-white shadow-sm hover:bg-[#B91C1C] cursor-pointer"
                >
                  <PlaySquare className="h-4 w-4 text-white" />
                  <span>
                    {uiLang === 'hi'
                      ? 'स्टोरी व कोट्स वीडियो बनाएँ'
                      : 'OPEN STORY & QUOTES STUDIO'}
                  </span>
                </button>
                <span className="font-mono-num text-[11px] text-[#16834A]">
                  {uiLang === 'hi'
                    ? 'इस्लामी कहानियाँ व कोट्स · उर्दू वॉइसओवर / शांत संगीत · 9:16 व 16:9 MP4'
                    : 'Stories & Quotes · Urdu Voiceover / Soft Music · 9:16 & 16:9 MP4'}
                </span>
              </div>
            </div>

            {/* Authenticity Charter Strip (Unboxed clean metadata) */}
            <div className="mt-6 border-t border-[#E5E7EB] pt-4">
              <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[#111111]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#16834A]" />
                <div>
                  <span className="font-semibold text-[#16834A]">
                    {uiLang === 'hi' ? 'प्रामाणिकता सिद्धांत: ' : 'Authenticity Standard: '}
                  </span>
                  <span>
                    {uiLang === 'hi'
                      ? 'क़ुरआन की आयत या हदीस कभी गढ़ी नहीं जाती · सहीह बुखारी और अन्य संग्रहों का स्पष्ट अंतर · पैग़म्बरों (عليه السلام / ﷺ) का कोई चित्रण नहीं · असत्यापित ऐतिहासिक रिवायतों पर स्पष्ट चेतावनी।'
                      : 'Never invents Quran verses or Hadith · Strictly distinguishes Sahih al-Bukhari from other collections · Zero visual depictions of Prophets · Unverified historical reports explicitly labeled.'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="relative lg:col-span-5">
            <img
              src="/media/photos/madinah_nabawi_courtyard.jpg"
              alt="Masjid al-Nabawi courtyard in Madinah real photography"
              className="aspect-[16/9] w-full object-cover lg:aspect-auto lg:h-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute bottom-4 inset-x-4 flex items-center justify-between text-xs text-white">
              <span className="font-medium text-white">
                {uiLang === 'hi' ? '4 भाषाएँ: हिंदी · اردو · EN · Hinglish' : '4 Languages: HI · اردو · EN · Hinglish'}
              </span>
              <span className="font-mono-num text-white/90">100% Free Tools</span>
            </div>
          </div>
        </div>
      </section>

      {/* 10 Clickable Islamic Creator Tools Grid */}
      <section>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#111111]">
            {uiLang === 'hi'
              ? '10 इस्लामिक क्रिएटर टूल्स चुनें'
              : 'Select an Islamic Creator Tool (10 Tools)'}
          </h2>
          <span className="text-xs text-[#666666] font-mono-num">
            {activeTool.indexLabel} / 10 · {activeTool.shortName[uiLang]}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ISLAMIC_CREATOR_TOOLS.map((tool) => {
            const Icon = TOOL_ICONS[tool.id];
            const isActive = activeToolId === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => handleSelectTool(tool.id)}
                className={`group flex min-h-[112px] flex-col justify-between rounded-xl border p-4 text-start transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'border-[#16834A] bg-[#ECFDF3] shadow-sm'
                    : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs hover:border-[#16834A]/35 hover:bg-[#F5F5F5]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                      isActive
                        ? 'border-[#16834A]/35 bg-[#ECFDF3] text-[#16834A]'
                        : 'border-[#E5E7EB] bg-[#F5F5F5] text-[#16834A]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span
                    className={`font-mono-num text-xs font-semibold ${
                      isActive ? 'text-[#16834A]' : 'text-[#666666]'
                    }`}
                  >
                    {tool.indexLabel}
                  </span>
                </div>

                <div className="mt-3">
                  <h3
                    className={`text-sm font-bold leading-snug ${
                      isActive ? 'text-[#16834A]' : 'text-[#111111] group-hover:text-[#16834A]'
                    }`}
                  >
                    {tool.name[uiLang]}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#666666]">
                    {tool.tagline[uiLang]}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick-Copy Channel Tags & Hashtags Pack */}
      <section className="rounded-2xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#16834A]">
            <Hash className="h-4 w-4 text-[#16834A]" />
            <span>
              {uiLang === 'hi'
                ? 'आपके चैनल के मुख्य इस्लामिक टैग्स व हैशटैग्स (18 कीवर्ड्स)'
                : 'Your Channel Islamic Tags & Hashtags Pack (18 Keywords)'}
            </span>
            <span className="font-mono-num text-[11px] font-normal text-[#666666]">
              {MY_ISLAMIC_CHANNEL_TAGS.join(', ').length}/500
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                handleCopy('islamic-channel-tags', MY_ISLAMIC_CHANNEL_TAGS.join(', '))
              }
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#16834A]/40 bg-[#FFFFFF] shadow-xs px-3 text-xs font-semibold text-[#111111] hover:border-[#16834A] cursor-pointer"
            >
              {copiedKey === 'islamic-channel-tags' ? (
                <Check className="h-3.5 w-3.5 text-[#16834A]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>
                {copiedKey === 'islamic-channel-tags'
                  ? uiLang === 'hi'
                    ? 'टैग्स कॉपी हुए'
                    : 'Copied Tags'
                  : uiLang === 'hi'
                    ? 'सभी 18 टैग्स कॉपी करें'
                    : 'Copy All 18 Tags'}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  'islamic-channel-hashtags',
                  MY_ISLAMIC_CHANNEL_HASHTAGS.join(' ')
                )
              }
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#16834A]/35 bg-[#ECFDF3] px-3 text-xs font-semibold text-[#16834A] hover:border-[#16834A] cursor-pointer"
            >
              {copiedKey === 'islamic-channel-hashtags' ? (
                <Check className="h-3.5 w-3.5 text-[#16834A]" />
              ) : (
                <Hash className="h-3.5 w-3.5" />
              )}
              <span>
                {copiedKey === 'islamic-channel-hashtags'
                  ? uiLang === 'hi'
                    ? 'हैशटैग्स कॉपी हुए'
                    : 'Copied Hashtags'
                  : uiLang === 'hi'
                    ? 'हैशटैग्स कॉपी करें'
                    : 'Copy Hashtags'}
              </span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {MY_ISLAMIC_CHANNEL_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => {
                setInputText(tag);
                workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-2.5 py-1 text-[11px] font-medium text-[#111111] hover:border-[#16834A]/35 hover:text-[#16834A] cursor-pointer"
            >
              {tag}
            </button>
          ))}
        </div>
      </section>

      {/* Active Tool Workspace */}
      <section
        ref={workspaceRef}
        className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#16834A] font-mono-num">
              <span>Tool {activeTool.indexLabel}</span>
              <span aria-hidden="true">·</span>
              <span>
                {activeTool.supportsFormatToggle
                  ? format === 'shorts'
                    ? 'YouTube Shorts (9:16)'
                    : 'Long Video (16:9)'
                  : activeTool.id === 'hi_ur_converter'
                    ? 'Script Conversion'
                    : '9:16 Shorts & 16:9 Long Video'}
              </span>
            </div>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#111111]">
              {activeTool.name[uiLang]}
            </h2>
            <p className="mt-1 text-sm text-[#666666]">
              {activeTool.tagline[uiLang]}
            </p>
          </div>

          {activeTool.supportsFormatToggle && (
            <div className="inline-flex items-center gap-1 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-1 shrink-0">
              <button
                type="button"
                onClick={() => setFormat('shorts')}
                className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  format === 'shorts'
                    ? 'bg-[#16834A] text-white'
                    : 'text-[#666666] hover:text-[#111111]'
                }`}
              >
                {uiLang === 'hi' ? 'शॉर्ट्स (9:16)' : 'Shorts (9:16)'}
              </button>
              <button
                type="button"
                onClick={() => setFormat('long')}
                className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  format === 'long'
                    ? 'bg-[#16834A] text-white'
                    : 'text-[#666666] hover:text-[#111111]'
                }`}
              >
                {uiLang === 'hi' ? 'लॉन्ग वीडियो (16:9)' : 'Long Video (16:9)'}
              </button>
            </div>
          )}
        </div>

        {/* Tool 07: Dedicated Ready-to-Play Animated Islamic History Shorts Maker */}
        {activeToolId === 'islamic_shorts' ? (
          <div className="mt-6">
            <AnimatedShortsMaker
              uiLang={uiLang}
              initialTopic={inputText}
              initialContentMode={animatedModePrefill}
              onSaveProject={onSaveProject}
            />
          </div>
        ) : (
        <>
        {/* Input Form */}
        <form onSubmit={handleGenerate} className="mt-6 space-y-5">
          {/* Special Conversion Direction Switcher for Tool 9 */}
          {activeToolId === 'hi_ur_converter' ? (
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex flex-1 min-w-[260px] items-center gap-1 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-1">
                <button
                  type="button"
                  onClick={() => setConversionDirection('hi_to_ur')}
                  className={`min-h-[42px] flex-1 rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    conversionDirection === 'hi_to_ur'
                      ? 'bg-[#16834A] text-white'
                      : 'text-[#666666] hover:text-[#111111]'
                  }`}
                >
                  हिंदी → اردو (Hindi to Urdu)
                </button>
                <button
                  type="button"
                  onClick={() => setConversionDirection('ur_to_hi')}
                  className={`min-h-[42px] flex-1 rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    conversionDirection === 'ur_to_hi'
                      ? 'bg-[#16834A] text-white'
                      : 'text-[#666666] hover:text-[#111111]'
                  }`}
                >
                  اردو → हिंदी (Urdu to Hindi)
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  setConversionDirection((prev) =>
                    prev === 'hi_to_ur' ? 'ur_to_hi' : 'hi_to_ur'
                  )
                }
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#ECFDF3] px-4 text-xs font-semibold text-[#16834A] hover:border-[#16834A] cursor-pointer"
              >
                <ArrowLeftRight className="h-4 w-4" />
                <span>{uiLang === 'hi' ? 'दिशा बदलें' : 'Swap'}</span>
              </button>
            </div>
          ) : (
            /* Output Language Selector (Hindi, Urdu, English, Hinglish) */
            <div>
              <span className="mb-2 block text-xs font-medium text-[#666666]">
                {uiLang === 'hi'
                  ? 'आउटपुट भाषा चुनें (4 भाषाएँ)'
                  : 'Output Language (Hindi, Urdu, English, Hinglish)'}
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {OUTPUT_LANGS.map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => setOutputLang(lang.id)}
                    className={`min-h-[42px] rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      outputLang === lang.id
                        ? 'border-[#16834A] bg-[#ECFDF3] text-[#16834A]'
                        : 'border-[#E5E7EB] bg-[#F5F5F5] text-[#666666] hover:border-[#16834A]/35 hover:text-[#111111]'
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Optional Sub-Option Selector */}
          {activeTool.subOptions && activeTool.subOptions.length > 0 && (
            <div>
              <span className="mb-2 block text-xs font-medium text-[#666666]">
                {activeTool.subOptionLabel?.[uiLang]}
              </span>
              <div className="flex flex-wrap gap-2">
                {activeTool.subOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSubOption(opt.value)}
                    className={`min-h-[38px] rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      subOption === opt.value
                        ? 'border-[#16834A] bg-[#ECFDF3] text-[#111111]'
                        : 'border-[#E5E7EB] bg-[#F5F5F5] text-[#666666] hover:text-[#111111]'
                    }`}
                  >
                    {opt.label[uiLang]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Topic / Text Input */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="islamic-tool-input"
                className="text-xs font-semibold text-[#16834A]"
              >
                {activeTool.inputLabel[uiLang]}
              </label>

              {/* Quick Sample Seeds */}
              <div className="flex flex-wrap items-center gap-1.5">
                {activeTool.examples.map((ex, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setInputText(ex.seed);
                      if (activeToolId === 'hi_ur_converter') {
                        setConversionDirection(idx === 0 ? 'hi_to_ur' : 'ur_to_hi');
                      }
                    }}
                    className="rounded-md border border-[#E5E7EB] bg-[#F5F5F5] px-2.5 py-1 text-[11px] font-medium text-[#666666] hover:border-[#16834A]/35 hover:text-[#16834A] cursor-pointer"
                  >
                    {ex.label[uiLang]}
                  </button>
                ))}
              </div>
            </div>

            {activeToolId === 'hi_ur_converter' ? (
              <textarea
                id="islamic-tool-input"
                rows={5}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                dir={conversionDirection === 'ur_to_hi' ? 'rtl' : 'ltr'}
                placeholder={activeTool.placeholder[uiLang]}
                className={`w-full rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 text-sm text-[#111111] placeholder-[#888888] focus:border-[#16834A] focus:outline-none ${
                  conversionDirection === 'ur_to_hi' ? 'font-urdu-output text-base' : ''
                }`}
              />
            ) : (
              <input
                id="islamic-tool-input"
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={activeTool.placeholder[uiLang]}
                className="w-full min-h-[48px] rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] px-4 text-sm text-[#111111] placeholder-[#888888] focus:border-[#16834A] focus:outline-none"
              />
            )}
          </div>

          {/* Primary Submit CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#D62828] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-60 whitespace-nowrap cursor-pointer shadow-xs"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                  <span>
                    {uiLang === 'hi' ? 'प्रामाणिक आउटपुट तैयार हो रहा है...' : 'Generating Authentic Output...'}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-white" />
                  <span>
                    {activeToolId === 'hi_ur_converter'
                      ? uiLang === 'hi'
                        ? 'टेक्स्ट कन्वर्ट करें'
                        : 'Convert Content'
                      : uiLang === 'hi'
                        ? 'जनरेट करें'
                        : 'Generate Authentic Content'}
                  </span>
                </>
              )}
            </button>

            <span className="text-xs text-[#666666]">
              {uiLang === 'hi'
                ? 'संदर्भ जांचें · कोई गढ़ी हुई आयत या हदीस नहीं'
                : 'Verified reference format · Zero invented Quran/Hadith'}
            </span>
          </div>
        </form>

        {/* Error Banner */}
        {error && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D62828]" />
            <span>{error}</span>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && (
          <div className="mt-6 space-y-4 animate-pulse">
            <div className="h-6 w-2/3 rounded-lg bg-[#E5E7EB]" />
            <div className="h-28 w-full rounded-xl bg-[#E5E7EB]" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="h-24 rounded-xl bg-[#E5E7EB]" />
              <div className="h-24 rounded-xl bg-[#E5E7EB]" />
            </div>
          </div>
        )}

        {/* Live Free Islamic HD Thumbnail Studio directly available for Tool 8 */}
        {activeToolId === 'islamic_thumbnail' && (
          <div className="mt-7 border-t border-[#E5E7EB] pt-6">
            <IslamicThumbnailCanvas
              uiLang={uiLang}
              format={format}
              concept={result?.toolId === 'islamic_thumbnail' ? result.thumbnailConcept : null}
              suggestedTexts={
                result?.toolId === 'islamic_thumbnail' ? result.thumbnailTexts : []
              }
              arabicMotif={
                result?.toolId === 'islamic_thumbnail' ? result.arabicNote : ''
              }
            />
          </div>
        )}

        {/* Empty State (for tools 1–7, 9–10 when no result yet) */}
        {!loading && !result && activeToolId !== 'islamic_thumbnail' && (
          <div className="mt-6 rounded-xl border border-dashed border-[#E5E7EB] bg-[#F5F5F5] p-6 text-center">
            <p className="text-sm font-medium text-[#111111]">
              {uiLang === 'hi'
                ? 'ऊपर विषय लिखें या किसी उदाहरण पर क्लिक करके "जनरेट करें" दबाएँ।'
                : 'Enter a topic above or click a sample prompt, then press Generate.'}
            </p>
            <p className="mt-1.5 text-xs text-[#666666]">
              {uiLang === 'hi'
                ? 'सभी आउटपुट कॉपी, व्हाट्सएप शेयर और लोकल प्रोजेक्ट सेव के लिए तैयार मिलेंगे।'
                : 'Every generated output includes source classification, copy buttons, WhatsApp share, and local Save Project.'}
            </p>
          </div>
        )}

        {/* Populated Structured Results */}
        {!loading && result && (
          <div className="mt-7 space-y-6 border-t border-[#E5E7EB] pt-6">
            {result.demoMode && result.demoNotice && (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 text-xs leading-relaxed text-[#16834A]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#16834A]" />
                <span>{result.demoNotice}</span>
              </div>
            )}

            {/* Result Header + Copy / Share / Save Actions */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#16834A]">
                  {activeTool.name[uiLang]}
                </div>
                <h3
                  dir={isOutputRtl ? 'rtl' : 'ltr'}
                  className={`mt-1 font-display text-lg sm:text-xl font-bold text-[#111111] ${
                    isOutputRtl ? 'font-urdu-output' : ''
                  }`}
                >
                  {result.headline}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy('all', buildFullTextSummary(result))}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3.5 text-xs font-semibold text-[#111111] hover:border-[#16834A] cursor-pointer"
                >
                  {copiedKey === 'all' ? (
                    <Check className="h-3.5 w-3.5 text-[#16834A]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {copiedKey === 'all'
                      ? uiLang === 'hi'
                        ? 'कॉपी हो गया'
                        : 'Copied'
                      : uiLang === 'hi'
                        ? 'सब कॉपी करें'
                        : 'Copy All'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const status = await shareContent(
                      result.headline,
                      result.whatsappShareText || buildFullTextSummary(result)
                    );
                    if (status === 'copied') {
                      setCopiedKey('share');
                      setTimeout(() => setCopiedKey(null), 1800);
                    }
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3.5 text-xs font-semibold text-[#111111] hover:border-[#16834A] cursor-pointer"
                >
                  {copiedKey === 'share' ? (
                    <Check className="h-3.5 w-3.5 text-[#16834A]" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {copiedKey === 'share'
                      ? uiLang === 'hi'
                        ? 'कॉपी हो गया'
                        : 'Copied'
                      : uiLang === 'hi'
                        ? 'शेयर'
                        : 'Share'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#D62828] px-4 text-xs font-bold text-white hover:bg-[#B91C1C] cursor-pointer"
                >
                  {savedNotice ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Bookmark className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {savedNotice
                      ? uiLang === 'hi'
                        ? 'प्रोजेक्ट सेव हो गया'
                        : 'Saved Locally'
                      : uiLang === 'hi'
                        ? 'प्रोजेक्ट सेव करें'
                        : 'Save Project'}
                  </span>
                </button>
              </div>
            </div>

            {/* Source Verification & Authenticity Panel */}
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#16834A]">
                <ShieldCheck className="h-4 w-4 text-[#16834A]" />
                <span>
                  {uiLang === 'hi'
                    ? 'स्रोत वर्गीकरण और प्रामाणिकता नोट'
                    : 'Source Classification & Authenticity Verification'}
                </span>
              </div>

              {result.sourceClassification && (
                <p className="text-xs leading-relaxed text-[#111111]">
                  {result.sourceClassification}
                </p>
              )}

              {result.references.length > 0 && (
                <div className="divide-y divide-[#E5E7EB] pt-1">
                  {result.references.map((ref, idx) => (
                    <div key={idx} className="py-2.5 first:pt-1 last:pb-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span
                          className={`font-bold ${
                            ref.sourceType === 'Sahih al-Bukhari' ||
                            ref.sourceType === 'Quran'
                              ? 'text-[#16834A]'
                              : ref.sourceType === 'Verification Required'
                                ? 'text-amber-800'
                                : 'text-[#16834A]'
                          }`}
                        >
                          {ref.sourceType}
                        </span>
                        <span aria-hidden="true" className="text-[#666666]">·</span>
                        <span className="font-semibold text-[#111111]">{ref.citation}</span>
                        <span aria-hidden="true" className="text-[#666666]">·</span>
                        <span className="text-[#666666]">{ref.authenticityLabel}</span>
                      </div>
                      {ref.notes && (
                        <p className="mt-1 text-xs text-[#666666]">{ref.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {result.unverifiedWarning && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-[#FFFBEB] p-3 text-xs leading-relaxed text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>{result.unverifiedWarning}</span>
                </div>
              )}
            </div>

            {/* 3-4 Page 9:16 Vertical Shorts Workflow (Tool 07) */}
            {result.shortsPages && result.shortsPages.length > 0 && (
              <div className="rounded-xl border border-[#16834A]/35 bg-[#F5F5F5] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#16834A]">
                      <PlaySquare className="h-4 w-4 text-[#16834A]" />
                      <span>
                        {uiLang === 'hi'
                          ? `${result.shortsPages.length}-पेज वर्टिकल शॉर्ट्स वर्कफ़्लो (9:16)`
                          : `${result.shortsPages.length}-Page Vertical Shorts Workflow (9:16)`}
                      </span>
                      <span className="rounded-md border border-[#16834A]/35 bg-[#FFFFFF] shadow-xs px-2 py-0.5 font-mono-num text-[11px] text-[#16834A]">
                        9:16
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#666666]">
                      {uiLang === 'hi'
                        ? 'हर पेज के लिए अलग 9:16 गैर-चित्रात्मक इमेज प्रॉम्प्ट, वॉयसओवर और कैप्शन तैयार हैं।'
                        : 'Each page includes its own narration, 9:16 vertical caption, and separate non-figurative image prompt.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        'all_page_prompts',
                        result.shortsPages!
                          .map((p) => `Page ${p.pageNumber} (${p.duration} · ${p.aspectRatio}):\n${p.imagePrompt}`)
                          .join('\n\n')
                      )
                    }
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#16834A]/35 bg-[#FFFFFF] shadow-xs px-3 text-xs font-semibold text-[#16834A] hover:border-[#16834A] cursor-pointer"
                  >
                    {copiedKey === 'all_page_prompts' ? (
                      <Check className="h-3.5 w-3.5 text-[#16834A]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {copiedKey === 'all_page_prompts'
                        ? uiLang === 'hi'
                          ? 'सभी प्रॉम्प्ट कॉपी हुए'
                          : 'Copied All Prompts'
                        : uiLang === 'hi'
                          ? 'सभी 9:16 इमेज प्रॉम्प्ट कॉपी करें'
                          : 'Copy All 9:16 Image Prompts'}
                    </span>
                  </button>
                </div>

                {/* Page Filter Tabs */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedShortsPage('all')}
                    className={`min-h-[34px] rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                      selectedShortsPage === 'all'
                        ? 'border-[#16834A] bg-[#ECFDF3] text-[#16834A]'
                        : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666] hover:text-[#111111]'
                    }`}
                  >
                    {uiLang === 'hi'
                      ? `सभी ${result.shortsPages.length} पेज`
                      : `All ${result.shortsPages.length} Pages`}
                  </button>
                  {result.shortsPages.map((page) => (
                    <button
                      key={page.pageNumber}
                      type="button"
                      onClick={() => setSelectedShortsPage(page.pageNumber)}
                      className={`min-h-[34px] rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                        selectedShortsPage === page.pageNumber
                          ? 'border-[#16834A] bg-[#ECFDF3] text-[#111111]'
                          : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666] hover:text-[#111111]'
                      }`}
                    >
                      {uiLang === 'hi' ? `पेज ${page.pageNumber}` : `Page ${page.pageNumber}`}
                      {page.duration ? ` · ${page.duration}` : ''}
                    </button>
                  ))}
                </div>

                {/* Page Cards Grid */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {result.shortsPages
                    .filter(
                      (page) =>
                        selectedShortsPage === 'all' ||
                        selectedShortsPage === page.pageNumber
                    )
                    .map((page) => (
                      <div
                        key={page.pageNumber}
                        className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-4 space-y-3"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2 border-b border-[#E5E7EB] pb-2.5">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num text-[#16834A]">
                                <span>PAGE 0{page.pageNumber}</span>
                                <span aria-hidden="true">·</span>
                                <span>{page.duration}</span>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#16834A]">{page.aspectRatio}</span>
                              </div>
                              <h5
                                dir={isOutputRtl ? 'rtl' : 'ltr'}
                                className={`mt-1 text-sm font-bold text-[#111111] ${
                                  isOutputRtl ? 'font-urdu-output text-base' : ''
                                }`}
                              >
                                {page.pageTitle}
                              </h5>
                            </div>
                          </div>

                          {/* Narration */}
                          <div>
                            <div className="mb-1 flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-[#666666]">
                                {uiLang === 'hi' ? 'वॉयसओवर स्क्रिप्ट' : 'Voiceover Narration'}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(`sp_nar_${page.pageNumber}`, page.narration)
                                }
                                className="text-[11px] font-medium text-[#16834A] hover:text-[#16834A] cursor-pointer"
                              >
                                {copiedKey === `sp_nar_${page.pageNumber}` ? 'Copied' : 'Copy'}
                              </button>
                            </div>
                            <p
                              dir={isOutputRtl ? 'rtl' : 'ltr'}
                              className={`text-xs leading-relaxed text-[#111111] ${
                                isOutputRtl ? 'font-urdu-output text-sm leading-loose' : ''
                              }`}
                            >
                              {page.narration}
                            </p>
                          </div>

                          {/* On-Screen Caption */}
                          <div className="rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3 py-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-semibold uppercase tracking-wide text-[#16834A]">
                                {uiLang === 'hi' ? '9:16 स्क्रीन कैप्शन' : '9:16 On-Screen Caption'}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(`sp_cap_${page.pageNumber}`, page.onScreenText)
                                }
                                className="text-[11px] text-[#666666] hover:text-[#111111] cursor-pointer"
                              >
                                {copiedKey === `sp_cap_${page.pageNumber}` ? 'Copied' : 'Copy'}
                              </button>
                            </div>
                            <p
                              dir={isOutputRtl ? 'rtl' : 'ltr'}
                              className={`mt-1 text-xs font-bold text-[#16834A] ${
                                isOutputRtl ? 'font-urdu-output text-sm' : ''
                              }`}
                            >
                              {page.onScreenText}
                            </p>
                          </div>
                        </div>

                        {/* Separate 9:16 Image Prompt for this Page */}
                        <div className="rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] p-3">
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#16834A]">
                              <ImageIcon className="h-3.5 w-3.5" />
                              <span>
                                {uiLang === 'hi'
                                  ? `पेज ${page.pageNumber} — अलग 9:16 इमेज प्रॉम्प्ट`
                                  : `Page ${page.pageNumber} — Separate 9:16 Image Prompt`}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(`sp_img_${page.pageNumber}`, page.imagePrompt)
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] px-2 py-0.5 text-[11px] font-medium text-[#111111] hover:border-[#16834A] cursor-pointer"
                            >
                              {copiedKey === `sp_img_${page.pageNumber}` ? (
                                <Check className="h-3 w-3 text-[#16834A]" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              <span>
                                {copiedKey === `sp_img_${page.pageNumber}` ? 'Copied' : 'Copy'}
                              </span>
                            </button>
                          </div>
                          <p className="text-xs leading-relaxed text-[#111111]">
                            {page.imagePrompt}
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Primary Output Block (Script / Documentary / Converted Text) */}
            {result.primaryContent && (
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-[#16834A]">
                    {activeToolId === 'hi_ur_converter'
                      ? conversionDirection === 'hi_to_ur'
                        ? uiLang === 'hi'
                          ? 'रूपांतरित उर्दू टेक्स्ट (اردو)'
                          : 'Converted Urdu Content (اردو)'
                        : uiLang === 'hi'
                          ? 'रूपांतरित हिंदी टेक्स्ट (हिंदी)'
                          : 'Converted Hindi Content (हिंदी)'
                      : uiLang === 'hi'
                        ? 'मुख्य स्क्रिप्ट / क्रिएटर कंटेंट'
                        : 'Primary Script / Creator Output'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => handleCopy('primary', result.primaryContent)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-3 text-xs font-medium text-[#111111] hover:border-[#16834A] cursor-pointer"
                  >
                    {copiedKey === 'primary' ? (
                      <Check className="h-3.5 w-3.5 text-[#16834A]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedKey === 'primary' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <div
                  dir={isOutputRtl ? 'rtl' : 'ltr'}
                  className={`whitespace-pre-wrap text-sm leading-relaxed text-[#111111] ${
                    isOutputRtl ? 'font-urdu-output text-base leading-loose' : ''
                  }`}
                >
                  {result.primaryContent}
                </div>

                {result.arabicNote && (
                  <div className="mt-4 border-t border-[#E5E7EB] pt-3">
                    <div className="text-[11px] font-semibold text-[#16834A]">
                      {uiLang === 'hi'
                        ? 'अरबी / मुसहफ़ व संदर्भ सत्यापन नोट'
                        : 'Arabic / Mushaf Verification Note'}
                    </div>
                    <p
                      dir="auto"
                      className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[#111111]"
                    >
                      {result.arabicNote}
                    </p>
                  </div>
                )}

                {result.transliterationGuide && (
                  <div className="mt-4 border-t border-[#E5E7EB] pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#16834A]">
                        {uiLang === 'hi'
                          ? 'उच्चारण व वॉयसओवर गाइड (Pronunciation)'
                          : 'Voiceover Pronunciation & Transliteration Guide'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy('translit', result.transliterationGuide)
                        }
                        className="text-xs text-[#666666] hover:text-[#111111] cursor-pointer"
                      >
                        {copiedKey === 'translit' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-[#666666]">
                      {result.transliterationGuide}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Video Titles List */}
            {result.titles.length > 0 && (
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-[#16834A]">
                    {uiLang === 'hi'
                      ? `YouTube वीडियो टाइटल (${result.titles.length})`
                      : `YouTube Video Titles (${result.titles.length})`}
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        'all_titles',
                        result.titles.map((t) => t.title).join('\n')
                      )
                    }
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-3 text-xs font-medium text-[#111111] hover:border-[#16834A] cursor-pointer"
                  >
                    {copiedKey === 'all_titles' ? (
                      <Check className="h-3.5 w-3.5 text-[#16834A]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{uiLang === 'hi' ? 'सभी कॉपी' : 'Copy All'}</span>
                  </button>
                </div>

                <div className="divide-y divide-[#E5E7EB]">
                  {result.titles.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-0"
                    >
                      <div className="min-w-0 flex-1">
                        <p
                          dir={isOutputRtl ? 'rtl' : 'ltr'}
                          className={`text-sm font-semibold text-[#111111] ${
                            isOutputRtl ? 'font-urdu-output text-base' : ''
                          }`}
                        >
                          {item.title}
                        </p>
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-[#666666]">
                          <span>{item.angle}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">
                            {item.title.length} chars
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(`title_${idx}`, item.title)}
                        aria-label="Copy title"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#666666] hover:border-[#16834A] hover:text-[#111111] cursor-pointer"
                      >
                        {copiedKey === `title_${idx}` ? (
                          <Check className="h-4 w-4 text-[#16834A]" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SEO Description + Hashtags + Tags */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {result.description && (
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-[#16834A]">
                      {uiLang === 'hi' ? 'SEO डिस्क्रिप्शन' : 'SEO Video Description'}
                    </h4>
                    <button
                      type="button"
                      onClick={() => handleCopy('desc', result.description)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-3 text-xs font-medium text-[#111111] hover:border-[#16834A] cursor-pointer"
                    >
                      {copiedKey === 'desc' ? (
                        <Check className="h-3.5 w-3.5 text-[#16834A]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedKey === 'desc' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <p
                    dir={isOutputRtl ? 'rtl' : 'ltr'}
                    className={`whitespace-pre-wrap text-xs leading-relaxed text-[#111111] ${
                      isOutputRtl ? 'font-urdu-output text-sm leading-loose' : ''
                    }`}
                  >
                    {result.description}
                  </p>
                </div>
              )}

              <div className="space-y-5">
                {result.hashtags.length > 0 && (
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 sm:p-5">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-[#16834A]">
                        {uiLang === 'hi'
                          ? `हैशटैग्स (${result.hashtags.length})`
                          : `Hashtags (${result.hashtags.length})`}
                      </h4>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy('hashtags', result.hashtags.join(' '))
                        }
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-3 text-xs font-medium text-[#111111] hover:border-[#16834A] cursor-pointer"
                      >
                        {copiedKey === 'hashtags' ? (
                          <Check className="h-3.5 w-3.5 text-[#16834A]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedKey === 'hashtags' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-[#16834A]">
                      {result.hashtags.join(' ')}
                    </p>
                  </div>
                )}

                {result.tags.length > 0 && (
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 sm:p-5">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold text-[#16834A]">
                          {uiLang === 'hi' ? 'YouTube टैग्स' : 'YouTube Tags'}
                        </h4>
                        <span className="font-mono-num text-[11px] text-[#666666]">
                          {tagsJoined.length} / 500
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('tags', tagsJoined)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-3 text-xs font-medium text-[#111111] hover:border-[#16834A] cursor-pointer"
                      >
                        {copiedKey === 'tags' ? (
                          <Check className="h-3.5 w-3.5 text-[#16834A]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedKey === 'tags' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-[#111111]">
                      {tagsJoined}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Non-Figurative Scene Prompts */}
            {result.scenePrompts.length > 0 && (
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-[#16834A]">
                    {uiLang === 'hi'
                      ? 'सम्मानजनक गैर-चित्रात्मक सीन प्रॉम्प्ट्स (B-Roll)'
                      : 'Respectful Non-Figurative Scene Prompts (B-Roll)'}
                  </h4>
                  <span className="text-[11px] text-[#666666]">
                    {uiLang === 'hi'
                      ? 'कोई पैग़म्बर या मानवीय चित्रण नहीं'
                      : 'Strictly architecture, calligraphy & landscapes'}
                  </span>
                </div>

                <div className="divide-y divide-[#E5E7EB]">
                  {result.scenePrompts.map((scene, idx) => (
                    <div key={idx} className="py-3 first:pt-1 last:pb-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span className="font-mono-num font-bold text-[#16834A]">
                          {scene.timestamp}
                        </span>
                        <span aria-hidden="true" className="text-[#666666]">·</span>
                        <span className="text-[#666666]">{scene.cameraCue}</span>
                        <span aria-hidden="true" className="text-[#666666]">·</span>
                        <span className="text-[#16834A]">{scene.audioCue}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#111111]">
                        {scene.visualPrompt}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Thumbnail Text Hooks + Practical Creator Tips */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {result.thumbnailTexts.length > 0 && (
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-[#16834A]">
                      {uiLang === 'hi' ? 'थंबनेल टेक्स्ट सुझाव' : 'Thumbnail Text Suggestions'}
                    </h4>
                    {activeToolId !== 'islamic_thumbnail' && (
                      <button
                        type="button"
                        onClick={() => handleSelectTool('islamic_thumbnail')}
                        className="text-xs font-semibold text-[#16834A] hover:text-[#16834A] cursor-pointer"
                      >
                        {uiLang === 'hi' ? 'थंबनेल मेकर खोलें →' : 'Open Thumbnail Maker →'}
                      </button>
                    )}
                  </div>
                  <div className="space-y-2">
                    {result.thumbnailTexts.map((txt, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-3 py-2"
                      >
                        <span
                          dir={isOutputRtl ? 'rtl' : 'ltr'}
                          className={`text-xs font-semibold text-[#111111] ${
                            isOutputRtl ? 'font-urdu-output text-sm' : ''
                          }`}
                        >
                          {txt}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(`thumb_${idx}`, txt)}
                          className="text-xs text-[#666666] hover:text-[#111111] cursor-pointer shrink-0"
                        >
                          {copiedKey === `thumb_${idx}` ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {result.practicalTips.length > 0 && (
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 sm:p-5">
                  <h4 className="mb-3 text-xs font-bold text-[#16834A]">
                    {uiLang === 'hi'
                      ? 'एडिटिंग, प्रस्तुति व SEO टिप्स'
                      : 'Presentation, Editing & SEO Tips'}
                  </h4>
                  <ul className="space-y-2 text-xs leading-relaxed text-[#111111]">
                    {result.practicalTips.map((tip, idx) => (
                      <li key={idx} className="flex gap-2">
                        <span className="font-mono-num text-[#16834A]">
                          0{idx + 1}.
                        </span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
        </>
        )}
      </section>
    </div>
  );
};
