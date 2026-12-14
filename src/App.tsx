/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Home,
  MoonStar,
  Play,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { STUDIO_COPY } from './data/studioCopy';
import { StudioPage, StudioPrefill, UILanguage } from './types';
import { useStudioProjects } from './hooks/useStudioProjects';
import {
  StudioOfflineBanner,
  StudioPWAInstallButton,
} from './components/StudioPWAControls';
import { HomeDashboardPage } from './components/HomeDashboardPage';
import { SEOStudioPage } from './components/SEOStudioPage';
import { ContentStudioPage } from './components/ContentStudioPage';
import { ChannelGrowthPage } from './components/ChannelGrowthPage';
import { IslamicCreatorPage } from './components/IslamicCreatorPage';

const UI_LANG_KEY = 'super_youtube_studio_uilang_v1';

export default function App() {
  const [uiLang, setUiLang] = useState<UILanguage>(() => {
    try {
      return localStorage.getItem(UI_LANG_KEY) === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  const [activePage, setActivePage] = useState<StudioPage>('home');
  const [prefill, setPrefill] = useState<StudioPrefill | null>(null);

  const { projects, saveProject, deleteProject } = useStudioProjects();

  useEffect(() => {
    try {
      localStorage.setItem(UI_LANG_KEY, uiLang);
    } catch {
      // ignore
    }
    document.documentElement.lang = uiLang;
    document.documentElement.dir = 'ltr';
  }, [uiLang]);

  const handleNavigate = (page: StudioPage, nextPrefill?: StudioPrefill) => {
    if (nextPrefill) {
      setPrefill(nextPrefill);
    }
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: {
    id: StudioPage;
    label: string;
    fullLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'home',
      label: STUDIO_COPY.nav.home[uiLang],
      fullLabel: STUDIO_COPY.navFull.home[uiLang],
      icon: Home,
    },
    {
      id: 'seo',
      label: STUDIO_COPY.nav.seo[uiLang],
      fullLabel: STUDIO_COPY.navFull.seo[uiLang],
      icon: Search,
    },
    {
      id: 'content',
      label: STUDIO_COPY.nav.content[uiLang],
      fullLabel: STUDIO_COPY.navFull.content[uiLang],
      icon: Sparkles,
    },
    {
      id: 'growth',
      label: STUDIO_COPY.nav.growth[uiLang],
      fullLabel: STUDIO_COPY.navFull.growth[uiLang],
      icon: TrendingUp,
    },
    {
      id: 'islamic',
      label: STUDIO_COPY.nav.islamic[uiLang],
      fullLabel: STUDIO_COPY.navFull.islamic[uiLang],
      icon: MoonStar,
    },
  ];

  const isIslamicMode = activePage === 'islamic';

  return (
    <div
      className={`min-h-screen text-[#FAFAFA] flex flex-col lg:flex-row transition-colors duration-200 ${
        isIslamicMode ? 'bg-[#04100C]' : 'bg-[#09090B]'
      }`}
    >
      {/* Desktop Creator Sidebar (lg+) */}
      <aside
        className={`hidden lg:flex lg:w-[256px] lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:sticky lg:top-0 lg:h-screen lg:p-5 transition-colors duration-200 ${
          isIslamicMode
            ? 'lg:border-[#D4AF37]/20 lg:bg-[#05140F]'
            : 'lg:border-white/10 lg:bg-[#0D0D10]'
        }`}
      >
        <div>
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap cursor-pointer"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E11D48] text-white shrink-0">
              <Play className="h-4 w-4 fill-white" />
            </span>
            <span className="font-display text-sm font-extrabold tracking-wide text-white">
              SUPER YOUTUBE STUDIO
            </span>
          </button>

          {/* 4 Main Pages + Dedicated Islamic Creator Mode */}
          <nav aria-label="Creator Studios" className="mt-8 space-y-1.5">
            {navItems.slice(0, 4).map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`flex w-full min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#E11D48] text-white font-semibold'
                      : 'text-[#A1A1AA] hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.fullLabel}</span>
                </button>
              );
            })}

            <div className="my-3 border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => handleNavigate('islamic')}
                className={`flex w-full min-h-[46px] items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isIslamicMode
                    ? 'border-[#D4AF37] bg-[#059669] text-white'
                    : 'border-[#D4AF37]/30 bg-[#071D15] text-[#F3D88B] hover:border-[#D4AF37] hover:bg-[#0A291E]'
                }`}
              >
                <MoonStar className="h-4 w-4 shrink-0 text-[#F3D88B]" />
                <span className="truncate">{STUDIO_COPY.navFull.islamic[uiLang]}</span>
              </button>
            </div>
          </nav>
        </div>

        {/* Sidebar Bottom Controls: Saved count, Language & PWA Install */}
        <div className="space-y-3 border-t border-white/10 pt-4">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>{uiLang === 'hi' ? 'सेव्ड प्रोजेक्ट्स' : 'Saved Projects'}</span>
            <span className="font-mono-num font-semibold text-[#D4AF37]">
              {projects.length}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-[#09090B] p-1">
            <button
              type="button"
              onClick={() => setUiLang('en')}
              className={`min-h-[34px] rounded-md text-xs font-semibold cursor-pointer ${
                uiLang === 'en'
                  ? 'bg-white/15 text-white'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setUiLang('hi')}
              className={`min-h-[34px] rounded-md text-xs font-semibold cursor-pointer ${
                uiLang === 'hi'
                  ? 'bg-white/15 text-white'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              हिंदी
            </button>
          </div>

          <StudioPWAInstallButton uiLang={uiLang} fullWidth />
        </div>
      </aside>

      {/* Right Main Column */}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-x-clip">
        {/* Ambient Golden Background Branding */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden select-none lg:left-[256px]"
        >
          <span className="deen-bg-watermark px-6 text-center text-4xl font-bold tracking-[0.22em] whitespace-nowrap sm:text-6xl lg:text-7xl">
            Deen with Iqbal
          </span>
        </div>

        {/* Top Bar (Compact 52px on mobile, clean Breadcrumb + Action on desktop) */}
        <header
          className={`sticky top-0 z-30 h-[52px] border-b backdrop-blur-md transition-colors duration-200 ${
            isIslamicMode
              ? 'border-[#D4AF37]/20 bg-[#04100C]/95'
              : 'border-white/10 bg-[#09090B]/95'
          }`}
        >
          <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
            {/* Mobile Brand / Desktop Breadcrumb */}
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => handleNavigate('home')}
                className="flex lg:hidden items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#E11D48] text-white">
                  <Play className="h-3.5 w-3.5 fill-white" />
                </span>
                <span className="font-display text-sm font-extrabold tracking-wide text-white">
                  SUPER YOUTUBE STUDIO
                </span>
              </button>

              <div className="hidden lg:flex items-center gap-2 text-xs text-[#A1A1AA]">
                <span>Studio</span>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-white">
                  {STUDIO_COPY.navFull[activePage][uiLang]}
                </span>
              </div>
            </div>

            {/* Centered Golden Brand Signature (Desktop) */}
            <div className="hidden lg:flex items-center justify-center pointer-events-none select-none">
              <span className="deen-gold-text text-base font-bold tracking-[0.18em]">
                Deen with Iqbal
              </span>
            </div>

            {/* Single Contextual Action */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setUiLang(uiLang === 'en' ? 'hi' : 'en')}
                className="lg:hidden min-h-[36px] rounded-lg border border-white/15 bg-[#121216] px-3 text-xs font-semibold text-[#D4AF37] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {uiLang === 'en' ? 'हिंदी' : 'EN'}
              </button>

              <button
                type="button"
                onClick={() =>
                  handleNavigate(activePage === 'seo' ? 'content' : 'seo', {
                    format: 'shorts',
                  })
                }
                className="hidden lg:inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#E11D48] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#F43F5E] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {activePage === 'seo'
                    ? uiLang === 'hi'
                      ? 'AI स्क्रिप्ट स्टूडियो'
                      : 'Open Content Studio'
                    : uiLang === 'hi'
                      ? 'नया SEO पैक'
                      : 'New SEO Pack'}
                </span>
              </button>
            </div>
          </div>
        </header>

        <StudioOfflineBanner uiLang={uiLang} />

        {/* Page Content with Smooth Motion Transitions */}
        <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-24 sm:px-6 lg:pb-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activePage === 'home' && (
                <HomeDashboardPage
                  uiLang={uiLang}
                  onToggleUiLang={setUiLang}
                  projects={projects}
                  onDeleteProject={deleteProject}
                  onNavigate={handleNavigate}
                />
              )}

              {activePage === 'seo' && (
                <SEOStudioPage
                  uiLang={uiLang}
                  prefill={prefill}
                  onClearPrefill={() => setPrefill(null)}
                  onSaveProject={saveProject}
                  onNavigate={handleNavigate}
                />
              )}

              {activePage === 'content' && (
                <ContentStudioPage
                  uiLang={uiLang}
                  prefill={prefill}
                  onClearPrefill={() => setPrefill(null)}
                  onSaveProject={saveProject}
                />
              )}

              {activePage === 'growth' && (
                <ChannelGrowthPage
                  uiLang={uiLang}
                  onSaveProject={saveProject}
                  onNavigate={handleNavigate}
                />
              )}

              {activePage === 'islamic' && (
                <IslamicCreatorPage
                  uiLang={uiLang}
                  prefill={prefill}
                  onClearPrefill={() => setPrefill(null)}
                  onSaveProject={saveProject}
                />
              )}
            </motion.div>
          </AnimatePresence>

          {/* Elegant Golden Brand Signature */}
          <footer className="mt-8 flex items-center justify-center border-t border-[#D4AF37]/15 pt-5 pb-2 select-none">
            <span className="deen-gold-text text-sm font-bold tracking-[0.22em] sm:text-base">
              Deen with Iqbal
            </span>
          </footer>
        </main>
      </div>

      {/* Fixed Mobile Bottom Navigation Bar — 4 Main Pages + Islamic Creator Mode (60px height; total sticky <= 14%) */}
      <nav
        aria-label="Mobile Navigation"
        className={`fixed bottom-0 inset-x-0 z-40 border-t backdrop-blur-md pb-safe lg:hidden ${
          isIslamicMode
            ? 'border-[#D4AF37]/25 bg-[#04100C]/95'
            : 'border-white/10 bg-[#09090B]/95'
        }`}
      >
        <div className="grid h-[60px] grid-cols-5 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            const isIslamicTab = item.id === 'islamic';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active
                    ? isIslamicTab
                      ? 'text-[#F3D88B]'
                      : 'text-[#E11D48]'
                    : isIslamicTab
                      ? 'text-[#34D399] hover:text-[#F3D88B]'
                      : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-semibold leading-none whitespace-nowrap">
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
