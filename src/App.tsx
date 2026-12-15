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
  Plus,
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
      label: uiLang === 'hi' ? 'होम' : 'Home',
      fullLabel: STUDIO_COPY.navFull.home[uiLang],
      icon: Home,
    },
    {
      id: 'islamic',
      label: uiLang === 'hi' ? 'इस्लामिक' : 'Islamic',
      fullLabel: STUDIO_COPY.navFull.islamic[uiLang],
      icon: MoonStar,
    },
    {
      id: 'seo',
      label: 'SEO',
      fullLabel: STUDIO_COPY.navFull.seo[uiLang],
      icon: Search,
    },
    {
      id: 'content',
      label: uiLang === 'hi' ? 'कंटेंट' : 'Content',
      fullLabel: STUDIO_COPY.navFull.content[uiLang],
      icon: Sparkles,
    },
    {
      id: 'growth',
      label: uiLang === 'hi' ? 'ग्रोथ' : 'Growth',
      fullLabel: STUDIO_COPY.navFull.growth[uiLang],
      icon: TrendingUp,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-[#111111] flex flex-col lg:flex-row">
      {/* Desktop Creator Sidebar (lg+) */}
      <aside className="hidden lg:flex lg:w-[264px] lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-[#E5E7EB] lg:bg-[#FFFFFF] lg:sticky lg:top-0 lg:h-screen lg:p-5">
        <div>
          {/* Premium Brand Identity */}
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="flex w-full items-center gap-3 text-left cursor-pointer"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D62828] text-white shadow-sm shrink-0">
              <Play className="h-4.5 w-4.5 fill-white" />
            </span>
            <div className="min-w-0">
              <div className="font-display text-sm font-extrabold tracking-tight text-[#111111] truncate">
                SUPER YOUTUBE STUDIO
              </div>
              <div className="deen-brand-text text-[11px] font-bold truncate">
                Deen with Iqbal
              </div>
            </div>
          </button>

          {/* Primary Red Create Video Button */}
          <button
            type="button"
            onClick={() =>
              handleNavigate('islamic', {
                islamicTool: 'islamic_shorts',
                animatedMode: 'story',
              })
            }
            className="mt-5 flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#D62828] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#B91C1C] cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>{uiLang === 'hi' ? 'नया वीडियो बनाएँ' : 'Create New Video'}</span>
          </button>

          {/* Navigation Links */}
          <nav aria-label="Creator Studios" className="mt-6 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              const isIslamic = item.id === 'islamic';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`flex w-full min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? isIslamic
                        ? 'bg-[#16834A] text-white font-semibold shadow-xs'
                        : 'bg-[#ECFDF3] text-[#16834A] font-semibold'
                      : 'text-[#666666] font-medium hover:bg-[#F5F5F5] hover:text-[#111111]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active
                        ? isIslamic
                          ? 'text-white'
                          : 'text-[#16834A]'
                        : isIslamic
                          ? 'text-[#16834A]'
                          : 'text-[#666666]'
                    }`}
                  />
                  <span className="truncate">{item.fullLabel}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Bottom Controls */}
        <div className="space-y-3 border-t border-[#E5E7EB] pt-4">
          <div className="flex items-center justify-between text-xs text-[#666666]">
            <span>{uiLang === 'hi' ? 'सेव्ड प्रोजेक्ट्स' : 'Saved Projects'}</span>
            <span className="font-mono-num font-bold text-[#16834A]">
              {projects.length}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-1">
            <button
              type="button"
              onClick={() => setUiLang('en')}
              className={`min-h-[34px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                uiLang === 'en'
                  ? 'bg-[#FFFFFF] text-[#111111] shadow-xs'
                  : 'text-[#666666] hover:text-[#111111]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setUiLang('hi')}
              className={`min-h-[34px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                uiLang === 'hi'
                  ? 'bg-[#FFFFFF] text-[#111111] shadow-xs'
                  : 'text-[#666666] hover:text-[#111111]'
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
        {/* Clean White Top Bar (56px height) */}
        <header className="sticky top-0 z-30 h-[56px] border-b border-[#E5E7EB] bg-[#FFFFFF]/95 backdrop-blur-md">
          <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
            {/* Mobile Brand / Desktop Breadcrumb */}
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => handleNavigate('home')}
                className="flex lg:hidden items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D62828] text-white shadow-xs">
                  <Play className="h-3.5 w-3.5 fill-white" />
                </span>
                <div className="text-left leading-tight">
                  <div className="font-display text-xs font-extrabold tracking-tight text-[#111111]">
                    SUPER YOUTUBE STUDIO
                  </div>
                  <div className="deen-brand-text text-[10px] font-bold">
                    Deen with Iqbal
                  </div>
                </div>
              </button>

              <div className="hidden lg:flex items-center gap-2 text-xs text-[#666666]">
                <span>Studio</span>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-[#111111]">
                  {STUDIO_COPY.navFull[activePage][uiLang]}
                </span>
              </div>
            </div>

            {/* Centered Brand Signature (Desktop) */}
            <div className="hidden lg:flex items-center justify-center select-none">
              <span className="deen-brand-text text-sm font-bold">
                Deen with Iqbal
              </span>
            </div>

            {/* Contextual Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setUiLang(uiLang === 'en' ? 'hi' : 'en')}
                className="lg:hidden min-h-[36px] rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#111111] hover:border-[#16834A] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {uiLang === 'en' ? 'हिंदी' : 'EN'}
              </button>

              <button
                type="button"
                onClick={() =>
                  handleNavigate('islamic', {
                    islamicTool: 'islamic_shorts',
                    animatedMode: 'story',
                  })
                }
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#D62828] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B91C1C] whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                <span className="hidden sm:inline">
                  {uiLang === 'hi' ? 'नया वीडियो' : 'Create Video'}
                </span>
                <span className="sm:hidden">
                  {uiLang === 'hi' ? 'वीडियो' : 'Create'}
                </span>
              </button>
            </div>
          </div>
        </header>

        <StudioOfflineBanner uiLang={uiLang} />

        {/* Page Content */}
        <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-24 sm:px-6 lg:pb-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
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

          {/* Clean Brand Footer */}
          <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-5 pb-2 text-xs text-[#666666]">
            <span className="deen-brand-text text-sm font-bold">
              Deen with Iqbal
            </span>
            <span>
              {uiLang === 'hi'
                ? 'SUPER YOUTUBE STUDIO · प्रामाणिक इस्लामिक क्रिएटर पोर्टल'
                : 'SUPER YOUTUBE STUDIO · Authentic Islamic Creator Portal'}
            </span>
          </footer>
        </main>
      </div>

      {/* Simple Android-Friendly White Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-[#E5E7EB] bg-[#FFFFFF]/98 backdrop-blur-md pb-safe lg:hidden shadow-[0_-2px_10px_rgba(0,0,0,0.04)]"
      >
        <div className="grid h-[62px] grid-cols-5 items-center">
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
                      ? 'text-[#16834A]'
                      : 'text-[#D62828]'
                    : 'text-[#666666] hover:text-[#111111]'
                }`}
              >
                <span
                  className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors ${
                    active
                      ? isIslamicTab
                        ? 'bg-[#ECFDF3]'
                        : 'bg-[#FEF2F2]'
                      : ''
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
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
