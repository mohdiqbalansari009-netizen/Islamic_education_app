import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Film,
  Flame,
  FolderOpen,
  Image as ImageIcon,
  MoonStar,
  PlaySquare,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { STUDIO_COPY, TRENDING_CREATOR_IDEAS } from '../data/studioCopy';
import {
  SavedProject,
  StudioPage,
  StudioPrefill,
  UILanguage,
} from '../types';
import { copyText } from '../utils/studioShare';
import { StudioPWAInstallButton } from './StudioPWAControls';

interface HomeDashboardPageProps {
  uiLang: UILanguage;
  onToggleUiLang: (next: UILanguage) => void;
  projects: SavedProject[];
  onDeleteProject: (id: string) => void;
  onNavigate: (page: StudioPage, prefill?: StudioPrefill) => void;
}

export const HomeDashboardPage: React.FC<HomeDashboardPageProps> = ({
  uiLang,
  onToggleUiLang,
  projects,
  onDeleteProject,
  onNavigate,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);

  const handleCopyProject = async (proj: SavedProject) => {
    const ok = await copyText(proj.fullText);
    if (ok) {
      setCopiedId(proj.id);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const quickCards = [
    {
      page: 'seo' as StudioPage,
      title: STUDIO_COPY.navFull.seo[uiLang],
      desc:
        uiLang === 'hi'
          ? 'वायरल टाइटल, SEO डिस्क्रिप्शन, हैशटैग और टैग्स (4 भाषाओं में)'
          : 'Viral-style titles, SEO descriptions, hashtags & tags in 4 languages',
      icon: Search,
      accent: 'text-[#E11D48]',
    },
    {
      page: 'content' as StudioPage,
      title: STUDIO_COPY.navFull.content[uiLang],
      desc:
        uiLang === 'hi'
          ? 'वीडियो स्क्रिप्ट, इस्लामी कहानियाँ, सीन प्रॉम्प्ट्स व एडिटिंग टिप्स'
          : 'AI video scripts, Islamic stories, scene prompts & editing tips',
      icon: Sparkles,
      accent: 'text-[#D4AF37]',
    },
    {
      page: 'content' as StudioPage,
      prefill: { contentMode: 'thumbnail_kit' as const, format: 'long' as const },
      title: uiLang === 'hi' ? 'HD थंबनेल स्टूडियो' : 'HD Thumbnail Studio',
      desc:
        uiLang === 'hi'
          ? 'थंबनेल टेक्स्ट सुझाव + मुफ़्त 1280×720 PNG इमेज जनरेटर'
          : 'High-CTR thumbnail text hooks + free 1280×720 PNG image generator',
      icon: ImageIcon,
      accent: 'text-white',
    },
    {
      page: 'growth' as StudioPage,
      title: STUDIO_COPY.navFull.growth[uiLang],
      desc:
        uiLang === 'hi'
          ? 'चैनल URL विश्लेषण, नए वीडियो आइडियाज़ और साप्ताहिक अपलोड प्लान'
          : 'Channel URL audit, competitor gaps, video ideas & upload calendar',
      icon: TrendingUp,
      accent: 'text-[#E11D48]',
    },
  ];

  return (
    <div className="space-y-8 pb-8">
      {/* Welcome Creator Hero Banner */}
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#121216]">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold tracking-wider text-[#D4AF37]">
                  {STUDIO_COPY.home.kicker[uiLang]}
                </span>

                {/* Home Language Toggle */}
                <div className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#09090B] p-1">
                  <button
                    type="button"
                    onClick={() => onToggleUiLang('en')}
                    className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer ${
                      uiLang === 'en'
                        ? 'bg-[#E11D48] text-white'
                        : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleUiLang('hi')}
                    className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer ${
                      uiLang === 'hi'
                        ? 'bg-[#E11D48] text-white'
                        : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    हिंदी
                  </button>
                </div>
              </div>

              <h1 className="mt-4 font-display text-2xl sm:text-4xl font-bold leading-tight text-white text-balance">
                {STUDIO_COPY.home.title[uiLang]}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#A1A1AA]">
                {STUDIO_COPY.home.subtitle[uiLang]}
              </p>
            </div>

            {/* Shorts & Long Video Direct Launch CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('seo', { format: 'shorts' })}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F43F5E] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PlaySquare className="h-4 w-4" />
                <span>
                  {uiLang === 'hi' ? 'शॉर्ट्स पैक बनाएँ' : 'Create Shorts Pack'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('content', { format: 'long', contentMode: 'script' })}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-[#1A1A20] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#D4AF37]/50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Film className="h-4 w-4 text-[#D4AF37]" />
                <span>
                  {uiLang === 'hi' ? 'लॉन्ग वीडियो स्क्रिप्ट' : 'Long Video Script'}
                </span>
              </button>

              <StudioPWAInstallButton uiLang={uiLang} />
            </div>
          </div>

          <div className="relative lg:col-span-5">
            <img
              src="/src/assets/images/studio_hero_backdrop_1797163742533.jpg"
              alt="Modern dark YouTube creator broadcast studio"
              referrerPolicy="no-referrer"
              className="aspect-[16/9] w-full object-cover lg:aspect-auto lg:h-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-[#09090B]/25 to-transparent" />
            <div className="absolute bottom-4 inset-x-4 flex items-center justify-between text-xs text-[#D4D4D8]">
              <span className="font-medium text-white">
                {uiLang === 'hi' ? '4 क्रिएटर स्टूडियो टूल्स' : '4 Integrated Creator Studios'}
              </span>
              <span className="font-mono-num text-[#D4AF37]">
                {projects.length} {uiLang === 'hi' ? 'सेव्ड प्रोजेक्ट्स' : 'Saved Projects'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Access Studio Cards */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">
            {STUDIO_COPY.home.quickAccess[uiLang]}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickCards.map((card, i) => {
            const Icon = card.icon;
            return (
              <button
                key={i}
                type="button"
                onClick={() => onNavigate(card.page, card.prefill)}
                className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#121216] p-5 text-start transition-all duration-150 hover:-translate-y-0.5 hover:border-[#E11D48]/50 hover:bg-[#17171C] cursor-pointer"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#09090B]">
                    <Icon className={`h-5 w-5 ${card.accent}`} />
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-white group-hover:text-[#F43F5E] transition-colors">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                    {card.desc}
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37]">
                  <span>{uiLang === 'hi' ? 'खोलें' : 'Open Studio'}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Special Section Spotlight: ISLAMIC CREATOR MODE (Emerald Green, Gold & Dark Theme) */}
      <section className="overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-[#071B14]">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-7 lg:col-span-8">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#D4AF37]">
                <MoonStar className="h-4 w-4 shrink-0" />
                <span>
                  {uiLang === 'hi'
                    ? 'विशेष सेक्शन · पन्ना हरा व सुनहरा क्रिएटर सूट'
                    : 'Special Section · 10 Authentic Islamic YouTube Tools'}
                </span>
              </div>

              <h2 className="mt-2.5 font-display text-xl sm:text-2xl font-bold text-[#F8FAF9] text-balance">
                ISLAMIC CREATOR MODE
              </h2>

              <p className="mt-2 max-w-2xl text-xs sm:text-sm leading-relaxed text-[#A7C4B8]">
                {uiLang === 'hi'
                  ? 'क़ुरआन SEO, सहीह हदीस स्क्रिप्ट, इस्लामी इतिहास डॉक्यूमेंट्री, सीरत-उन-नबी ﷺ, नात/नशीद SEO, जुमा स्पेशल, शॉर्ट्स स्क्रिप्ट, मुफ़्त HD थंबनेल और हिंदी ↔ उर्दू कन्वर्टर — पूर्ण प्रामाणिकता के साथ।'
                  : 'Quran Video SEO, Sahih Hadith scripts, Islamic History documentaries, Seerat-un-Nabi ﷺ studio, Naat SEO, Jummah specials, Shorts scripts, free HD thumbnails & Hindi ↔ Urdu conversion.'}
              </p>

              {/* Quick 1-Click Launch Buttons to Top Islamic Tools */}
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {[
                  {
                    id: 'quran_seo' as const,
                    label: uiLang === 'hi' ? 'क़ुरआन SEO' : 'Quran SEO',
                  },
                  {
                    id: 'sahih_hadith' as const,
                    label: uiLang === 'hi' ? 'सहीह हदीस' : 'Sahih Hadith',
                  },
                  {
                    id: 'seerat_studio' as const,
                    label: uiLang === 'hi' ? 'सीरत-उन-नबी ﷺ' : 'Seerat-un-Nabi ﷺ',
                  },
                  {
                    id: 'jummah_special' as const,
                    label: uiLang === 'hi' ? 'जुमा स्पेशल' : 'Jummah Special',
                  },
                  {
                    id: 'islamic_thumbnail' as const,
                    label: uiLang === 'hi' ? 'इस्लामिक थंबनेल' : 'Islamic Thumbnail',
                  },
                  {
                    id: 'hi_ur_converter' as const,
                    label: uiLang === 'hi' ? 'हिंदी ↔ उर्दू' : 'Hindi ↔ Urdu',
                  },
                ].map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() =>
                      onNavigate('islamic', { islamicTool: tool.id })
                    }
                    className="flex min-h-[40px] items-center justify-between gap-2 rounded-lg border border-[#10B981]/25 bg-[#04140E] px-3 py-2 text-xs font-semibold text-[#D1FAE5] transition-colors hover:border-[#D4AF37] hover:text-[#F3D88B] cursor-pointer"
                  >
                    <span className="truncate">{tool.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#D4AF37]/20 pt-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('islamic', { islamicTool: 'islamic_shorts' })}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-[#04140E] transition-colors hover:bg-[#E8CC75] whitespace-nowrap cursor-pointer"
                >
                  <Film className="h-4 w-4" />
                  <span>
                    {uiLang === 'hi'
                      ? 'एनिमेटेड स्टोरी मोड (4–30 सीन)'
                      : 'Animated Story Mode (4–30 Scenes)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('islamic')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#059669] px-5 py-2.5 text-xs sm:text-sm font-bold text-white transition-colors hover:bg-[#10B981] whitespace-nowrap cursor-pointer"
                >
                  <span>
                    {uiLang === 'hi'
                      ? 'सभी 10 इस्लामिक टूल्स'
                      : 'All 10 Islamic Tools'}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#F3D88B]" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-[#9CC0B0]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37] shrink-0" />
                <span>
                  {uiLang === 'hi'
                    ? 'सहीह बुखारी व क़ुरआन संदर्भ · गैर-चित्रात्मक'
                    : 'Verified Bukhari & Quran references · Non-figurative'}
                </span>
              </div>
            </div>
          </div>

          <div className="relative lg:col-span-4">
            <img
              src="/src/assets/images/islamic_creator_hero_1797164343058.jpg"
              alt="Emerald and gold Islamic architectural archway for Islamic Creator Mode"
              referrerPolicy="no-referrer"
              className="aspect-[16/9] w-full object-cover lg:aspect-auto lg:h-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#04110D]/85 via-transparent to-transparent" />
            <div className="absolute bottom-3 inset-x-4 flex items-center justify-between text-xs text-[#F3D88B] font-mono-num">
              <span>10 Islamic Tools</span>
              <span>HI · اردو · EN</span>
            </div>
          </div>
        </div>
      </section>

      {/* Shorts & Long Video Quick Shortcuts */}
      <section className="rounded-2xl border border-white/10 bg-[#121216] p-5 sm:p-6">
        <h2 className="font-display text-base font-bold text-white">
          {STUDIO_COPY.home.shortcutsTitle[uiLang]}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: uiLang === 'hi' ? 'शॉर्ट्स SEO पैक' : 'Shorts SEO Pack',
              meta: '9:16 · <60s',
              action: () => onNavigate('seo', { format: 'shorts' }),
            },
            {
              label: uiLang === 'hi' ? 'लॉन्ग वीडियो SEO' : 'Long Video SEO',
              meta: '16:9 · Search & Browse',
              action: () => onNavigate('seo', { format: 'long' }),
            },
            {
              label: uiLang === 'hi' ? 'इस्लामी इतिहास शॉर्ट्स' : 'Islamic History Shorts',
              meta: 'Authentic Story · 60s',
              action: () =>
                onNavigate('content', { format: 'shorts', contentMode: 'islamic_story' }),
            },
            {
              label: uiLang === 'hi' ? 'सीन प्रॉम्प्ट्स (B-Roll)' : 'Video Scene Prompts',
              meta: 'Shot-by-shot Storyboard',
              action: () =>
                onNavigate('content', { format: 'long', contentMode: 'scene_prompts' }),
            },
          ].map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={item.action}
              className="flex min-h-[56px] items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#09090B] px-4 py-3 text-start transition-colors hover:border-[#D4AF37]/50 cursor-pointer"
            >
              <div>
                <div className="text-sm font-semibold text-white">{item.label}</div>
                <div className="mt-0.5 text-xs text-[#A1A1AA] font-mono-num">{item.meta}</div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#E11D48]" />
            </button>
          ))}
        </div>
      </section>

      {/* Two-Column Lower Workspace: Trending Content Ideas + Recent Local Projects */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Trending Content Ideas */}
        <section className="rounded-2xl border border-white/10 bg-[#121216] p-5 sm:p-6 lg:col-span-7">
          <div className="mb-4 flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#E11D48]" />
            <h2 className="font-display text-base font-bold text-white">
              {STUDIO_COPY.home.trendingTitle[uiLang]}
            </h2>
          </div>

          <div className="divide-y divide-white/10">
            {TRENDING_CREATOR_IDEAS.map((idea) => (
              <div key={idea.id} className="py-4 first:pt-1 last:pb-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#A1A1AA]">
                  <span className="font-semibold text-[#D4AF37]">
                    {idea.niche[uiLang]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num uppercase text-[#E11D48]">
                    {idea.format === 'shorts' ? 'SHORTS' : 'LONG VIDEO'}
                  </span>
                </div>
                <h3 className="mt-1.5 text-sm font-semibold text-white">
                  {idea.title[uiLang]}
                </h3>
                <p className="mt-1 text-xs text-[#A1A1AA]">{idea.hook[uiLang]}</p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('seo', {
                        topic: idea.topicSeed,
                        format: idea.format,
                      })
                    }
                    className="min-h-[34px] rounded-md border border-white/10 bg-[#09090B] px-3 py-1 text-xs font-medium text-white hover:border-[#E11D48] cursor-pointer"
                  >
                    {uiLang === 'hi' ? 'SEO बनाएँ' : 'Generate SEO'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('content', {
                        topic: idea.topicSeed,
                        format: idea.format,
                        contentMode: idea.recommendedContentMode,
                      })
                    }
                    className="min-h-[34px] rounded-md border border-white/10 bg-[#09090B] px-3 py-1 text-xs font-medium text-[#E8CC75] hover:border-[#D4AF37] cursor-pointer"
                  >
                    {uiLang === 'hi' ? 'स्क्रिप्ट लिखें' : 'Write Script'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Saved Local Projects */}
        <section className="rounded-2xl border border-white/10 bg-[#121216] p-5 sm:p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4 text-[#D4AF37]" />
              <h2 className="font-display text-base font-bold text-white">
                {STUDIO_COPY.home.recentProjects[uiLang]}
              </h2>
            </div>
            <span className="text-xs font-mono-num text-[#A1A1AA]">
              {projects.length}
            </span>
          </div>

          {projects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 bg-[#09090B] p-6 text-center">
              <p className="text-xs leading-relaxed text-[#A1A1AA]">
                {STUDIO_COPY.home.emptyProjects[uiLang]}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('seo')}
                className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white hover:bg-[#F43F5E] cursor-pointer"
              >
                <span>{uiLang === 'hi' ? 'पहला प्रोजेक्ट बनाएँ' : 'Create First Project'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3 max-h-[460px] overflow-y-auto pe-1">
              {projects.map((proj) => {
                const isExpanded = expandedProjectId === proj.id;
                return (
                  <div
                    key={proj.id}
                    className="rounded-xl border border-white/10 bg-[#09090B] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedProjectId(isExpanded ? null : proj.id)
                        }
                        className="text-start cursor-pointer"
                      >
                        <div className="flex items-center gap-2 text-[11px] font-mono-num text-[#A1A1AA]">
                          <span className="uppercase text-[#D4AF37]">{proj.type}</span>
                          <span aria-hidden="true">·</span>
                          <span>{new Date(proj.createdAt).toLocaleDateString()}</span>
                        </div>
                        <h3 className="mt-1 text-sm font-semibold text-white">
                          {proj.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-[#A1A1AA]">
                          {proj.summary}
                        </p>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopyProject(proj)}
                          aria-label="Copy project"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/10 hover:text-white cursor-pointer"
                        >
                          {copiedId === proj.id ? (
                            <Check className="h-4 w-4 text-emerald-400" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProject(proj.id)}
                          aria-label="Delete project"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/10 hover:text-[#F43F5E] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <pre className="mt-3 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg border border-white/10 bg-[#121216] p-3 text-xs leading-relaxed text-[#D4D4D8] font-sans">
                        {proj.fullText}
                      </pre>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
