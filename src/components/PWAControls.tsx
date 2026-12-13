import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { Language } from '../types';
import { UI } from '../data/uiStrings';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'compact' | 'full';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const label = UI.actions.installApp[lang];

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#D4AF37] text-[#051B16] font-semibold transition-colors hover:bg-[#E5C158] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0 cursor-pointer ${
          variant === 'full' ? 'w-full px-5 py-3 text-sm min-h-[44px]' : 'px-3.5 py-2 text-xs min-h-[40px]'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </button>
    );
  }

  if (isIOS || variant === 'full') {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-lg border border-[#D4AF37]/40 bg-[#0A2620] text-[#E8CC75] font-medium transition-colors hover:bg-[#0F332B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0 cursor-pointer ${
            variant === 'full' ? 'w-full px-5 py-3 text-sm min-h-[44px]' : 'px-3.5 py-2 text-xs min-h-[40px]'
          }`}
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </button>

        {showGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-md rounded-2xl border border-[#D4AF37]/25 bg-[#0A2620] p-6 text-[#F4EFE2] shadow-2xl">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-lg font-semibold text-[#E8CC75]">
                  {lang === 'hi'
                    ? 'ऐप के रूप में इंस्टॉल करें (Android / iOS)'
                    : 'ایپ کے طور پر انسٹال کریں (Android / iOS)'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-[#A9BDB5] hover:bg-[#0F332B] hover:text-[#F4EFE2] cursor-pointer"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className={`mt-4 space-y-3 text-sm text-[#D6E0DC] ${lang === 'ur' ? 'urdu-body' : 'leading-relaxed'}`}>
                {isIOS ? (
                  <p>
                    {lang === 'hi'
                      ? '1. Safari के नीचे Share बटन दबाएँ। 2. नीचे स्क्रॉल कर "Add to Home Screen" चुनें। 3. "Add" पर टैप करें।'
                      : '1۔ Safari میں نیچے Share بٹن دبائیں۔ 2۔ نیچے اسکرول کر کے "Add to Home Screen" منتخب کریں۔ 3۔ "Add" پر ٹیپ کریں۔'}
                  </p>
                ) : (
                  <p>
                    {lang === 'hi'
                      ? 'Android Chrome में ऊपर दाईं ओर 3-डॉट मेन्यू खोलें और "Install App" या "Add to Home screen" चुनें। इंस्टॉल होने के बाद यह ऐप ऑफ़लाइन भी तेज़ी से चलेगा।'
                      : 'Android Chrome میں اوپر مینو (تین نقطے) کھولیں اور "Install App" یا "Add to Home screen" منتخب کریں۔ انسٹال ہونے کے بعد یہ ایپ آف لائن بھی تیزی سے کام کرے گی۔'}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-lg bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#051B16] hover:bg-[#E5C158] cursor-pointer"
              >
                {lang === 'hi' ? 'ठीक है' : 'ٹھیک ہے'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC<{ lang: Language }> = ({ lang }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="border-b border-[#D4AF37]/30 bg-[#143328] px-4 py-2 text-center text-xs text-[#E8CC75]"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-2">
        <WifiOff className="h-3.5 w-3.5 shrink-0" />
        <span>{UI.offline.banner[lang]}</span>
      </div>
    </div>
  );
};
