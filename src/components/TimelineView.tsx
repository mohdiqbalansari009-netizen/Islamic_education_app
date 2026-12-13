import React, { useState } from 'react';
import { AlertCircle, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { ISLAMIC_TIMELINE } from '../data/timelineAndQuizData';
import { getSourceKindLabel, UI } from '../data/uiStrings';
import { Language } from '../types';

interface TimelineViewProps {
  lang: Language;
  onOpenLesson: (lessonId: string) => void;
}

export const TimelineView: React.FC<TimelineViewProps> = ({
  lang,
  onOpenLesson,
}) => {
  const [filter, setFilter] = useState<'all' | 'verified' | 'variation'>('all');

  const events = ISLAMIC_TIMELINE.filter((ev) => {
    if (filter === 'verified') return ev.dateStatus === 'verified';
    if (filter === 'variation') return ev.dateStatus === 'scholarly_variation';
    return true;
  });

  return (
    <section className="mx-auto max-w-5xl pb-12">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#E8CC75]">
            {lang === 'hi'
              ? 'कालक्रम · हिजरी व ईस्वी इतिहास'
              : 'زمانی ترتیب · ہجری اور عیسوی تاریخ'}
          </p>
          <h1
            className={`mt-2 font-bold text-[#F8F3E6] ${
              lang === 'ur'
                ? 'urdu-heading text-2xl sm:text-3xl'
                : 'text-2xl sm:text-3xl'
            }`}
          >
            {UI.timeline.title[lang]}
          </h1>
          <p
            className={`mt-2 max-w-2xl text-[#A9BDB5] ${
              lang === 'ur' ? 'urdu-body text-sm' : 'text-sm leading-relaxed'
            }`}
          >
            {UI.timeline.subtitle[lang]}
          </p>
        </div>

        {/* Interactive Filter Segmented Control */}
        <div className="flex items-center gap-1 self-start rounded-lg border border-[#D4AF37]/20 bg-[#0A2620] p-1">
          {[
            { id: 'all', label: lang === 'hi' ? 'सभी' : 'تمام' },
            { id: 'verified', label: UI.timeline.verifiedDate[lang] },
            { id: 'variation', label: lang === 'hi' ? 'मतभेद वाली तिथियाँ' : 'اختلافی تواریخ' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as 'all' | 'verified' | 'variation')}
              className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#D4AF37] text-[#051B16]'
                  : 'text-[#A9BDB5] hover:text-[#F4EFE2]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chronological Timeline List */}
      <div className="space-y-4">
        {events.map((ev) => (
          <article
            key={ev.id}
            className="rounded-2xl border border-[#D4AF37]/15 bg-[#0A2620] p-5 sm:p-6 transition-colors hover:border-[#D4AF37]/35"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[210px_1fr]">
              {/* Left Chronology Column */}
              <div className="border-b border-[#D4AF37]/10 pb-3 md:border-b-0 md:border-e md:pb-0 md:pe-5">
                <div className="text-sm font-semibold text-[#E8CC75] tabular-nums">
                  {ev.hijriYear[lang]}
                </div>
                <div className="mt-1 text-xs text-[#A9BDB5] tabular-nums">
                  {ev.gregorianYear}
                </div>
                <div className="mt-3 flex items-center gap-1.5 text-xs">
                  {ev.dateStatus === 'verified' ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#7FD1AE] shrink-0" />
                      <span className="text-[#7FD1AE]">
                        {UI.timeline.verifiedDate[lang]}
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-3.5 w-3.5 text-[#F0CB6B] shrink-0" />
                      <span className="text-[#F0CB6B]">
                        {UI.timeline.scholarlyVariation[lang]}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Right Narrative Column */}
              <div>
                <h2
                  className={`font-semibold text-[#F8F3E6] ${
                    lang === 'ur' ? 'urdu-heading text-lg sm:text-xl' : 'text-lg'
                  }`}
                >
                  {ev.title[lang]}
                </h2>
                <p
                  className={`mt-2 text-[#E5ECE9] ${
                    lang === 'ur' ? 'urdu-body text-sm sm:text-base' : 'text-sm leading-relaxed'
                  }`}
                >
                  {ev.summary[lang]}
                </p>
                <p
                  className={`mt-2 text-[#A9BDB5] ${
                    lang === 'ur' ? 'urdu-body text-xs sm:text-sm' : 'text-xs sm:text-sm leading-relaxed'
                  }`}
                >
                  {ev.background[lang]}
                </p>

                {ev.variationNote && (
                  <p className="mt-3 rounded-lg border border-[#F0CB6B]/25 bg-[#16271C] px-3.5 py-2.5 text-xs text-[#F0CB6B]">
                    {ev.variationNote[lang]}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#D4AF37]/10 pt-3 text-xs">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[#A9BDB5]">
                    <span className="font-medium text-[#E8CC75]">
                      {getSourceKindLabel(ev.sourceKind, lang)}
                    </span>
                    <span aria-hidden="true" className="text-[#D4AF37]/40">·</span>
                    <span className="tabular-nums">{ev.reference}</span>
                  </div>

                  {ev.linkedLessonId && (
                    <button
                      type="button"
                      onClick={() => onOpenLesson(ev.linkedLessonId!)}
                      className="inline-flex min-h-[36px] items-center gap-1 font-medium text-[#E8CC75] hover:text-[#F8F3E6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{UI.actions.readLesson[lang]}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
