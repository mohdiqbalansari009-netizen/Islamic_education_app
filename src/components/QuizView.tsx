import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { QUIZ_QUESTIONS } from '../data/timelineAndQuizData';
import { getSourceKindLabel, UI } from '../data/uiStrings';
import { Language, UserProgress } from '../types';

type QuizCategoryFilter = 'all' | 'seerah' | 'bukhari' | 'battles' | 'personalities';

interface QuizViewProps {
  lang: Language;
  progress: UserProgress;
  onRecordScore: (categoryKey: string, score: number, total: number) => void;
}

export const QuizView: React.FC<QuizViewProps> = ({
  lang,
  progress,
  onRecordScore,
}) => {
  const [selectedCategory, setSelectedCategory] =
    useState<QuizCategoryFilter>('all');
  const [activeQuiz, setActiveQuiz] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [chosenOption, setChosenOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const questions = useMemo(() => {
    if (selectedCategory === 'all') return QUIZ_QUESTIONS;
    return QUIZ_QUESTIONS.filter((q) => q.category === selectedCategory);
  }, [selectedCategory]);

  const categories: { id: QuizCategoryFilter; label: string; count: number }[] = [
    {
      id: 'all',
      label: UI.quiz.allTopics[lang],
      count: QUIZ_QUESTIONS.length,
    },
    {
      id: 'seerah',
      label: UI.nav.seerah[lang],
      count: QUIZ_QUESTIONS.filter((q) => q.category === 'seerah').length,
    },
    {
      id: 'bukhari',
      label: UI.nav.bukhari[lang],
      count: QUIZ_QUESTIONS.filter((q) => q.category === 'bukhari').length,
    },
    {
      id: 'battles',
      label: UI.nav.battles[lang],
      count: QUIZ_QUESTIONS.filter((q) => q.category === 'battles').length,
    },
    {
      id: 'personalities',
      label: UI.nav.personalities[lang],
      count: QUIZ_QUESTIONS.filter((q) => q.category === 'personalities').length,
    },
  ];

  const startTest = (cat: QuizCategoryFilter) => {
    setSelectedCategory(cat);
    setCurrentIndex(0);
    setChosenOption(null);
    setScore(0);
    setFinished(false);
    setActiveQuiz(true);
  };

  const handleSelectOption = (optionIndex: number) => {
    if (chosenOption !== null) return;
    setChosenOption(optionIndex);
    if (optionIndex === questions[currentIndex].correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setChosenOption(null);
    } else {
      setFinished(true);
      onRecordScore(selectedCategory, score, questions.length);
    }
  };

  if (!activeQuiz) {
    return (
      <section className="mx-auto max-w-5xl pb-12">
        <div className="mb-8">
          <p className="text-xs font-medium text-[#E8CC75]">
            {lang === 'hi'
              ? 'मूल्यांकन · सत्यापित संदर्भों सहित'
              : 'جائزہ · مستند حوالہ جات کے ساتھ'}
          </p>
          <h1
            className={`mt-2 font-bold text-[#F8F3E6] ${
              lang === 'ur'
                ? 'urdu-heading text-2xl sm:text-3xl'
                : 'text-2xl sm:text-3xl'
            }`}
          >
            {UI.quiz.title[lang]}
          </h1>
          <p
            className={`mt-2 max-w-2xl text-[#A9BDB5] ${
              lang === 'ur' ? 'urdu-body text-sm' : 'text-sm leading-relaxed'
            }`}
          >
            {UI.quiz.subtitle[lang]}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const best = progress.quizScores[cat.id];
            return (
              <div
                key={cat.id}
                className="flex flex-col justify-between rounded-2xl border border-[#D4AF37]/20 bg-[#0A2620] p-6"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#A9BDB5] tabular-nums">
                    <span>
                      {cat.count}{' '}
                      {lang === 'hi' ? 'प्रश्न (MCQ)' : 'سوالات (MCQ)'}
                    </span>
                    {best && (
                      <span className="text-[#7FD1AE]">
                        {UI.quiz.bestScore[lang]}: {best.score}/{best.total}
                      </span>
                    )}
                  </div>
                  <h2
                    className={`mt-3 font-semibold text-[#F8F3E6] ${
                      lang === 'ur' ? 'urdu-heading text-xl' : 'text-lg'
                    }`}
                  >
                    {cat.label}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => startTest(cat.id)}
                  className="mt-6 w-full min-h-[44px] rounded-lg bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#051B16] transition-colors hover:bg-[#E5C158] cursor-pointer"
                >
                  {UI.quiz.startQuiz[lang]}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  if (finished) {
    const percentage = Math.round((score / questions.length) * 100);
    return (
      <section className="mx-auto max-w-2xl pb-12">
        <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0A2620] p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#061C17] text-[#E8CC75]">
            <Award className="h-7 w-7" />
          </div>
          <h2
            className={`mt-4 font-bold text-[#F8F3E6] ${
              lang === 'ur' ? 'urdu-heading text-2xl' : 'text-2xl'
            }`}
          >
            {UI.quiz.scoreLabel[lang]}
          </h2>
          <p className="mt-3 text-4xl font-bold text-[#E8CC75] tabular-nums">
            {score} / {questions.length}{' '}
            <span className="text-lg font-medium text-[#A9BDB5]">
              ({percentage}%)
            </span>
          </p>
          <p
            className={`mt-4 text-[#D6E0DC] ${
              lang === 'ur' ? 'urdu-body text-sm' : 'text-sm leading-relaxed'
            }`}
          >
            {percentage >= 80
              ? lang === 'hi'
                ? 'माशाअल्लाह! प्रामाणिक इस्लामी इतिहास और सहीह बुखारी पर आपकी पकड़ उत्कृष्ट है।'
                : 'ماشاء اللہ! مستند اسلامی تاریخ اور صحیح بخاری پر آپ کی گرفت شاندار ہے۔'
              : lang === 'hi'
                ? 'अच्छा प्रयास! सीरत और सहीह बुखारी के पाठ दोबारा पढ़कर फिर से अभ्यास करें।'
                : 'عمدہ کوشش! سیرت اور صحیح بخاری کے اسباق دوبارہ پڑھ کر پھر سے مشق کریں۔'}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => startTest(selectedCategory)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#051B16] hover:bg-[#E5C158] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{UI.quiz.retryQuiz[lang]}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveQuiz(false)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4AF37]/30 px-5 py-2.5 text-sm font-medium text-[#F4EFE2] hover:bg-[#0F332B] cursor-pointer"
            >
              <span>{UI.actions.back[lang]}</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const currentQ = questions[currentIndex];
  const progressPercent = ((currentIndex + 1) / questions.length) * 100;

  return (
    <section className="mx-auto max-w-3xl pb-12">
      {/* Top progress header */}
      <div className="mb-4 flex items-center justify-between text-xs text-[#A9BDB5] tabular-nums">
        <button
          type="button"
          onClick={() => setActiveQuiz(false)}
          className="text-[#E8CC75] hover:underline cursor-pointer"
        >
          {UI.actions.back[lang]}
        </button>
        <span>
          {UI.quiz.questionOf[lang]} {currentIndex + 1} / {questions.length}
        </span>
      </div>

      <div className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-[#0A2620]">
        <div
          className="h-full bg-[#D4AF37] transition-all duration-200"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#0A2620] p-6 sm:p-8">
        <h2
          className={`font-semibold text-[#F8F3E6] ${
            lang === 'ur'
              ? 'urdu-heading text-xl sm:text-2xl'
              : 'text-lg sm:text-xl leading-snug'
          }`}
        >
          {currentQ.question[lang]}
        </h2>

        <div className="mt-6 space-y-3">
          {currentQ.options.map((opt, idx) => {
            const isSelected = chosenOption === idx;
            const isCorrect = idx === currentQ.correctIndex;
            const showResult = chosenOption !== null;

            let stateClass =
              'border-[#D4AF37]/20 bg-[#061C17] text-[#F4EFE2] hover:border-[#D4AF37]/50';
            if (showResult && isCorrect) {
              stateClass =
                'border-[#7FD1AE] bg-[#0D3829] text-[#F8F3E6]';
            } else if (showResult && isSelected && !isCorrect) {
              stateClass =
                'border-[#E07A6B] bg-[#361B1A] text-[#F8F3E6]';
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={chosenOption !== null}
                onClick={() => handleSelectOption(idx)}
                className={`flex w-full min-h-[52px] items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-start transition-colors cursor-pointer disabled:cursor-default ${stateClass}`}
              >
                <span
                  className={
                    lang === 'ur' ? 'urdu-body text-base' : 'text-sm sm:text-base'
                  }
                >
                  {opt[lang]}
                </span>
                {showResult && isCorrect && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#7FD1AE]" />
                )}
                {showResult && isSelected && !isCorrect && (
                  <XCircle className="h-5 w-5 shrink-0 text-[#E07A6B]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate Scholarly Explanation & Verified Reference */}
        {chosenOption !== null && (
          <div className="mt-6 rounded-xl border border-[#D4AF37]/25 bg-[#061C17] p-5">
            <div className="flex items-center gap-2 text-xs font-semibold">
              {chosenOption === currentQ.correctIndex ? (
                <span className="text-[#7FD1AE]">{UI.quiz.correct[lang]}</span>
              ) : (
                <span className="text-[#E07A6B]">{UI.quiz.incorrect[lang]}</span>
              )}
              <span aria-hidden="true" className="text-[#D4AF37]/40">·</span>
              <span className="text-[#E8CC75]">
                {getSourceKindLabel(currentQ.sourceKind, lang)}
              </span>
            </div>
            <p
              className={`mt-2 text-[#F4EFE2] ${
                lang === 'ur' ? 'urdu-body text-sm' : 'text-sm leading-relaxed'
              }`}
            >
              {currentQ.explanation[lang]}
            </p>
            <p className="mt-2 text-xs text-[#A9BDB5] tabular-nums">
              {currentQ.reference}
            </p>

            <button
              type="button"
              onClick={handleNext}
              className="mt-5 w-full min-h-[44px] rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#051B16] hover:bg-[#E5C158] cursor-pointer sm:w-auto"
            >
              {currentIndex + 1 < questions.length
                ? UI.quiz.nextQuestion[lang]
                : UI.quiz.finishQuiz[lang]}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
