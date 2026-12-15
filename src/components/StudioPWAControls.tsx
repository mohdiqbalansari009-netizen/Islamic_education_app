import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { UILanguage } from '../types';
import { STUDIO_COPY } from '../data/studioCopy';

interface StudioPWAInstallButtonProps {
  uiLang: UILanguage;
  fullWidth?: boolean;
}

export const StudioPWAInstallButton: React.FC<StudioPWAInstallButtonProps> = ({
  uiLang,
  fullWidth = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const label = STUDIO_COPY.common.installApp[uiLang];

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#D62828] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B91C1C] whitespace-nowrap shrink-0 cursor-pointer shadow-sm ${
          fullWidth ? 'w-full' : ''
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#16834A] hover:text-[#16834A] whitespace-nowrap shrink-0 cursor-pointer ${
          fullWidth ? 'w-full' : ''
        }`}
      >
        <Download className="h-4 w-4 shrink-0 text-[#16834A]" />
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 text-[#111111] shadow-xl">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-display text-lg font-bold text-[#111111]">
                {uiLang === 'hi'
                  ? 'SUPER YOUTUBE STUDIO इंस्टॉल करें'
                  : 'Install SUPER YOUTUBE STUDIO'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-[#666666] hover:bg-[#F5F5F5] hover:text-[#111111] cursor-pointer"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#666666]">
              {isIOS
                ? uiLang === 'hi'
                  ? 'iPhone/iPad Safari में नीचे Share बटन दबाएँ और "Add to Home Screen" चुनें।'
                  : 'In Safari on iPhone/iPad, tap the Share button and choose "Add to Home Screen".'
                : uiLang === 'hi'
                  ? 'Android Chrome में ऊपर दाईं ओर मेन्यू (3 डॉट्स) खोलें और "Install app" या "Add to Home screen" पर टैप करें।'
                  : 'In Android Chrome, open the 3-dot browser menu and tap "Install app" or "Add to Home screen" for a native app experience.'}
            </p>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#D62828] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#B91C1C] cursor-pointer"
            >
              {uiLang === 'hi' ? 'समझ गया' : 'Got It'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const StudioOfflineBanner: React.FC<{ uiLang: UILanguage }> = ({
  uiLang,
}) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="border-b border-[#16834A]/20 bg-[#ECFDF3] px-4 py-2 text-center text-xs font-medium text-[#16834A]"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2">
        <WifiOff className="h-3.5 w-3.5 shrink-0" />
        <span>{STUDIO_COPY.common.offlineNotice[uiLang]}</span>
      </div>
    </div>
  );
};
