import React, { useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HadithEntry, Language } from '../types';
import { UI } from '../data/uiStrings';
import {
  buildHadithShareText,
  copyToClipboard,
  getWhatsAppHref,
} from '../utils/share';

interface HadithCardProps {
  hadith: HadithEntry;
  lang: Language;
  isBookmarked: boolean;
  isStudied?: boolean;
  onToggleBookmark: () => void;
  onMarkStudied?: () => void;
  speakingId: string | null;
  speechSupported: boolean;
  onSpeak: (id: string, text: string, langCode: 'hi' | 'ur' | 'ar') => void;
  featured?: boolean;
}

export const HadithCard: React.FC<HadithCardProps> = ({
  hadith,
  lang,
  isBookmarked,
  isStudied = false,
  onToggleBookmark,
  onMarkStudied,
  speakingId,
  speechSupported,
  onSpeak,
  featured = false,
}) => {
  const [copied, setCopied] = useState(false);

  const shareText = buildHadithShareText(hadith, lang);
  const whatsappUrl = getWhatsAppHref(shareText);
  const speakTranslationId = `${hadith.id}-${lang}`;
  const speakArabicId = `${hadith.id}-ar`;

  const handleCopy = async () => {
    const ok = await copyToClipboard(shareText);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <article
      className={`rounded-2xl border border-[#D4AF37]/20 bg-[#0A2620] p-5 sm:p-7 transition-colors ${
        featured ? 'islamic-geo-pattern' : ''
      }`}
      onClick={() => onMarkStudied?.()}
    >
      {/* Clean unboxed metadata header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4AF37]/15 pb-4">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#E8CC75]">
          <span className="font-semibold">
            {lang === 'hi' ? 'सहीह बुखारी (प्राथमिक स्रोत)' : 'صحیح بخاری (بنیادی ماخذ)'}
          </span>
          <span aria-hidden="true" className="text-[#D4AF37]/45">·</span>
          <span className="tabular-nums font-medium">
            {lang === 'hi'
              ? `हदीस ${hadith.hadithNumber}`
              : `حدیث نمبر ${hadith.hadithNumber}`}
          </span>
          <span aria-hidden="true" className="text-[#D4AF37]/45">·</span>
          <span className="text-[#A9BDB5]">{hadith.topic[lang]}</span>
          {isStudied && (
            <>
              <span aria-hidden="true" className="text-[#D4AF37]/45">·</span>
              <span className="text-[#7FD1AE]">
                {lang === 'hi' ? 'पढ़ी गई' : 'مطالعہ شدہ'}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleBookmark();
            }}
            aria-label={isBookmarked ? UI.actions.bookmarked[lang] : UI.actions.bookmark[lang]}
            className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg transition-colors cursor-pointer ${
              isBookmarked
                ? 'bg-[#D4AF37]/20 text-[#E8CC75]'
                : 'text-[#A9BDB5] hover:bg-[#0F332B] hover:text-[#F4EFE2]'
            }`}
          >
            {isBookmarked ? (
              <BookmarkCheck className="h-4 w-4" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Book & Chapter info */}
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 text-xs text-[#A9BDB5]">
        <div>
          <span className="text-[#E8CC75]/90">{hadith.bookName[lang]}</span>
          <span aria-hidden="true" className="mx-2 text-[#D4AF37]/40">/</span>
          <span>{hadith.chapterName[lang]}</span>
        </div>
        <span lang="ar" dir="rtl" className="font-arabic text-sm text-[#D4AF37]/80">
          {hadith.bookArabic}
        </span>
      </div>

      {/* Verified Arabic Original Text */}
      <div className="mt-5 rounded-xl border border-[#D4AF37]/20 bg-[#061C17] px-5 py-5 sm:px-6 sm:py-6">
        <p
          lang="ar"
          dir="rtl"
          className="font-arabic text-right text-2xl sm:text-[1.7rem] leading-[2.15] text-[#F8F3E6]"
        >
          {hadith.arabicText}
        </p>
      </div>

      {/* Hindi / Urdu Verified Translation */}
      <div className="mt-5">
        <p
          className={`text-[#F4EFE2] ${
            lang === 'ur'
              ? 'urdu-body text-base sm:text-lg'
              : 'font-hindi text-[15px] sm:text-base leading-relaxed'
          }`}
        >
          {hadith.translation[lang]}
        </p>
      </div>

      {/* Historical Context */}
      <div className="mt-4 border-t border-[#D4AF37]/10 pt-4">
        <p
          className={`text-[#A9BDB5] ${
            lang === 'ur' ? 'urdu-body text-sm' : 'text-sm leading-relaxed'
          }`}
        >
          {hadith.historicalContext[lang]}
        </p>
      </div>

      {/* Narrator & Exact Reference Edition */}
      <div className="mt-5 grid grid-cols-1 gap-2 border-t border-[#D4AF37]/15 pt-4 text-xs sm:grid-cols-2">
        <div>
          <span className="text-[#8DA89D]">{UI.dailyHadith.narratorLabel[lang]}: </span>
          <span className="text-[#F4EFE2] font-medium">{hadith.narrator[lang]}</span>
        </div>
        <div className="sm:text-end">
          <span className="text-[#8DA89D]">{UI.dailyHadith.referenceLabel[lang]}: </span>
          <span className="text-[#E8CC75] tabular-nums">
            {hadith.edition}, #{hadith.hadithNumber}
          </span>
        </div>
      </div>

      {/* Action Bar: Audio, Copy, WhatsApp */}
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#D4AF37]/10 pt-4">
        {speechSupported && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSpeak(
                  speakTranslationId,
                  `${hadith.translation[lang]}`,
                  lang
                );
              }}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                speakingId === speakTranslationId
                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#051B16]'
                  : 'border-[#D4AF37]/25 bg-[#0F332B] text-[#F4EFE2] hover:border-[#D4AF37]/50'
              }`}
            >
              {speakingId === speakTranslationId ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
              <span>
                {speakingId === speakTranslationId
                  ? UI.actions.stopAudio[lang]
                  : UI.actions.listen[lang]}
              </span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSpeak(speakArabicId, hadith.arabicText, 'ar');
              }}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                speakingId === speakArabicId
                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#051B16]'
                  : 'border-[#D4AF37]/20 bg-transparent text-[#E8CC75] hover:bg-[#0F332B]'
              }`}
            >
              {speakingId === speakArabicId ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
              <span>{lang === 'hi' ? 'अरबी सुनें' : 'عربی سنیں'}</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleCopy();
          }}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#D4AF37]/20 bg-transparent px-3.5 py-2 text-xs font-medium text-[#D6E0DC] transition-colors hover:bg-[#0F332B] hover:text-[#F4EFE2] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-[#7FD1AE]" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          <span>{copied ? UI.actions.copied[lang] : UI.actions.copyRef[lang]}</span>
        </button>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#D4AF37]/20 bg-transparent px-3.5 py-2 text-xs font-medium text-[#D6E0DC] transition-colors hover:bg-[#0F332B] hover:text-[#E8CC75] whitespace-nowrap shrink-0"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>{UI.actions.shareWhatsApp[lang]}</span>
        </a>
      </div>
    </article>
  );
};
