/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  GraduationCap,
  Home,
  Landmark,
  ScrollText,
  Search,
  ShieldCheck,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { AppTab, Language } from './types';
import { UI } from './data/uiStrings';
import {
  ALL_LESSONS,
  BATTLES_LESSONS,
  HISTORY_LESSONS,
  PERSONALITIES_LESSONS,
  SEERAH_LESSONS,
} from './data/lessonsIndex';
import { getDailyHadith, SAHIH_BUKHARI_HADITHS } from './data/hadithData';
import { ISLAMIC_TIMELINE } from './data/timelineAndQuizData';
import { useProgress } from './hooks/useProgress';
import { useSpeech } from './hooks/useSpeech';
import {
  BismillahCalligraphy,
  BrandEmblem,
  GeometricDivider,
  MediaFrame,
} from './components/IslamicOrnaments';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { HadithCard } from './components/HadithCard';
import { LessonDetailView } from './components/LessonDetailView';
import { CategoryListView } from './components/CategoryListView';
import { TimelineView } from './components/TimelineView';
import { QuizView } from './components/QuizView';
import { LibraryAndSettingsView } from './components/LibraryAndSettingsView';
import { AIAssistantView } from './components/AIAssistantView';

const LANG_STORAGE_KEY = 'islamic_history_ai_lang_v1';

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'ur' ? 'ur' : 'hi';
    } catch {
      return 'hi';
    }
  });

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [dailyOffset, setDailyOffset] = useState(0);
  const [bukhariQuery, setBukhariQuery] = useState('');

  const {
    progress,
    toggleLessonComplete,
    markHadithStudied,
    toggleLessonBookmark,
    toggleHadithBookmark,
    toggleLessonOffline,
    downloadAllOffline,
    recordQuizScore,
    setNotificationPrefs,
  } = useProgress();

  const { supported: speechSupported, speakingId, speak, stop: stopSpeech } =
    useSpeech();

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    stopSpeech();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab, selectedLessonId, stopSpeech]);

  const dailyHadith = useMemo(() => getDailyHadith(dailyOffset), [dailyOffset]);

  const selectedLesson = useMemo(
    () => ALL_LESSONS.find((l) => l.id === selectedLessonId) ?? null,
    [selectedLessonId]
  );

  // Instant Offline Bilingual Search across Lessons, Sahih Bukhari & Timeline
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return null;

    const matchingLessons = ALL_LESSONS.filter(
      (l) =>
        l.title.hi.toLowerCase().includes(q) ||
        l.title.ur.toLowerCase().includes(q) ||
        l.subtitle.hi.toLowerCase().includes(q) ||
        l.subtitle.ur.toLowerCase().includes(q) ||
        l.summary.hi.toLowerCase().includes(q) ||
        l.summary.ur.toLowerCase().includes(q) ||
        l.searchKeywords.some((k) => k.toLowerCase().includes(q)) ||
        l.sources.some((s) => s.reference.toLowerCase().includes(q))
    );

    const matchingHadiths = SAHIH_BUKHARI_HADITHS.filter(
      (h) =>
        String(h.hadithNumber).includes(q) ||
        h.arabicText.includes(q) ||
        h.translation.hi.toLowerCase().includes(q) ||
        h.translation.ur.toLowerCase().includes(q) ||
        h.bookName.hi.toLowerCase().includes(q) ||
        h.bookName.ur.toLowerCase().includes(q) ||
        h.narrator.hi.toLowerCase().includes(q) ||
        h.narrator.ur.toLowerCase().includes(q) ||
        h.searchKeywords.some((k) => k.toLowerCase().includes(q))
    );

    const matchingTimeline = ISLAMIC_TIMELINE.filter(
      (t) =>
        t.title.hi.toLowerCase().includes(q) ||
        t.title.ur.toLowerCase().includes(q) ||
        t.summary.hi.toLowerCase().includes(q) ||
        t.summary.ur.toLowerCase().includes(q) ||
        t.hijriYear.hi.toLowerCase().includes(q) ||
        t.hijriYear.ur.toLowerCase().includes(q)
    );

    return {
      lessons: matchingLessons,
      hadiths: matchingHadiths,
      timeline: matchingTimeline,
      total:
        matchingLessons.length +
        matchingHadiths.length +
        matchingTimeline.length,
    };
  }, [searchQuery]);

  const filteredBukhariHadiths = useMemo(() => {
    const q = bukhariQuery.trim().toLowerCase();
    if (!q) return SAHIH_BUKHARI_HADITHS;
    return SAHIH_BUKHARI_HADITHS.filter(
      (h) =>
        String(h.hadithNumber).includes(q) ||
        h.arabicText.includes(q) ||
        h.translation.hi.toLowerCase().includes(q) ||
        h.translation.ur.toLowerCase().includes(q) ||
        h.bookName.hi.toLowerCase().includes(q) ||
        h.bookName.ur.toLowerCase().includes(q) ||
        h.topic.hi.toLowerCase().includes(q) ||
        h.topic.ur.toLowerCase().includes(q) ||
        h.searchKeywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [bukhariQuery]);

  const navigateTo = (tab: AppTab) => {
    setSelectedLessonId(null);
    setActiveTab(tab);
  };

  const openLesson = (lessonId: string) => {
    setSelectedLessonId(lessonId);
  };

  const desktopNavItems: { id: AppTab; label: string }[] = [
    { id: 'home', label: UI.nav.home[lang] },
    { id: 'seerah', label: UI.nav.seerah[lang] },
    { id: 'bukhari', label: UI.nav.bukhari[lang] },
    { id: 'timeline', label: UI.nav.timeline[lang] },
    { id: 'quiz', label: UI.nav.quiz[lang] },
  ];

  const sectionDirectory: {
    id: AppTab;
    title: string;
    subtitle: string;
    count: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'seerah',
      title: UI.nav.seerah[lang],
      subtitle:
        lang === 'hi'
          ? 'जन्म, वही, मक्का, हिजरत और अंतिम ख़ुत्बा'
          : 'ولادت، وحی، مکہ، ہجرت اور آخری خطبہ',
      count: `${SEERAH_LESSONS.length} ${lang === 'hi' ? 'पाठ' : 'اسباق'}`,
      icon: <Compass className="h-5 w-5 text-[#E8CC75]" />,
    },
    {
      id: 'bukhari',
      title: UI.nav.bukhari[lang],
      subtitle:
        lang === 'hi'
          ? 'अरबी मूल पाठ, हिंदी-उर्दू अनुवाद व संदर्भ संख्या'
          : 'عربی متن، اردو و ہندی ترجمہ اور حدیث نمبر',
      count: `${SAHIH_BUKHARI_HADITHS.length} ${lang === 'hi' ? 'हदीसें' : 'احادیث'}`,
      icon: <ScrollText className="h-5 w-5 text-[#E8CC75]" />,
    },
    {
      id: 'history',
      title: UI.nav.history[lang],
      subtitle:
        lang === 'hi'
          ? 'अंबिया, ख़ुल्फ़ा-ए-राशिदीन, क़ुरआन संकलन व सभ्यता'
          : 'انبیاء، خلفائے راشدین، جمعِ قرآن اور تہذیب',
      count: `${HISTORY_LESSONS.length} ${lang === 'hi' ? 'पाठ' : 'اسباق'}`,
      icon: <Landmark className="h-5 w-5 text-[#E8CC75]" />,
    },
    {
      id: 'battles',
      title: UI.nav.battles[lang],
      subtitle:
        lang === 'hi'
          ? 'बद्र, उहुद, ख़ंदक़, हुदैबिया व फ़तह-ए-मक्का'
          : 'بدر، احد، خندق، حدیبیہ اور فتحِ مکہ',
      count: `${BATTLES_LESSONS.length} ${lang === 'hi' ? 'अध्याय' : 'ابواب'}`,
      icon: <Swords className="h-5 w-5 text-[#E8CC75]" />,
    },
    {
      id: 'personalities',
      title: UI.nav.personalities[lang],
      subtitle:
        lang === 'hi'
          ? 'अबू बक्र, उमर, उस्मान, अली (रज़ि.), उम्महात व इमाम बुखारी'
          : 'ابوبکر، عمر، عثمان، علی، امہات المؤمنین اور امام بخاری',
      count: `${PERSONALITIES_LESSONS.length} ${lang === 'hi' ? 'जीवनी' : 'سوانح'}`,
      icon: <Users className="h-5 w-5 text-[#E8CC75]" />,
    },
    {
      id: 'timeline',
      title: UI.nav.timeline[lang],
      subtitle:
        lang === 'hi'
          ? 'हिजरी कालक्रम व सत्यापित बनाम मतभेद तिथियाँ'
          : 'ہجری زمانی ترتیب اور مصدقہ و اختلافی تواریخ',
      count: `${ISLAMIC_TIMELINE.length} ${lang === 'hi' ? 'घटनाएँ' : 'واقعات'}`,
      icon: <Clock className="h-5 w-5 text-[#E8CC75]" />,
    },
    {
      id: 'quiz',
      title: UI.nav.quiz[lang],
      subtitle:
        lang === 'hi'
          ? 'संदर्भ-सहित MCQ टेस्ट और सीखने की प्रगति'
          : 'حوالہ جات کے ساتھ ایم سی کیو ٹیسٹ اور پیش رفت',
      count: lang === 'hi' ? '5 टेस्ट मॉड्यूल' : '5 ٹیسٹ ماڈیول',
      icon: <GraduationCap className="h-5 w-5 text-[#E8CC75]" />,
    },
    {
      id: 'assistant',
      title: UI.nav.assistant[lang],
      subtitle:
        lang === 'hi'
          ? 'स्रोत-आधारित ऐतिहासिक प्रश्नोत्तर (वैकल्पिक)'
          : 'مآخذ پر مبنی تاریخی سوال و جواب (اختیاری)',
      count: lang === 'hi' ? 'ऑनलाइन सहायक' : 'آن لائن معاون',
      icon: <Sparkles className="h-5 w-5 text-[#E8CC75]" />,
    },
  ];

  return (
    <div
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      className={`min-h-screen bg-[#051B16] text-[#F4EFE2] ${
        lang === 'ur' ? 'font-urdu' : 'font-hindi'
      }`}
    >
      {/* Top Bar — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-30 h-[56px] border-b border-[#D4AF37]/15 bg-[#051B16]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Brand wordmark (single line) */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandEmblem size={26} />
            <span className="font-display text-sm sm:text-base font-bold tracking-wider text-[#F8F3E6]">
              ISLAMIC HISTORY AI
            </span>
          </button>

          {/* Zone 2: 5 concise single-line navigation links (Desktop) */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#C5D3CD]"
          >
            {desktopNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === item.id && !selectedLesson
                    ? 'text-[#E8CC75] font-semibold'
                    : 'hover:text-[#F8F3E6]'
                }`}
              >
                {item.label}
                {activeTab === item.id && !selectedLesson && (
                  <span className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#D4AF37]" />
                )}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action (Saved Library on desktop / Quick Language Toggle on mobile) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('saved')}
              className="hidden md:inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#D4AF37]/30 bg-[#0A2620] px-3.5 py-1.5 text-xs font-semibold text-[#E8CC75] transition-colors hover:bg-[#0F332B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>{UI.nav.saved[lang]}</span>
            </button>

            <button
              type="button"
              onClick={() => setLang(lang === 'hi' ? 'ur' : 'hi')}
              className="md:hidden inline-flex min-h-[40px] items-center rounded-lg border border-[#D4AF37]/35 bg-[#0A2620] px-3 py-1.5 text-xs font-semibold text-[#E8CC75] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'hi' ? 'اردو' : 'हिंदी'}
            </button>
          </div>
        </div>
      </header>

      {/* Non-intrusive Offline Banner when disconnected */}
      <OfflineIndicator lang={lang} />

      {/* Main Content Container */}
      <main className="mx-auto max-w-6xl px-4 pt-6 pb-24 sm:px-6 md:pb-14">
        {selectedLesson ? (
          <LessonDetailView
            lesson={selectedLesson}
            lang={lang}
            isBookmarked={progress.bookmarkedLessonIds.includes(selectedLesson.id)}
            isCompleted={progress.completedLessonIds.includes(selectedLesson.id)}
            isOfflineSaved={progress.offlineLessonIds.includes(selectedLesson.id)}
            onBack={() => setSelectedLessonId(null)}
            onToggleBookmark={() => toggleLessonBookmark(selectedLesson.id)}
            onToggleComplete={() => toggleLessonComplete(selectedLesson.id)}
            onToggleOffline={() => toggleLessonOffline(selectedLesson.id)}
            speakingId={speakingId}
            speechSupported={speechSupported}
            onSpeak={speak}
          />
        ) : activeTab === 'home' ? (
          <div className="space-y-12">
            {/* Home Screen Hero + Language Switch Control */}
            <section className="overflow-hidden rounded-3xl border border-[#D4AF37]/20 bg-[#0A2620]">
              <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
                {/* Editorial Left Column */}
                <div className="flex flex-col justify-between p-6 sm:p-9 lg:col-span-7">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <BismillahCalligraphy />

                      {/* Prominent Home Screen Language Switch Button */}
                      <div
                        role="group"
                        aria-label="Language switch"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/30 bg-[#051B16] p-1"
                      >
                        <button
                          type="button"
                          onClick={() => setLang('hi')}
                          className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            lang === 'hi'
                              ? 'bg-[#D4AF37] text-[#051B16]'
                              : 'text-[#A9BDB5] hover:text-[#F4EFE2]'
                          }`}
                        >
                          हिंदी (Hindi)
                        </button>
                        <button
                          type="button"
                          onClick={() => setLang('ur')}
                          className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            lang === 'ur'
                              ? 'bg-[#D4AF37] text-[#051B16]'
                              : 'text-[#A9BDB5] hover:text-[#F4EFE2]'
                          }`}
                        >
                          اردو (Urdu)
                        </button>
                      </div>
                    </div>

                    <p className="mt-5 text-xs font-medium text-[#E8CC75]">
                      {UI.hero.kicker[lang]}
                    </p>

                    <h1
                      className={`mt-3 font-bold text-[#F8F3E6] text-balance ${
                        lang === 'ur'
                          ? 'urdu-heading text-2xl sm:text-4xl'
                          : 'text-2xl sm:text-4xl leading-tight'
                      }`}
                    >
                      {UI.hero.title[lang]}
                    </h1>

                    <p
                      className={`mt-4 max-w-xl text-[#C8D6D0] ${
                        lang === 'ur'
                          ? 'urdu-body text-sm sm:text-base'
                          : 'text-sm sm:text-base leading-relaxed'
                      }`}
                    >
                      {UI.hero.description[lang]}
                    </p>
                  </div>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigateTo('seerah')}
                      className="inline-flex min-h-[46px] items-center justify-center rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#051B16] transition-colors hover:bg-[#E5C158] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {UI.hero.ctaPrimary[lang]}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('bukhari')}
                      className="inline-flex min-h-[46px] items-center justify-center rounded-lg border border-[#D4AF37]/35 bg-transparent px-5 py-2.5 text-sm font-medium text-[#F4EFE2] transition-colors hover:bg-[#0F332B] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {UI.hero.ctaSecondary[lang]}
                    </button>
                    <PWAInstallButton lang={lang} variant="compact" />
                  </div>
                </div>

                {/* Atmospheric Architectural Right Column */}
                <div className="lg:col-span-5">
                  <MediaFrame
                    src="/src/assets/images/hero_islamic_courtyard_1797161707616.jpg"
                    alt="Classical Islamic architectural courtyard with emerald tiles and golden lanterns"
                    aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full"
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-[#051B16]/80 via-[#051B16]/20 to-transparent" />
                    <div className="absolute bottom-4 inset-x-4 text-xs text-[#F4EFE2]/90">
                      <p className="font-arabic text-lg text-[#E8CC75]">
                        وَقُل رَّبِّ زِدْنِي عِلْمًا
                      </p>
                      <p className="mt-1 text-[11px] text-[#D6E0DC]">
                        {lang === 'hi'
                          ? '"और कहो: ऐ मेरे रब! मेरे ज्ञान में वृद्धि फ़रमा।" — सूरह ताहा 20:114'
                          : '"اور دعا کیجیے: اے میرے رب! میرے علم میں اضافہ فرما۔" — سورۃ طٰہٰ 20:114'}
                      </p>
                    </div>
                  </MediaFrame>
                </div>
              </div>
            </section>

            {/* Instant Offline Search Bar */}
            <section aria-label="Search Islamic history">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 start-4 h-4 w-4 -translate-y-1/2 text-[#A9BDB5]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={UI.search.placeholder[lang]}
                  className="w-full min-h-[50px] rounded-xl border border-[#D4AF37]/25 bg-[#0A2620] ps-11 pe-12 text-sm text-[#F4EFE2] placeholder-[#86A398] focus:border-[#D4AF37] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={UI.search.clear[lang]}
                    className="absolute top-1/2 end-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#A9BDB5] hover:text-[#F4EFE2] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {searchResults && (
                <div className="mt-4 rounded-2xl border border-[#D4AF37]/25 bg-[#0A2620] p-5 sm:p-6">
                  <div className="flex items-center justify-between border-b border-[#D4AF37]/15 pb-3 text-xs text-[#E8CC75]">
                    <span className="font-semibold">
                      {UI.search.resultsTitle[lang]} ({searchResults.total})
                    </span>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="text-[#A9BDB5] hover:text-[#F4EFE2] cursor-pointer"
                    >
                      {UI.search.clear[lang]}
                    </button>
                  </div>

                  {searchResults.total === 0 ? (
                    <p className="py-6 text-center text-sm text-[#A9BDB5]">
                      {UI.search.noResults[lang]}
                    </p>
                  ) : (
                    <div className="mt-4 space-y-5">
                      {searchResults.lessons.length > 0 && (
                        <div>
                          <p className="mb-2 text-xs font-semibold text-[#A9BDB5]">
                            {lang === 'hi' ? 'पाठ व इतिहास' : 'اسباق اور تاریخ'}
                          </p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {searchResults.lessons.map((l) => (
                              <button
                                key={l.id}
                                type="button"
                                onClick={() => openLesson(l.id)}
                                className="flex flex-col rounded-xl border border-[#D4AF37]/15 bg-[#061C17] p-3.5 text-start transition-colors hover:border-[#D4AF37]/40 cursor-pointer"
                              >
                                <span className="text-xs text-[#E8CC75]">
                                  {l.era[lang]}
                                </span>
                                <span className="mt-1 text-sm font-semibold text-[#F8F3E6]">
                                  {l.title[lang]}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {searchResults.hadiths.length > 0 && (
                        <div>
                          <p className="mb-2 text-xs font-semibold text-[#A9BDB5]">
                            {UI.nav.bukhari[lang]}
                          </p>
                          <div className="space-y-2">
                            {searchResults.hadiths.map((h) => (
                              <button
                                key={h.id}
                                type="button"
                                onClick={() => {
                                  setBukhariQuery(String(h.hadithNumber));
                                  navigateTo('bukhari');
                                }}
                                className="flex w-full flex-col rounded-xl border border-[#D4AF37]/15 bg-[#061C17] p-3.5 text-start transition-colors hover:border-[#D4AF37]/40 cursor-pointer"
                              >
                                <span className="text-xs text-[#E8CC75] tabular-nums">
                                  Sahih al-Bukhari #{h.hadithNumber} · {h.topic[lang]}
                                </span>
                                <span className="mt-1 line-clamp-2 text-sm text-[#F4EFE2]">
                                  {h.translation[lang]}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {searchResults.timeline.length > 0 && (
                        <div>
                          <p className="mb-2 text-xs font-semibold text-[#A9BDB5]">
                            {UI.nav.timeline[lang]}
                          </p>
                          <div className="space-y-2">
                            {searchResults.timeline.map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() =>
                                  t.linkedLessonId
                                    ? openLesson(t.linkedLessonId)
                                    : navigateTo('timeline')
                                }
                                className="flex w-full flex-col rounded-xl border border-[#D4AF37]/15 bg-[#061C17] p-3.5 text-start transition-colors hover:border-[#D4AF37]/40 cursor-pointer"
                              >
                                <span className="text-xs text-[#E8CC75] tabular-nums">
                                  {t.hijriYear[lang]} · {t.gregorianYear}
                                </span>
                                <span className="mt-1 text-sm font-medium text-[#F4EFE2]">
                                  {t.title[lang]}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Section 6 Spotlight: Daily Hadith */}
            <section aria-labelledby="daily-hadith-heading">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#E8CC75]">
                    {UI.dailyHadith.kicker[lang]}
                  </p>
                  <h2
                    id="daily-hadith-heading"
                    className={`mt-1 font-bold text-[#F8F3E6] ${
                      lang === 'ur' ? 'urdu-heading text-xl sm:text-2xl' : 'text-xl sm:text-2xl'
                    }`}
                  >
                    {lang === 'hi'
                      ? 'सहीह बुखारी से आज की प्रामाणिक हदीस'
                      : 'صحیح بخاری سے آج کی مستند حدیث'}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDailyOffset((d) => d - 1)}
                    aria-label={UI.dailyHadith.prevDaily[lang]}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[#D4AF37]/25 bg-[#0A2620] text-[#E8CC75] hover:bg-[#0F332B] cursor-pointer"
                  >
                    {lang === 'ur' ? (
                      <ChevronRight className="h-4 w-4" />
                    ) : (
                      <ChevronLeft className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDailyOffset((d) => d + 1)}
                    aria-label={UI.dailyHadith.nextDaily[lang]}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[#D4AF37]/25 bg-[#0A2620] text-[#E8CC75] hover:bg-[#0F332B] cursor-pointer"
                  >
                    {lang === 'ur' ? (
                      <ChevronLeft className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('bukhari')}
                    className="min-h-[40px] rounded-lg border border-[#D4AF37]/25 bg-[#0A2620] px-3.5 text-xs font-semibold text-[#E8CC75] hover:bg-[#0F332B] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {UI.dailyHadith.browseAll[lang]}
                  </button>
                </div>
              </div>

              <HadithCard
                hadith={dailyHadith}
                lang={lang}
                isBookmarked={progress.bookmarkedHadithIds.includes(dailyHadith.id)}
                isStudied={progress.studiedHadithIds.includes(dailyHadith.id)}
                onToggleBookmark={() => toggleHadithBookmark(dailyHadith.id)}
                onMarkStudied={() => markHadithStudied(dailyHadith.id)}
                speakingId={speakingId}
                speechSupported={speechSupported}
                onSpeak={speak}
                featured
              />
            </section>

            {/* Explore All Main Sections Grid */}
            <section aria-labelledby="explore-sections-heading">
              <div className="mb-5 flex items-end justify-between gap-4">
                <h2
                  id="explore-sections-heading"
                  className={`font-bold text-[#F8F3E6] ${
                    lang === 'ur' ? 'urdu-heading text-xl sm:text-2xl' : 'text-xl sm:text-2xl'
                  }`}
                >
                  {UI.sections.exploreTitle[lang]}
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {sectionDirectory.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => navigateTo(sec.id)}
                    className="group flex flex-col justify-between rounded-2xl border border-[#D4AF37]/15 bg-[#0A2620] p-5 text-start transition-colors hover:border-[#D4AF37]/45 hover:bg-[#0D2E27] cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4AF37]/20 bg-[#061C17]">
                          {sec.icon}
                        </div>
                        <span className="text-xs text-[#A9BDB5] tabular-nums">
                          {sec.count}
                        </span>
                      </div>

                      <h3
                        className={`mt-4 font-semibold text-[#F8F3E6] group-hover:text-[#E8CC75] transition-colors ${
                          lang === 'ur' ? 'urdu-heading text-lg' : 'text-base'
                        }`}
                      >
                        {sec.title}
                      </h3>

                      <p
                        className={`mt-1.5 text-[#A9BDB5] ${
                          lang === 'ur' ? 'urdu-body text-xs' : 'text-xs leading-relaxed'
                        }`}
                      >
                        {sec.subtitle}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Learning Progress Strip */}
            <section
              aria-labelledby="progress-heading"
              className="rounded-2xl border border-[#D4AF37]/15 bg-[#0A2620] p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2
                  id="progress-heading"
                  className={`font-semibold text-[#E8CC75] ${
                    lang === 'ur' ? 'urdu-heading text-lg' : 'text-base'
                  }`}
                >
                  {UI.sections.progressTitle[lang]}
                </h2>
                <button
                  type="button"
                  onClick={() => navigateTo('saved')}
                  className="text-xs font-medium text-[#D6E0DC] hover:text-[#E8CC75] transition-colors cursor-pointer"
                >
                  {UI.nav.saved[lang]} →
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <div className="text-xs text-[#A9BDB5]">
                    {UI.sections.lessonsRead[lang]}
                  </div>
                  <div className="mt-1 text-2xl font-bold text-[#F8F3E6] tabular-nums">
                    {progress.completedLessonIds.length} / {ALL_LESSONS.length}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#A9BDB5]">
                    {UI.sections.hadithsStudied[lang]}
                  </div>
                  <div className="mt-1 text-2xl font-bold text-[#F8F3E6] tabular-nums">
                    {progress.studiedHadithIds.length} / {SAHIH_BUKHARI_HADITHS.length}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#A9BDB5]">
                    {UI.sections.quizzesDone[lang]}
                  </div>
                  <div className="mt-1 text-2xl font-bold text-[#F8F3E6] tabular-nums">
                    {Object.keys(progress.quizScores).length} / 5
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#A9BDB5]">
                    {UI.sections.offlineSaved[lang]}
                  </div>
                  <div className="mt-1 text-2xl font-bold text-[#7FD1AE] tabular-nums">
                    {progress.offlineLessonIds.length} / {ALL_LESSONS.length}
                  </div>
                </div>
              </div>
            </section>

            {/* Authenticity Policy Charter */}
            <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#07201A] p-6 sm:p-8">
              <div className="flex items-start gap-3.5">
                <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-[#D4AF37]" />
                <div>
                  <h2
                    className={`font-semibold text-[#E8CC75] ${
                      lang === 'ur' ? 'urdu-heading text-lg' : 'text-base'
                    }`}
                  >
                    {UI.authenticity.bannerTitle[lang]}
                  </h2>
                  <p
                    className={`mt-2 text-[#D6E0DC] ${
                      lang === 'ur' ? 'urdu-body text-sm' : 'text-sm leading-relaxed'
                    }`}
                  >
                    {UI.authenticity.bannerBody[lang]}
                  </p>
                </div>
              </div>
            </section>
          </div>
        ) : activeTab === 'seerah' ? (
          <CategoryListView
            category="seerah"
            lessons={SEERAH_LESSONS}
            lang={lang}
            progress={progress}
            onSelectLesson={openLesson}
          />
        ) : activeTab === 'history' ? (
          <CategoryListView
            category="history"
            lessons={HISTORY_LESSONS}
            lang={lang}
            progress={progress}
            onSelectLesson={openLesson}
          />
        ) : activeTab === 'battles' ? (
          <CategoryListView
            category="battles"
            lessons={BATTLES_LESSONS}
            lang={lang}
            progress={progress}
            onSelectLesson={openLesson}
          />
        ) : activeTab === 'personalities' ? (
          <CategoryListView
            category="personalities"
            lessons={PERSONALITIES_LESSONS}
            lang={lang}
            progress={progress}
            onSelectLesson={openLesson}
          />
        ) : activeTab === 'bukhari' ? (
          <section className="mx-auto max-w-5xl pb-12">
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-medium text-[#E8CC75]">
                  {lang === 'hi'
                    ? 'प्राथमिक हदीस स्रोत · दारुस्सलाम संस्करण क्रमांकन'
                    : 'بنیادی حدیث ماخذ · دارالسلام ایڈیشن نمبرنگ'}
                </p>
                <h1
                  className={`mt-2 font-bold text-[#F8F3E6] ${
                    lang === 'ur'
                      ? 'urdu-heading text-2xl sm:text-3xl'
                      : 'text-2xl sm:text-3xl'
                  }`}
                >
                  {UI.nav.bukhari[lang]}
                </h1>
                <p
                  className={`mt-2 max-w-2xl text-[#A9BDB5] ${
                    lang === 'ur' ? 'urdu-body text-sm' : 'text-sm leading-relaxed'
                  }`}
                >
                  {lang === 'hi'
                    ? 'सत्यापित अरबी मूल पाठ, हिंदी व उर्दू अनुवाद, रावी सहाबी, किताब व बाब और सटीक हदीस नंबर के साथ।'
                    : 'مستند عربی متن، اردو اور ہندی ترجمہ، راوی صحابی، کتاب و باب اور درست حدیث نمبر کے ساتھ۔'}
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#A9BDB5]" />
                <input
                  type="search"
                  value={bukhariQuery}
                  onChange={(e) => setBukhariQuery(e.target.value)}
                  placeholder={
                    lang === 'hi'
                      ? 'हदीस नंबर या विषय खोजें...'
                      : 'حدیث نمبر یا موضوع تلاش کریں...'
                  }
                  className="w-full min-h-[42px] rounded-lg border border-[#D4AF37]/25 bg-[#0A2620] ps-10 pe-4 text-xs text-[#F4EFE2] placeholder-[#86A398] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            {filteredBukhariHadiths.length === 0 ? (
              <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#0A2620] p-8 text-center text-sm text-[#A9BDB5]">
                {UI.search.noResults[lang]}
              </div>
            ) : (
              <div className="space-y-6">
                {filteredBukhariHadiths.map((hadith) => (
                  <HadithCard
                    key={hadith.id}
                    hadith={hadith}
                    lang={lang}
                    isBookmarked={progress.bookmarkedHadithIds.includes(hadith.id)}
                    isStudied={progress.studiedHadithIds.includes(hadith.id)}
                    onToggleBookmark={() => toggleHadithBookmark(hadith.id)}
                    onMarkStudied={() => markHadithStudied(hadith.id)}
                    speakingId={speakingId}
                    speechSupported={speechSupported}
                    onSpeak={speak}
                  />
                ))}
              </div>
            )}
          </section>
        ) : activeTab === 'timeline' ? (
          <TimelineView lang={lang} onOpenLesson={openLesson} />
        ) : activeTab === 'quiz' ? (
          <QuizView
            lang={lang}
            progress={progress}
            onRecordScore={recordQuizScore}
          />
        ) : activeTab === 'saved' ? (
          <LibraryAndSettingsView
            lang={lang}
            progress={progress}
            onOpenLesson={openLesson}
            onToggleLessonBookmark={toggleLessonBookmark}
            onToggleHadithBookmark={toggleHadithBookmark}
            onToggleLessonOffline={toggleLessonOffline}
            onDownloadAllOffline={downloadAllOffline}
            onSetNotificationPrefs={setNotificationPrefs}
            speakingId={speakingId}
            speechSupported={speechSupported}
            onSpeak={speak}
          />
        ) : (
          <AIAssistantView lang={lang} />
        )}

        {/* Quiet Editorial Footer (Desktop & Mobile scroll bottom) */}
        <footer className="mt-14 border-t border-[#D4AF37]/15 pt-8 text-center text-xs text-[#8DA89D]">
          <GeometricDivider className="my-4" />
          <p className="font-display text-sm font-semibold tracking-wider text-[#E8CC75]">
            ISLAMIC HISTORY AI
          </p>
          <p className="mt-1.5">{UI.tagline[lang]}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[#A9BDB5]">
            <button
              type="button"
              onClick={() => navigateTo('history')}
              className="hover:text-[#E8CC75] cursor-pointer"
            >
              {UI.nav.history[lang]}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('battles')}
              className="hover:text-[#E8CC75] cursor-pointer"
            >
              {UI.nav.battles[lang]}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('personalities')}
              className="hover:text-[#E8CC75] cursor-pointer"
            >
              {UI.nav.personalities[lang]}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('assistant')}
              className="hover:text-[#E8CC75] cursor-pointer"
            >
              {UI.nav.assistant[lang]}
            </button>
          </div>
        </footer>
      </main>

      {/* Fixed Mobile Bottom Navigation Bar (5 thumb targets, 60px tall — aggregate sticky <= 14%) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-[#D4AF37]/20 bg-[#051B16]/95 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-[60px] grid-cols-5 items-center">
          {[
            { id: 'home' as AppTab, label: UI.mobileNav.home[lang], icon: Home },
            { id: 'seerah' as AppTab, label: UI.mobileNav.study[lang], icon: BookOpen },
            { id: 'bukhari' as AppTab, label: UI.mobileNav.bukhari[lang], icon: ScrollText },
            { id: 'quiz' as AppTab, label: UI.mobileNav.quiz[lang], icon: GraduationCap },
            { id: 'saved' as AppTab, label: UI.mobileNav.saved[lang], icon: Bookmark },
          ].map((item) => {
            const Icon = item.icon;
            const active =
              !selectedLesson &&
              (activeTab === item.id ||
                (item.id === 'seerah' &&
                  (activeTab === 'history' ||
                    activeTab === 'battles' ||
                    activeTab === 'personalities')));

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-[#E8CC75]' : 'text-[#8DA89D] hover:text-[#F4EFE2]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-medium leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
