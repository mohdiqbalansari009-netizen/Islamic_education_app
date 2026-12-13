import React, { useState } from 'react';
import {
  AlertCircle,
  BookMarked,
  Loader2,
  Send,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { UI } from '../data/uiStrings';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { Language } from '../types';

interface AIAnswerResponse {
  answer: string;
  sources: { type: string; reference: string }[];
  disputedNote: string;
  verificationReminder: string;
}

interface AIAssistantViewProps {
  lang: Language;
}

const SUGGESTED_QUESTIONS: Record<Language, string[]> = {
  hi: [
    'सहीह बुखारी के अनुसार ग़ार-ए-हिरा में पहली वही कैसे हुई?',
    'सुलह-ए-हुदैबिया को क़ुरआन ने "फ़तह-ए-मुबीन" क्यों कहा?',
    'हज़रत अबू बक्र और हज़रत उस्मान (रज़ि.) के दौर में क़ुरआन का संकलन कैसे हुआ?',
    'पैग़ंबर मुहम्मद ﷺ की जन्म तिथि के बारे में विद्वानों के क्या मत हैं?',
  ],
  ur: [
    'صحیح بخاری کے مطابق غارِ حرا میں پہلی وحی کا آغاز کیسے ہوا؟',
    'صلحِ حدیبیہ کو قرآن مجید نے "فتحِ مبین" کیوں فرمایا؟',
    'حضرت ابوبکر اور حضرت عثمان رضی اللہ عنہما کے دور میں جمعِ قرآن کیسے ہوا؟',
    'نبی کریم ﷺ کی تاریخِ ولادت کے بارے میں مؤرخین کے کیا اقوال ہیں؟',
  ],
};

export const AIAssistantView: React.FC<AIAssistantViewProps> = ({ lang }) => {
  const isOnline = useOnlineStatus();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AIAnswerResponse | null>(null);

  const handleAsk = async (queryText?: string) => {
    const q = (queryText ?? question).trim();
    if (q.length < 3 || !isOnline) return;
    if (queryText) setQuestion(queryText);

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, language: lang }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ||
            (lang === 'hi'
              ? 'इस समय उत्तर प्राप्त नहीं हो सका।'
              : 'اس وقت جواب حاصل نہیں ہو سکا۔')
        );
        return;
      }

      setResult(data as AIAnswerResponse);
    } catch {
      setError(
        lang === 'hi'
          ? 'नेटवर्क त्रुटि। आप ऐप के सभी पाठ और सहीह बुखारी बिना इंटरनेट पढ़ सकते हैं।'
          : 'نیٹ ورک کی خرابی۔ آپ ایپ کے تمام اسباق اور صحیح بخاری انٹرنیٹ کے بغیر پڑھ سکتے ہیں۔'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-4xl pb-12 space-y-6">
      <div>
        <p className="text-xs font-medium text-[#E8CC75]">
          {lang === 'hi'
            ? 'वैकल्पिक अध्ययन सहायता · स्रोतों पर केंद्रित'
            : 'اختیاری مطالعہ معاونت · مآخذ پر مبنی'}
        </p>
        <h1
          className={`mt-2 font-bold text-[#F8F3E6] ${
            lang === 'ur'
              ? 'urdu-heading text-2xl sm:text-3xl'
              : 'text-2xl sm:text-3xl'
          }`}
        >
          {UI.assistant.title[lang]}
        </h1>
      </div>

      {/* Mandatory Authenticity Disclaimer */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0A2620] p-5">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#E8CC75]" />
          <p
            className={`text-xs text-[#D6E0DC] ${
              lang === 'ur' ? 'urdu-body text-sm' : 'leading-relaxed'
            }`}
          >
            {UI.assistant.disclaimer[lang]}
          </p>
        </div>
      </div>

      {!isOnline && (
        <div className="flex items-center gap-3 rounded-xl border border-[#F0CB6B]/30 bg-[#18291E] p-4 text-xs text-[#F0CB6B]">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>{UI.assistant.offlineNotice[lang]}</span>
        </div>
      )}

      {/* Question Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAsk();
        }}
        className="rounded-2xl border border-[#D4AF37]/20 bg-[#0A2620] p-5 sm:p-6"
      >
        <label htmlFor="ai-question-input" className="sr-only">
          {UI.assistant.placeholder[lang]}
        </label>
        <textarea
          id="ai-question-input"
          rows={3}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={UI.assistant.placeholder[lang]}
          maxLength={600}
          className={`w-full rounded-xl border border-[#D4AF37]/25 bg-[#061C17] p-4 text-[#F4EFE2] placeholder-[#7C998E] focus:border-[#D4AF37] focus:outline-none ${
            lang === 'ur' ? 'urdu-body text-base' : 'text-sm sm:text-base'
          }`}
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#8DA89D] tabular-nums">
            {question.length} / 600
          </span>
          <button
            type="submit"
            disabled={loading || !isOnline || question.trim().length < 3}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#051B16] transition-colors hover:bg-[#E5C158] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>{UI.assistant.askButton[lang]}</span>
          </button>
        </div>
      </form>

      {/* Suggested Verified Prompts */}
      <div>
        <p className="mb-3 text-xs font-medium text-[#A9BDB5]">
          {lang === 'hi' ? 'सुझाए गए प्रश्न:' : 'تجویز کردہ سوالات:'}
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {SUGGESTED_QUESTIONS[lang].map((sq, idx) => (
            <button
              key={idx}
              type="button"
              disabled={!isOnline || loading}
              onClick={() => handleAsk(sq)}
              className={`min-h-[44px] rounded-xl border border-[#D4AF37]/15 bg-[#0A2620] px-4 py-3 text-start text-xs text-[#E5ECE9] transition-colors hover:border-[#D4AF37]/40 hover:bg-[#0F332B] disabled:opacity-50 cursor-pointer ${
                lang === 'ur' ? 'urdu-body text-sm' : 'leading-relaxed'
              }`}
            >
              {sq}
            </button>
          ))}
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center gap-3 rounded-2xl border border-[#D4AF37]/20 bg-[#0A2620] p-6 text-sm text-[#E8CC75]">
          <Loader2 className="h-5 w-5 animate-spin shrink-0" />
          <span>{UI.assistant.loading[lang]}</span>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="rounded-2xl border border-[#E07A6B]/35 bg-[#2A1918] p-5 text-sm text-[#F4D5D0]">
          {error}
        </div>
      )}

      {/* Structured Source-Grounded Response */}
      {result && (
        <article className="space-y-5 rounded-2xl border border-[#D4AF37]/25 bg-[#0A2620] p-6 sm:p-8">
          <div className="flex items-center gap-2 border-b border-[#D4AF37]/15 pb-3 text-xs font-semibold text-[#E8CC75]">
            <BookMarked className="h-4 w-4" />
            <span>
              {lang === 'hi'
                ? 'AI अध्ययन सारांश (मूल ग्रंथों से मिलान करें)'
                : 'AI تعلیمی خلاصہ (اصل کتب سے تصدیق کریں)'}
            </span>
          </div>

          <div
            className={`whitespace-pre-line text-[#F4EFE2] ${
              lang === 'ur'
                ? 'urdu-body text-base sm:text-lg'
                : 'text-sm sm:text-base leading-[1.85]'
            }`}
          >
            {result.answer}
          </div>

          {result.disputedNote && result.disputedNote.trim().length > 0 && (
            <div className="rounded-xl border border-[#F0CB6B]/30 bg-[#19281D] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F0CB6B]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{UI.authenticity.disputedHeading[lang]}</span>
              </div>
              <p
                className={`mt-2 text-xs text-[#E5DFCD] ${
                  lang === 'ur' ? 'urdu-body text-sm' : 'leading-relaxed'
                }`}
              >
                {result.disputedNote}
              </p>
            </div>
          )}

          {result.sources && result.sources.length > 0 && (
            <div className="border-t border-[#D4AF37]/15 pt-4">
              <h3 className="text-xs font-semibold text-[#E8CC75]">
                {UI.authenticity.sourcesHeading[lang]}
              </h3>
              <ul className="mt-3 space-y-2">
                {result.sources.map((src, i) => (
                  <li
                    key={i}
                    className="flex flex-wrap items-center gap-2 text-xs text-[#D6E0DC]"
                  >
                    <span className="font-semibold text-[#E8CC75]">
                      {src.type}
                    </span>
                    <span aria-hidden="true" className="text-[#D4AF37]/40">·</span>
                    <span>{src.reference}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.verificationReminder && (
            <p className="border-t border-[#D4AF37]/10 pt-3 text-xs text-[#A9BDB5]">
              {result.verificationReminder}
            </p>
          )}
        </article>
      )}
    </section>
  );
};
