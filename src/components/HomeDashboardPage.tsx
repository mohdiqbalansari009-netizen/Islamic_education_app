import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Copy,
  Film,
  Flame,
  FolderOpen,
  Hash,
  Image as ImageIcon,
  Languages,
  MoonStar,
  Music,
  Play,
  PlaySquare,
  Quote,
  ScrollText,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { ISLAMIC_CREATOR_TOOLS } from '../data/islamicCreatorData';
import { STUDIO_COPY, TRENDING_CREATOR_IDEAS } from '../data/studioCopy';
import {
  IslamicToolId,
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

  const coreStudios = [
    {
      page: 'seo' as StudioPage,
      title: STUDIO_COPY.navFull.seo[uiLang],
      desc:
        uiLang === 'hi'
          ? 'हिंदी + उर्दू YouTube टाइटल, डिस्क्रिप्शन, हैशटैग और Shorts हुक'
          : 'Hindi + Urdu YouTube titles, SEO descriptions, hashtags & Shorts hooks',
      icon: Search,
    },
    {
      page: 'content' as StudioPage,
      title: STUDIO_COPY.navFull.content[uiLang],
      desc:
        uiLang === 'hi'
          ? 'वीडियो स्क्रिप्ट, इस्लामी कहानियाँ, सीन प्रॉम्प्ट्स व एडिटिंग गाइड'
          : 'AI video scripts, Islamic stories, scene prompts & editing guides',
      icon: Sparkles,
    },
    {
      page: 'content' as StudioPage,
      prefill: { contentMode: 'thumbnail_kit' as const, format: 'long' as const },
      title: uiLang === 'hi' ? 'HD थंबनेल स्टूडियो' : 'HD Thumbnail Studio',
      desc:
        uiLang === 'hi'
          ? 'हाई-CTR थंबनेल टेक्स्ट व मुफ़्त 1280×720 PNG मेकर'
          : 'High-CTR thumbnail hooks + free 1280×720 PNG canvas maker',
      icon: ImageIcon,
    },
    {
      page: 'growth' as StudioPage,
      title: STUDIO_COPY.navFull.growth[uiLang],
      desc:
        uiLang === 'hi'
          ? 'चैनल URL ऑडिट, नए वीडियो आइडियाज़ और अपलोड कैलेंडर'
          : 'Channel URL audit, competitor gaps, ideas & upload calendar',
      icon: TrendingUp,
    },
  ];

  return (
    <div className="space-y-8 pb-8">
      {/* 1. Clean Executive Hero Card with Large Red Create New Video CTA */}
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-sm">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D62828] text-white shadow-xs shrink-0">
                    <Play className="h-4 w-4 fill-white" />
                  </span>
                  <div className="leading-tight">
                    <div className="font-display text-xs font-extrabold tracking-wide text-[#111111]">
                      SUPER YOUTUBE STUDIO
                    </div>
                    <div className="deen-brand-text text-xs font-bold">
                      Deen with Iqbal
                    </div>
                  </div>
                </div>

                {/* Language Toggle */}
                <div className="inline-flex items-center gap-1 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-1">
                  <button
                    type="button"
                    onClick={() => onToggleUiLang('en')}
                    className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                      uiLang === 'en'
                        ? 'bg-[#FFFFFF] text-[#111111] shadow-xs'
                        : 'text-[#666666] hover:text-[#111111]'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleUiLang('hi')}
                    className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                      uiLang === 'hi'
                        ? 'bg-[#FFFFFF] text-[#111111] shadow-xs'
                        : 'text-[#666666] hover:text-[#111111]'
                    }`}
                  >
                    हिंदी
                  </button>
                </div>
              </div>

              <h1 className="mt-5 font-display text-2xl sm:text-4xl font-extrabold leading-tight text-[#111111] text-balance">
                {uiLang === 'hi'
                  ? 'प्रोफेशनल इस्लामिक वीडियो, उर्दू वॉयसओवर और YouTube SEO स्टूडियो'
                  : 'Create Cinematic Islamic Videos, Urdu Voiceover & YouTube SEO'}
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#666666]">
                {uiLang === 'hi'
                  ? 'वास्तविक मक्का, मदीना और इस्लामी फोटोग्राफी, प्रामाणिक क़ुरआन व सहीह हदीस संदर्भ, नेचुरल उर्दू मेल वॉयसओवर और 1080×1920 MP4 एक्सपोर्ट — सब एक साफ स्टूडियो में।'
                  : 'Produce broadcast-grade Islamic History and Bilingual Quote videos with real Makkah & Madinah photography, natural Urdu male narration, and Hindi + Urdu YouTube SEO.'}
              </p>
            </div>

            {/* Prominent Primary Red CTA + Secondary Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  onNavigate('islamic', {
                    islamicTool: 'islamic_shorts',
                    animatedMode: 'story',
                  })
                }
                className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-xl bg-[#D62828] px-6 py-3 text-sm sm:text-base font-bold text-white shadow-sm transition-colors hover:bg-[#B91C1C] whitespace-nowrap cursor-pointer"
              >
                <PlaySquare className="h-5 w-5" />
                <span>
                  {uiLang === 'hi' ? 'नया वीडियो बनाएँ' : 'Create New Video'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('seo', { format: 'shorts' })}
                className="inline-flex min-h-[50px] items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] px-5 py-3 text-sm font-semibold text-[#111111] transition-colors hover:border-[#16834A] hover:text-[#16834A] whitespace-nowrap cursor-pointer"
              >
                <Search className="h-4 w-4 text-[#16834A]" />
                <span>{uiLang === 'hi' ? 'SEO जनरेटर' : 'SEO Generator'}</span>
              </button>

              <StudioPWAInstallButton uiLang={uiLang} />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E5E7EB] pt-4 text-xs text-[#666666]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#16834A]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                {uiLang === 'hi'
                  ? 'वास्तविक HD/4K इस्लामी फोटोग्राफी'
                  : 'Genuine Real Islamic Photography'}
              </span>
              <span className="font-mono-num">9:16 &amp; 16:9 MP4</span>
              <span className="font-mono-num">
                {projects.length}{' '}
                {uiLang === 'hi' ? 'सेव्ड प्रोजेक्ट्स' : 'Saved Projects'}
              </span>
            </div>
          </div>

          <div className="relative min-h-[220px] lg:col-span-5">
            <img
              src="/media/photos/makkah_kaaba_night.jpg"
              alt="Real photograph of Kaaba Shareef and Masjid al-Haram in Makkah"
              className="h-full w-full object-cover aspect-[16/10] lg:aspect-auto"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
            <div className="absolute bottom-4 inset-x-4 flex items-center justify-between text-xs text-white">
              <span className="font-semibold">
                {uiLang === 'hi'
                  ? 'काबा शरीफ़ · वास्तविक फोटोग्राफी'
                  : 'Kaaba Shareef · Real Photography'}
              </span>
              <span className="font-mono-num text-white/90">1080×1920 MP4</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Dedicated Separate Sections: Islamic History & Islamic Quotes */}
      <section>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[#111111]">
              {uiLang === 'hi'
                ? 'वीडियो स्टूडियो चुनें'
                : 'Islamic Video Studios'}
            </h2>
            <p className="mt-0.5 text-xs text-[#666666]">
              {uiLang === 'hi'
                ? 'इस्लामी इतिहास डॉक्यूमेंट्री या हिंदी + उर्दू कोट्स वीडियो के लिए अलग समर्पित स्टूडियो'
                : 'Dedicated creation workspaces for Islamic History stories and Bilingual Quotes'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Islamic History Card */}
          <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-sm transition-shadow hover:shadow-md">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#111111]">
              <img
                src="/media/photos/makkah_haram_sunrise.jpg"
                alt="Masjid al-Haram in Makkah real photography for Islamic History videos"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
              <div className="absolute bottom-3.5 inset-x-4 flex items-center justify-between text-xs text-white">
                <span className="font-semibold">
                  {uiLang === 'hi' ? 'इस्लामी इतिहास डॉक्यूमेंट्री' : 'Documentary Storytelling'}
                </span>
                <span className="font-mono-num text-white/85">9:16 &amp; 16:9</span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#16834A]">
                  <Film className="h-4 w-4" />
                  <span>
                    {uiLang === 'hi' ? 'सेक्शन 01 · इस्लामी इतिहास' : 'Section 01 · Islamic History'}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-xl font-bold text-[#111111]">
                  {uiLang === 'hi' ? 'इस्लामी इतिहास वीडियो स्टूडियो' : 'Islamic History'}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#666666]">
                  {uiLang === 'hi'
                    ? 'सीरत, सहाबा और इस्लामी इतिहास की प्रामाणिक कहानियाँ — हर सीन के लिए अलग रियल फोटोग्राफी, लाइन-बाई-लाइन उर्दू मेल वॉयसओवर (ON/OFF) और सिंक्रोनाइज़्ड सबटाइटल्स।'
                    : 'Build authentic Seerah, Sahaba, and historical documentaries with unique real photographs per scene, optional deep Urdu male voiceover, and synchronized subtitles.'}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5 pt-4 border-t border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('islamic', {
                      islamicTool: 'islamic_shorts',
                      animatedMode: 'story',
                    })
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D62828] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#B91C1C] cursor-pointer"
                >
                  <span>
                    {uiLang === 'hi' ? 'हिस्ट्री वीडियो बनाएँ' : 'Create History Video'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('islamic', { islamicTool: 'islamic_history' })
                  }
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] px-4 py-2.5 text-xs font-semibold text-[#111111] transition-colors hover:border-[#16834A] hover:text-[#16834A] cursor-pointer"
                >
                  <span>{uiLang === 'hi' ? 'डॉक्यूमेंट्री स्क्रिप्ट' : 'Documentary Script'}</span>
                </button>
              </div>
            </div>
          </article>

          {/* Islamic Quotes Card */}
          <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-sm transition-shadow hover:shadow-md">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#111111]">
              <img
                src="/media/photos/madinah_green_dome.jpg"
                alt="Masjid al-Nabawi Green Dome in Madinah real photography for Islamic Quotes"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
              <div className="absolute bottom-3.5 inset-x-4 flex items-center justify-between text-xs text-white">
                <span className="font-semibold">
                  {uiLang === 'hi' ? 'हिंदी + उर्दू नस्तालीक़' : 'Hindi + Urdu Nastaliq'}
                </span>
                <span className="font-mono-num text-white/85">5–7s / Scene</span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#16834A]">
                  <Quote className="h-4 w-4" />
                  <span>
                    {uiLang === 'hi' ? 'सेक्शन 02 · इस्लामी कोट्स' : 'Section 02 · Islamic Quotes'}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-xl font-bold text-[#111111]">
                  {uiLang === 'hi' ? 'इस्लामी कोट्स व नसीहत स्टूडियो' : 'Islamic Quotes'}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#666666]">
                  {uiLang === 'hi'
                    ? 'क़ुरआनी आयत, सहीह हदीस और सुकून देने वाली नसीहतें — ऊपर सुंदर हिंदी और नीचे सटीक उर्दू अनुवाद, मदीना व काबा के वास्तविक दृश्यों और शांत संगीत के साथ।'
                    : 'Generate bilingual Hindi + Urdu Nastaliq quote reels with verified references, real Kaaba & Masjid-e-Nabawi backdrops, slow cinema motion, and soft ambient music.'}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5 pt-4 border-t border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('islamic', {
                      islamicTool: 'islamic_shorts',
                      animatedMode: 'quotes',
                    })
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D62828] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#B91C1C] cursor-pointer"
                >
                  <span>
                    {uiLang === 'hi' ? 'कोट्स वीडियो बनाएँ' : 'Create Quotes Video'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('islamic', { islamicTool: 'sahih_hadith' })
                  }
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] px-4 py-2.5 text-xs font-semibold text-[#111111] transition-colors hover:border-[#16834A] hover:text-[#16834A] cursor-pointer"
                >
                  <span>{uiLang === 'hi' ? 'सहीह हदीस टूल' : 'Sahih Hadith Tool'}</span>
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* 3. All 10 Islamic Creator Tools — Clean Visual Cards */}
      <section>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[#111111]">
              {uiLang === 'hi'
                ? 'सभी 10 इस्लामिक क्रिएटर टूल्स'
                : 'All 10 Islamic Creator Tools'}
            </h2>
            <p className="mt-0.5 text-xs text-[#666666]">
              {uiLang === 'hi'
                ? 'हर टूल एक क्लिक में खुलता है — क़ुरआन SEO, सहीह हदीस, सीरत, नात, जुमा, शॉर्ट्स व थंबनेल'
                : 'Direct one-tap access to every authentic Islamic YouTube creation tool'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('islamic')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#16834A] hover:underline cursor-pointer"
          >
            <span>{uiLang === 'hi' ? 'इस्लामिक स्टूडियो खोलें' : 'Open Full Suite'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {ISLAMIC_CREATOR_TOOLS.map((tool) => {
            const Icon = TOOL_ICONS[tool.id];
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() =>
                  onNavigate('islamic', {
                    islamicTool: tool.id,
                    format: tool.defaultFormat,
                  })
                }
                className="group flex min-h-[144px] flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-4 text-start shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[#16834A] hover:shadow-md cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF3] text-[#16834A] transition-colors group-hover:bg-[#16834A] group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono-num text-xs font-semibold text-[#666666]">
                    {tool.indexLabel}
                  </span>
                </div>

                <div className="mt-3.5">
                  <h3 className="font-display text-sm font-bold leading-snug text-[#111111] group-hover:text-[#16834A] transition-colors">
                    {tool.name[uiLang]}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#666666]">
                    {tool.tagline[uiLang]}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Core YouTube Growth & SEO Workspaces */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#111111]">
            {STUDIO_COPY.home.quickAccess[uiLang]}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {coreStudios.map((card, i) => {
            const Icon = card.icon;
            return (
              <button
                key={i}
                type="button"
                onClick={() => onNavigate(card.page, card.prefill)}
                className="group flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-5 text-start shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[#16834A] hover:shadow-md cursor-pointer"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F5F5] text-[#111111] group-hover:bg-[#ECFDF3] group-hover:text-[#16834A] transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-[#111111] group-hover:text-[#16834A] transition-colors">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#666666]">
                    {card.desc}
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#16834A]">
                  <span>{uiLang === 'hi' ? 'स्टूडियो खोलें' : 'Open Studio'}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Two-Column Lower Workspace: Trending Ideas + Recent Projects */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Trending Content Ideas */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-5 sm:p-6 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center gap-2">
            <Flame className="h-4.5 w-4.5 text-[#D62828]" />
            <h2 className="font-display text-base font-bold text-[#111111]">
              {STUDIO_COPY.home.trendingTitle[uiLang]}
            </h2>
          </div>

          <div className="divide-y divide-[#E5E7EB]">
            {TRENDING_CREATOR_IDEAS.map((idea) => (
              <div key={idea.id} className="py-4 first:pt-1 last:pb-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#666666]">
                  <span className="font-semibold text-[#16834A]">
                    {idea.niche[uiLang]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num font-semibold uppercase text-[#D62828]">
                    {idea.format === 'shorts' ? 'SHORTS' : 'LONG VIDEO'}
                  </span>
                </div>
                <h3 className="mt-1.5 text-sm font-bold text-[#111111]">
                  {idea.title[uiLang]}
                </h3>
                <p className="mt-1 text-xs text-[#666666]">{idea.hook[uiLang]}</p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('seo', {
                        topic: idea.topicSeed,
                        format: idea.format,
                      })
                    }
                    className="min-h-[34px] rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3 py-1 text-xs font-semibold text-[#111111] hover:border-[#16834A] hover:text-[#16834A] cursor-pointer"
                  >
                    {uiLang === 'hi' ? 'SEO बनाएँ' : 'Generate SEO'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('islamic', {
                        islamicTool: 'islamic_shorts',
                        topic: idea.topicSeed,
                        animatedMode: 'story',
                      })
                    }
                    className="min-h-[34px] rounded-lg bg-[#D62828] px-3 py-1 text-xs font-semibold text-white hover:bg-[#B91C1C] cursor-pointer"
                  >
                    {uiLang === 'hi' ? 'वीडियो बनाएँ' : 'Create Video'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Saved Local Projects */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-5 sm:p-6 shadow-xs lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderOpen className="h-4.5 w-4.5 text-[#16834A]" />
              <h2 className="font-display text-base font-bold text-[#111111]">
                {STUDIO_COPY.home.recentProjects[uiLang]}
              </h2>
            </div>
            <span className="text-xs font-mono-num font-semibold text-[#16834A]">
              {projects.length}
            </span>
          </div>

          {projects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D1D5DB] bg-[#F5F5F5] p-6 text-center">
              <p className="text-xs leading-relaxed text-[#666666]">
                {STUDIO_COPY.home.emptyProjects[uiLang]}
              </p>
              <button
                type="button"
                onClick={() =>
                  onNavigate('islamic', {
                    islamicTool: 'islamic_shorts',
                    animatedMode: 'story',
                  })
                }
                className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#D62828] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C] cursor-pointer"
              >
                <span>{uiLang === 'hi' ? 'पहला वीडियो बनाएँ' : 'Create First Video'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3 max-h-[460px] overflow-y-auto pe-1">
              {projects.map((proj) => {
                const isExpanded = expandedProjectId === proj.id;
                return (
                  <div
                    key={proj.id}
                    className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedProjectId(isExpanded ? null : proj.id)
                        }
                        className="text-start cursor-pointer"
                      >
                        <div className="flex items-center gap-2 text-[11px] font-mono-num text-[#666666]">
                          <span className="uppercase font-bold text-[#16834A]">
                            {proj.type}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{new Date(proj.createdAt).toLocaleDateString()}</span>
                        </div>
                        <h3 className="mt-1 text-sm font-bold text-[#111111]">
                          {proj.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-[#666666]">
                          {proj.summary}
                        </p>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopyProject(proj)}
                          aria-label="Copy project"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#666666] hover:bg-[#FFFFFF] hover:text-[#111111] cursor-pointer"
                        >
                          {copiedId === proj.id ? (
                            <Check className="h-4 w-4 text-[#16834A]" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProject(proj.id)}
                          aria-label="Delete project"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#666666] hover:bg-[#FFFFFF] hover:text-[#D62828] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <pre className="mt-3 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] p-3 text-xs leading-relaxed text-[#111111] font-sans">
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
