import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  DownloadCloud,
} from 'lucide-react';
import { getSourceKindLabel, UI } from '../data/uiStrings';
import { Language, Lesson, LessonCategory, UserProgress } from '../types';
import { MediaFrame } from './IslamicOrnaments';

interface CategoryListViewProps {
  category: LessonCategory;
  lessons: Lesson[];
  lang: Language;
  progress: UserProgress;
  onSelectLesson: (lessonId: string) => void;
}

const CATEGORY_META: Record<
  LessonCategory,
  { kicker: { hi: string; ur: string }; title: { hi: string; ur: string }; desc: { hi: string; ur: string } }
> = {
  seerah: {
    kicker: {
      hi: 'पैग़ंबर मुहम्मद ﷺ का पाक जीवन',
      ur: 'نبی کریم ﷺ کی حیاتِ طیبہ',
    },
    title: {
      hi: 'सीरत-उन-नबी ﷺ',
      ur: 'سیرت النبی ﷺ',
    },
    desc: {
      hi: 'जन्म और बचपन से लेकर पहली वही, मक्का का धैर्य, मदीना की हिजरत और हज्जतुल विदा तक का प्रामाणिक विवरण।',
      ur: 'ولادت اور بچپن سے لے کر پہلی وحی، مکی دور کے صبر، ہجرتِ مدینہ اور حجۃ الوداع تک کا مستند بیان۔',
    },
  },
  history: {
    kicker: {
      hi: 'अंबिया, सहाबा, ख़िलाफ़त और सभ्यता',
      ur: 'انبیاء، صحابہ، خلافت اور تہذیب',
    },
    title: {
      hi: 'इस्लामी इतिहास',
      ur: 'اسلامی تاریخ',
    },
    desc: {
      hi: 'अंबिया-ए-किराम, ख़ुल्फ़ा-ए-राशिदीन, क़ुरआन का संकलन और इस्लामी ज्ञान व सभ्यता का विश्वसनीय अध्ययन।',
      ur: 'انبیاء کرام، خلفائے راشدین، جمعِ قرآن اور اسلامی علم و تہذیب کا مستند مطالعہ۔',
    },
  },
  battles: {
    kicker: {
      hi: 'ग़ज़वात व ऐतिहासिक शांति संधियाँ',
      ur: 'غزوات اور تاریخی معاہدے',
    },
    title: {
      hi: 'ग़ज़वात व संधियाँ',
      ur: 'غزوات و معاہدے',
    },
    desc: {
      hi: 'बद्र, उहुद, ख़ंदक़, सुलह-ए-हुदैबिया और फ़तह-ए-मक्का—सहीह बुखारी और क़ुरआन के स्पष्ट संदर्भों के साथ।',
      ur: 'بدر، احد، خندق، صلحِ حدیبیہ اور فتحِ مکہ—صحیح بخاری اور قرآن مجید کے واضح حوالوں کے ساتھ۔',
    },
  },
  personalities: {
    kicker: {
      hi: 'ख़ुल्फ़ा-ए-राशिदीन, उम्महातुल मोमिनीन व मुहद्दिसीन',
      ur: 'خلفائے راشدین، امہات المؤمنین اور محدثین',
    },
    title: {
      hi: 'महान इस्लामी हस्तियाँ',
      ur: 'مشہور اسلامی شخصیات',
    },
    desc: {
      hi: 'हज़रत अबू बक्र, उमर, उस्मान, अली (रज़ि.), हज़रत ख़दीजा व आइशा (रज़ि.) और इमाम बुखारी (रह.) का प्रमाणित जीवन।',
      ur: 'حضرت ابوبکر، عمر، عثمان، علی رضی اللہ عنہم، حضرت خدیجہ و عائشہ رضی اللہ عنہما اور امام بخاری رحمہ اللہ کا مستند تذکرہ۔',
    },
  },
};

export const CategoryListView: React.FC<CategoryListViewProps> = ({
  category,
  lessons,
  lang,
  progress,
  onSelectLesson,
}) => {
  const meta = CATEGORY_META[category];

  return (
    <section className="mx-auto max-w-6xl pb-12">
      <div className="mb-8">
        <p className="text-xs font-medium text-[#E8CC75]">
          {meta.kicker[lang]}
        </p>
        <h1
          className={`mt-2 font-bold text-[#F8F3E6] ${
            lang === 'ur'
              ? 'urdu-heading text-2xl sm:text-3xl'
              : 'text-2xl sm:text-3xl'
          }`}
        >
          {meta.title[lang]}
        </h1>
        <p
          className={`mt-2 max-w-2xl text-[#A9BDB5] ${
            lang === 'ur' ? 'urdu-body text-sm' : 'text-sm leading-relaxed'
          }`}
        >
          {meta.desc[lang]}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {lessons.map((lesson, idx) => {
          const isCompleted = progress.completedLessonIds.includes(lesson.id);
          const isBookmarked = progress.bookmarkedLessonIds.includes(lesson.id);
          const isOffline = progress.offlineLessonIds.includes(lesson.id);
          const primarySource = lesson.sources[0];

          return (
            <article
              key={lesson.id}
              onClick={() => onSelectLesson(lesson.id)}
              className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/20 bg-[#0A2620] transition-colors hover:border-[#D4AF37]/45"
            >
              {lesson.image && (
                <MediaFrame
                  src={lesson.image}
                  alt={lesson.title[lang]}
                  aspectClass="aspect-[16/8]"
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A2620] via-transparent to-transparent" />
                </MediaFrame>
              )}

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  {/* Clean Unboxed Metadata */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A9BDB5]">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-semibold text-[#E8CC75] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span>{lesson.era[lang]}</span>
                      <span aria-hidden="true" className="text-[#D4AF37]/40">·</span>
                      <span className="tabular-nums">
                        {lesson.readMinutes} {UI.authenticity.minRead[lang]}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isOffline && (
                        <DownloadCloud
                          className="h-3.5 w-3.5 text-[#7FD1AE]"
                          aria-label={UI.actions.savedOffline[lang]}
                        />
                      )}
                      {isBookmarked && (
                        <BookmarkCheck
                          className="h-3.5 w-3.5 text-[#E8CC75]"
                          aria-label={UI.actions.bookmarked[lang]}
                        />
                      )}
                      {isCompleted && (
                        <CheckCircle2
                          className="h-3.5 w-3.5 text-[#7FD1AE]"
                          aria-label={UI.actions.completed[lang]}
                        />
                      )}
                    </div>
                  </div>

                  <h2
                    className={`mt-3 font-semibold text-[#F8F3E6] group-hover:text-[#E8CC75] transition-colors ${
                      lang === 'ur'
                        ? 'urdu-heading text-lg sm:text-xl'
                        : 'text-lg leading-snug'
                    }`}
                  >
                    {lesson.title[lang]}
                  </h2>

                  <p
                    className={`mt-2 line-clamp-3 text-[#C2D0CA] ${
                      lang === 'ur' ? 'urdu-body text-sm' : 'text-sm leading-relaxed'
                    }`}
                  >
                    {lesson.summary[lang]}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#D4AF37]/15 pt-4 text-xs">
                  {primarySource && (
                    <span className="truncate text-[#A9BDB5] max-w-[70%]">
                      {getSourceKindLabel(primarySource.kind, lang)}
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1 font-semibold text-[#E8CC75] whitespace-nowrap shrink-0">
                    <span>{UI.actions.readLesson[lang]}</span>
                    {lang === 'ur' ? (
                      <ArrowLeft className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5" />
                    )}
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
