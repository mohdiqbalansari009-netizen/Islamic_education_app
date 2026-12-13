import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  CheckCircle2,
  Copy,
  Download,
  DownloadCloud,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Language, Lesson } from '../types';
import { getSourceKindLabel, UI } from '../data/uiStrings';
import {
  buildLessonShareText,
  copyToClipboard,
  getWhatsAppHref,
} from '../utils/share';
import { GeometricDivider, MediaFrame } from './IslamicOrnaments';

interface LessonDetailViewProps {
  lesson: Lesson;
  lang: Language;
  isBookmarked: boolean;
  isCompleted: boolean;
  isOfflineSaved: boolean;
  onBack: () => void;
  onToggleBookmark: () => void;
  onToggleComplete: () => void;
  onToggleOffline: () => void;
  speakingId: string | null;
  speechSupported: boolean;
  onSpeak: (id: string, text: string, langCode: 'hi' | 'ur' | 'ar') => void;
}

export const LessonDetailView: React.FC<LessonDetailViewProps> = ({
  lesson,
  lang,
  isBookmarked,
  isCompleted,
  isOfflineSaved,
  onBack,
  onToggleBookmark,
  onToggleComplete,
  onToggleOffline,
  speakingId,
  speechSupported,
  onSpeak,
}) => {
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md');
  const [copied, setCopied] = useState(false);

  const shareText = buildLessonShareText(lesson, lang);
  const whatsappUrl = getWhatsAppHref(shareText);

  const fullAudioText = [
    lesson.title[lang],
    lesson.summary[lang],
    ...lesson.sections.map((s) => `${s.heading[lang]}। ${s.body[lang]}`),
  ].join(' ');

  const speechKey = `lesson-${lesson.id}-${lang}`;
  const isSpeakingThis = speakingId === speechKey;

  const bodySizeClass =
    fontScale === 'sm'
      ? lang === 'ur'
        ? 'text-[15px]'
        : 'text-sm'
      : fontScale === 'lg'
        ? lang === 'ur'
          ? 'text-xl'
          : 'text-lg'
        : lang === 'ur'
          ? 'text-[17px]'
          : 'text-base';

  const handleCopy = async () => {
    const ok = await copyToClipboard(shareText);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="mx-auto max-w-4xl pb-12">
      {/* Back navigation */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#E8CC75] hover:text-[#F4EFE2] transition-colors cursor-pointer"
        >
          {lang === 'ur' ? (
            <ArrowRight className="h-4 w-4" />
          ) : (
            <ArrowLeft className="h-4 w-4" />
          )}
          <span>{UI.actions.back[lang]}</span>
        </button>

        {/* Font size segmented control */}
        <div
          className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/20 bg-[#0A2620] p-1"
          aria-label={UI.actions.fontSize[lang]}
        >
          {(['sm', 'md', 'lg'] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setFontScale(sz)}
              className={`min-h-[34px] min-w-[36px] rounded-md px-2 text-xs font-semibold transition-colors cursor-pointer ${
                fontScale === sz
                  ? 'bg-[#D4AF37] text-[#051B16]'
                  : 'text-[#A9BDB5] hover:text-[#F4EFE2]'
              }`}
            >
              {sz === 'sm' ? 'A-' : sz === 'md' ? 'A' : 'A+'}
            </button>
          ))}
        </div>
      </div>

      {/* Main Lesson Card */}
      <article className="overflow-hidden rounded-2xl border border-[#D4AF37]/20 bg-[#0A2620]">
        {lesson.image && (
          <MediaFrame
            src={lesson.image}
            alt={lesson.title[lang]}
            aspectClass="aspect-[16/7] sm:aspect-[21/8]"
          >
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A2620] via-[#051B16]/45 to-transparent" />
          </MediaFrame>
        )}

        <div className="p-5 sm:p-8 lg:p-10">
          {/* Unboxed Metadata Line */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#E8CC75]">
            <span>{lesson.era[lang]}</span>
            {lesson.hijriDate && (
              <>
                <span aria-hidden="true" className="text-[#D4AF37]/40">·</span>
                <span className="tabular-nums text-[#D6E0DC]">
                  {lesson.hijriDate[lang]}
                </span>
              </>
            )}
            <span aria-hidden="true" className="text-[#D4AF37]/40">·</span>
            <span className="tabular-nums text-[#A9BDB5]">
              {lesson.readMinutes} {UI.authenticity.minRead[lang]}
            </span>
          </div>

          <h1
            className={`mt-3 font-bold text-[#F8F3E6] text-balance ${
              lang === 'ur'
                ? 'urdu-heading text-2xl sm:text-3xl'
                : 'text-2xl sm:text-3xl leading-snug'
            }`}
          >
            {lesson.title[lang]}
          </h1>
          <p
            className={`mt-2 text-[#A9BDB5] ${
              lang === 'ur' ? 'urdu-body text-base' : 'text-sm sm:text-base'
            }`}
          >
            {lesson.subtitle[lang]}
          </p>

          {/* Action Toolbar */}
          <div className="mt-6 flex flex-wrap items-center gap-2 border-y border-[#D4AF37]/15 py-4">
            {speechSupported && (
              <button
                type="button"
                onClick={() => onSpeak(speechKey, fullAudioText, lang)}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSpeakingThis
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#051B16]'
                    : 'border-[#D4AF37]/30 bg-[#0F332B] text-[#F4EFE2] hover:border-[#D4AF37]/60'
                }`}
              >
                {isSpeakingThis ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
                <span>
                  {isSpeakingThis
                    ? UI.actions.stopAudio[lang]
                    : UI.actions.listen[lang]}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleBookmark}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isBookmarked
                  ? 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#E8CC75]'
                  : 'border-[#D4AF37]/20 text-[#D6E0DC] hover:bg-[#0F332B]'
              }`}
            >
              {isBookmarked ? (
                <BookmarkCheck className="h-4 w-4" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
              <span>
                {isBookmarked
                  ? UI.actions.bookmarked[lang]
                  : UI.actions.bookmark[lang]}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleOffline}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isOfflineSaved
                  ? 'border-[#7FD1AE]/40 bg-[#7FD1AE]/10 text-[#7FD1AE]'
                  : 'border-[#D4AF37]/20 text-[#D6E0DC] hover:bg-[#0F332B]'
              }`}
            >
              {isOfflineSaved ? (
                <DownloadCloud className="h-4 w-4" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>
                {isOfflineSaved
                  ? UI.actions.savedOffline[lang]
                  : UI.actions.downloadOffline[lang]}
              </span>
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#D4AF37]/20 px-3.5 py-2 text-xs font-medium text-[#D6E0DC] transition-colors hover:bg-[#0F332B] hover:text-[#E8CC75] whitespace-nowrap shrink-0"
            >
              <Share2 className="h-4 w-4" />
              <span>{UI.actions.shareWhatsApp[lang]}</span>
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#D4AF37]/20 px-3.5 py-2 text-xs font-medium text-[#D6E0DC] transition-colors hover:bg-[#0F332B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <Check className="h-4 w-4 text-[#7FD1AE]" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>{copied ? UI.actions.copied[lang] : UI.actions.copyRef[lang]}</span>
            </button>
          </div>

          {/* Summary */}
          <p
            className={`mt-6 text-[#E8ECEA] ${bodySizeClass} ${
              lang === 'ur' ? 'urdu-body' : 'leading-[1.8]'
            }`}
          >
            {lesson.summary[lang]}
          </p>

          <GeometricDivider />

          {/* Structured Lesson Sections */}
          <div className="space-y-8">
            {lesson.sections.map((section, idx) => (
              <section key={idx} className="space-y-4">
                <h2
                  className={`font-semibold text-[#E8CC75] ${
                    lang === 'ur'
                      ? 'urdu-heading text-xl sm:text-2xl'
                      : 'text-lg sm:text-xl'
                  }`}
                >
                  {section.heading[lang]}
                </h2>

                <p
                  className={`text-[#F4EFE2]/95 ${bodySizeClass} ${
                    lang === 'ur' ? 'urdu-body' : 'leading-[1.85]'
                  }`}
                >
                  {section.body[lang]}
                </p>

                {section.arabicQuote && (
                  <div className="my-5 rounded-xl border border-[#D4AF37]/25 bg-[#061C17] px-5 py-5 text-center">
                    <p
                      lang="ar"
                      dir="rtl"
                      className="font-arabic text-2xl sm:text-[1.75rem] leading-[2.1] text-[#F8F3E6]"
                    >
                      {section.arabicQuote}
                    </p>
                    {section.arabicQuoteSource && (
                      <p className="mt-2 text-xs text-[#E8CC75]">
                        {section.arabicQuoteSource}
                      </p>
                    )}
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* Key Historical Takeaways */}
          <div className="mt-9 rounded-xl border border-[#D4AF37]/20 bg-[#07201A] p-5 sm:p-6">
            <h3
              className={`font-semibold text-[#E8CC75] ${
                lang === 'ur' ? 'urdu-heading text-lg' : 'text-base'
              }`}
            >
              {UI.authenticity.keyPointsHeading[lang]}
            </h3>
            <ul className="mt-3 space-y-2.5">
              {lesson.keyTakeaways.map((point, idx) => (
                <li
                  key={idx}
                  className={`flex items-start gap-3 text-[#F4EFE2]/90 ${
                    lang === 'ur' ? 'urdu-body text-sm sm:text-base' : 'text-sm leading-relaxed'
                  }`}
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rotate-45 bg-[#D4AF37]" />
                  <span>{point[lang]}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Disputed Historical Report Notice (if applicable) */}
          {lesson.disputedNote && (
            <div className="mt-6 rounded-xl border border-[#E5B84B]/35 bg-[#19281D] p-5 sm:p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F0CB6B]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{UI.authenticity.disputedHeading[lang]}</span>
              </div>
              <p
                className={`mt-2.5 text-[#E5DFCD] ${
                  lang === 'ur' ? 'urdu-body text-sm' : 'text-sm leading-relaxed'
                }`}
              >
                {lesson.disputedNote[lang]}
              </p>
            </div>
          )}

          {/* Verified Sources & Citations Section */}
          <div className="mt-8 border-t border-[#D4AF37]/20 pt-6">
            <h3
              className={`font-semibold text-[#E8CC75] ${
                lang === 'ur' ? 'urdu-heading text-lg' : 'text-base'
              }`}
            >
              {UI.authenticity.sourcesHeading[lang]}
            </h3>
            <div className="mt-4 divide-y divide-[#D4AF37]/10 rounded-xl border border-[#D4AF37]/15 bg-[#061C17]">
              {lesson.sources.map((src, idx) => (
                <div
                  key={idx}
                  className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <div>
                    <div className="text-xs font-semibold text-[#E8CC75]">
                      {getSourceKindLabel(src.kind, lang)}
                    </div>
                    <div
                      className={`mt-0.5 text-[#F4EFE2] ${
                        lang === 'ur' ? 'urdu-body text-sm' : 'text-sm'
                      }`}
                    >
                      {src.label[lang]}
                    </div>
                  </div>
                  <div className="text-xs text-[#A9BDB5] tabular-nums sm:text-end">
                    {src.reference}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mark Lesson Complete CTA */}
          <div className="mt-8 flex flex-col gap-3 border-t border-[#D4AF37]/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#A9BDB5]">
              {lang === 'hi'
                ? 'अपनी अध्ययन प्रगति ट्रैक करने के लिए इस पाठ को पूर्ण चिह्नित करें।'
                : 'اپنی تعلیمی پیش رفت محفوظ کرنے کے لیے اس سبق کو مکمل نشان زد کریں۔'}
            </p>
            <button
              type="button"
              onClick={onToggleComplete}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isCompleted
                  ? 'border border-[#7FD1AE]/40 bg-[#7FD1AE]/15 text-[#7FD1AE]'
                  : 'bg-[#D4AF37] text-[#051B16] hover:bg-[#E5C158]'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {isCompleted
                  ? UI.actions.completed[lang]
                  : UI.actions.markComplete[lang]}
              </span>
            </button>
          </div>
        </div>
      </article>
    </div>
  );
};
