import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  Check,
  Copy,
  Film,
  Hash,
  Loader2,
  PlaySquare,
  Save,
  Search,
  Share2,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  MY_ISLAMIC_CHANNEL_HASHTAGS,
  MY_ISLAMIC_CHANNEL_TAGS,
} from '../data/islamicCreatorData';
import { STUDIO_COPY } from '../data/studioCopy';
import {
  OutputLanguage,
  SavedProject,
  SEOResult,
  StudioPage,
  StudioPrefill,
  UILanguage,
  VideoFormat,
} from '../types';
import { postApiJson } from '../utils/apiClient';
import { copyText, getWhatsAppShareUrl, shareContent } from '../utils/studioShare';

interface SEOStudioPageProps {
  uiLang: UILanguage;
  prefill?: StudioPrefill | null;
  onClearPrefill: () => void;
  onSaveProject: (entry: Omit<SavedProject, 'id' | 'createdAt'>) => void;
  onNavigate: (page: StudioPage, prefill?: StudioPrefill) => void;
}

const NICHES = [
  'Islamic History',
  'Education & Facts',
  'Motivation & Mindset',
  'Tech & AI Tools',
  'Storytelling & Documentary',
  'Vlogs & Lifestyle',
];

export const SEOStudioPage: React.FC<SEOStudioPageProps> = ({
  uiLang,
  prefill,
  onClearPrefill,
  onSaveProject,
  onNavigate,
}) => {
  const [format, setFormat] = useState<VideoFormat>('shorts');
  const [outputLang, setOutputLang] = useState<OutputLanguage>('hi');
  const [niche, setNiche] = useState<string>('Islamic History');
  const [topic, setTopic] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SEOResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    if (!prefill) return;
    if (prefill.format) setFormat(prefill.format);
    if (prefill.topic) setTopic(prefill.topic);
    onClearPrefill();
  }, [prefill, onClearPrefill]);

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyText(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (topic.trim().length < 3) {
      setError(
        uiLang === 'hi'
          ? 'कृपया कम से कम 3 अक्षरों का वीडियो टॉपिक लिखें।'
          : 'Please enter a video topic (at least 3 characters).'
      );
      return;
    }

    setLoading(true);
    setError(null);
    setSavedFlag(false);

    try {
      const response = await postApiJson<SEOResult>(
        '/api/seo',
        {
          topic: topic.trim(),
          format,
          outputLang,
          niche,
        },
        uiLang
      );
      if (!response.ok) {
        setError(response.error);
        return;
      }
      setResult(response.data);
    } finally {
      setLoading(false);
    }
  };

  const buildFullExportText = (seo: SEOResult): string => {
    return [
      `SUPER YOUTUBE STUDIO — ${format.toUpperCase()} SEO PACK`,
      `Topic: ${topic}`,
      '',
      '=== TITLES ===',
      ...seo.titles.map((t, i) => `${i + 1}. ${t.title}`),
      '',
      '=== DESCRIPTION ===',
      seo.description,
      '',
      '=== HASHTAGS ===',
      seo.hashtags.join(' '),
      '',
      '=== YOUTUBE TAGS ===',
      seo.tags.join(', '),
    ].join('\n');
  };

  const handleSave = () => {
    if (!result) return;
    onSaveProject({
      type: 'seo',
      title: result.titles[0]?.title || topic,
      format,
      outputLang,
      summary: `${format === 'shorts' ? 'Shorts' : 'Long'} SEO · ${outputLang.toUpperCase()} · ${result.titles.length} titles`,
      fullText: buildFullExportText(result),
    });
    setSavedFlag(true);
  };

  const isUrduOutput = outputLang === 'ur';
  const tagsString = result ? result.tags.join(', ') : '';
  const hashtagsString = result ? result.hashtags.join(' ') : '';

  return (
    <div className="space-y-6 pb-8">
      <div>
        <p className="text-xs font-semibold tracking-wider text-[#D4AF37]">
          {uiLang === 'hi' ? 'पेज 2 · मेटाडेटा और रैंकिंग' : 'PAGE 2 · METADATA & SEARCH DISCOVERY'}
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
          {STUDIO_COPY.navFull.seo[uiLang]}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#A1A1AA]">
          {uiLang === 'hi'
            ? 'शॉर्ट्स और लॉन्ग वीडियो के लिए हाई-CTR टाइटल, SEO डिस्क्रिप्शन, हैशटैग और टैग्स तैयार करें—हिंदी, उर्दू, अंग्रेज़ी और हिंग्लिश में।'
            : 'Generate high-CTR titles, search-ready descriptions, hashtags, and YouTube tags in Hindi, Urdu, English, and Hinglish.'}
        </p>
      </div>

      {/* Input Studio Panel */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-white/10 bg-[#121216] p-5 sm:p-6 space-y-5"
      >
        {/* Separate Shorts vs Long Video Toggle + Output Language */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#D4D4D8]">
              {uiLang === 'hi' ? 'वीडियो फ़ॉर्मेट चुनें' : 'Video Mode'}
            </label>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-[#09090B] p-1">
              <button
                type="button"
                onClick={() => setFormat('shorts')}
                className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  format === 'shorts'
                    ? 'bg-[#E11D48] text-white'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                <PlaySquare className="h-4 w-4" />
                <span>{STUDIO_COPY.common.shorts[uiLang]}</span>
              </button>
              <button
                type="button"
                onClick={() => setFormat('long')}
                className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  format === 'long'
                    ? 'bg-[#E11D48] text-white'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                <Film className="h-4 w-4" />
                <span>{STUDIO_COPY.common.longVideo[uiLang]}</span>
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#D4D4D8]">
              {uiLang === 'hi' ? 'आउटपुट भाषा' : 'SEO Output Language'}
            </label>
            <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/10 bg-[#09090B] p-1">
              {(
                [
                  { id: 'hi', label: 'हिंदी' },
                  { id: 'ur', label: 'اردو' },
                  { id: 'en', label: 'English' },
                  { id: 'hinglish', label: 'Hinglish' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setOutputLang(item.id)}
                  className={`min-h-[42px] rounded-lg px-2 text-xs font-semibold transition-colors cursor-pointer ${
                    outputLang === item.id
                      ? 'bg-[#D4AF37] text-[#09090B]'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Topic & Niche */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-8">
            <label
              htmlFor="seo-topic-input"
              className="mb-2 block text-xs font-semibold text-[#D4D4D8]"
            >
              {uiLang === 'hi' ? 'वीडियो का विषय / कीवर्ड' : 'Video Topic / Main Idea'}
            </label>
            <input
              id="seo-topic-input"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={
                uiLang === 'hi'
                  ? 'उदाहरण: ग़ज़वा-ए-बद्र की सच्ची कहानी या YouTube Shorts वायरल कैसे करें'
                  : 'e.g., Battle of Badr authentic story OR How to grow a faceless channel'
              }
              className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#09090B] px-4 text-sm text-white placeholder-[#71717A] focus:border-[#E11D48] focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="seo-niche-select"
              className="mb-2 block text-xs font-semibold text-[#D4D4D8]"
            >
              {uiLang === 'hi' ? 'चैनल श्रेणी (Niche)' : 'Channel Niche'}
            </label>
            <select
              id="seo-niche-select"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#09090B] px-3.5 text-sm text-white focus:border-[#E11D48] focus:outline-none"
            >
              {NICHES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-2">
            {[
              'Quran reflection & Sukoon in Hindi',
              'Islamic history Battle of Badr 2 AH',
              'Allah ke message & Hidayat Islamic shorts',
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setTopic(sample)}
                className="min-h-[34px] rounded-lg border border-white/10 bg-[#09090B] px-3 text-xs text-[#A1A1AA] hover:border-white/25 hover:text-white cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F43F5E] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            <span>
              {loading
                ? STUDIO_COPY.common.generating[uiLang]
                : uiLang === 'hi'
                  ? 'SEO पैक जनरेट करें'
                  : 'Generate SEO Pack'}
            </span>
          </button>
        </div>

        {/* Saved Islamic Channel Default Tags & Hashtags Quick-Copy Strip */}
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#09090B] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
              <Tag className="h-3.5 w-3.5" />
              <span>
                {uiLang === 'hi'
                  ? 'चैनल डिफ़ॉल्ट इस्लामिक टैग्स पैक (18 कीवर्ड्स)'
                  : 'Saved Channel Islamic Tags Pack (18 Keywords)'}
              </span>
              <span className="font-mono-num text-[11px] text-[#A1A1AA]">
                {MY_ISLAMIC_CHANNEL_TAGS.join(', ').length}/500
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  handleCopy('channel-tags', MY_ISLAMIC_CHANNEL_TAGS.join(', '))
                }
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#121216] px-2.5 text-[11px] font-semibold text-white hover:border-[#D4AF37] cursor-pointer"
              >
                {copiedKey === 'channel-tags' ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>
                  {copiedKey === 'channel-tags'
                    ? STUDIO_COPY.common.copied[uiLang]
                    : uiLang === 'hi'
                      ? 'सभी टैग्स कॉपी'
                      : 'Copy Tags'}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    'channel-hashtags',
                    MY_ISLAMIC_CHANNEL_HASHTAGS.join(' ')
                  )
                }
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#121216] px-2.5 text-[11px] font-semibold text-[#E8CC75] hover:border-[#D4AF37] cursor-pointer"
              >
                {copiedKey === 'channel-hashtags' ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Hash className="h-3 w-3" />
                )}
                <span>
                  {copiedKey === 'channel-hashtags'
                    ? STUDIO_COPY.common.copied[uiLang]
                    : uiLang === 'hi'
                      ? 'हैशटैग्स कॉपी'
                      : 'Copy Hashtags'}
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {MY_ISLAMIC_CHANNEL_TAGS.map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => setTopic(kw)}
                className="rounded-md border border-white/10 bg-[#121216] px-2 py-1 text-[11px] text-[#D4D4D8] hover:border-[#D4AF37]/60 hover:text-white cursor-pointer"
              >
                {kw}
              </button>
            ))}
          </div>
        </div>
      </form>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#E11D48]/40 bg-[#250D14] p-4 text-sm text-[#FECDD3]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F43F5E]" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-44 animate-pulse rounded-2xl border border-white/10 bg-[#121216] p-6"
            >
              <div className="h-4 w-1/3 rounded bg-white/10" />
              <div className="mt-4 space-y-2.5">
                <div className="h-3 w-full rounded bg-white/5" />
                <div className="h-3 w-5/6 rounded bg-white/5" />
                <div className="h-3 w-2/3 rounded bg-white/5" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !result && !error && (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#121216]/60 p-10 text-center">
          <Search className="mx-auto h-8 w-8 text-[#D4AF37]" />
          <h2 className="mt-3 font-display text-base font-bold text-white">
            {uiLang === 'hi'
              ? 'अपना वीडियो टॉपिक डालें और पूरा SEO पैक पाएँ'
              : 'Enter Your Topic to Generate a Complete YouTube SEO Pack'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#A1A1AA]">
            {uiLang === 'hi'
              ? 'आपको 6 वायरल-स्टाइल टाइटल, SEO डिस्क्रिप्शन, हैशटैग और 500-अक्षर सीमा के भीतर YouTube टैग्स तुरंत मिलेंगे।'
              : 'You will get 6 clickworthy titles, a full SEO description, hashtags, and ready-to-paste YouTube tags under the 500-character limit.'}
          </p>
        </div>
      )}

      {/* Results View */}
      {!loading && result && (
        <div className="space-y-6">
          {result.demoMode && result.demoNotice && (
            <div className="flex items-start gap-3 rounded-xl border border-[#D4AF37]/35 bg-[#17140D] p-4 text-xs leading-relaxed text-[#E8CC75]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
              <span>{result.demoNotice}</span>
            </div>
          )}

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#121216] px-5 py-4">
            <div className="text-xs text-[#A1A1AA] font-mono-num">
              <span className="font-semibold text-[#D4AF37]">
                {format === 'shorts' ? 'SHORTS SEO' : 'LONG VIDEO SEO'}
              </span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>{outputLang.toUpperCase()}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSave}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  savedFlag
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-[#D4AF37]/40 bg-[#1A1710] text-[#E8CC75] hover:bg-[#262115]'
                }`}
              >
                {savedFlag ? (
                  <BookmarkCheck className="h-3.5 w-3.5" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span>
                  {savedFlag
                    ? STUDIO_COPY.common.saved[uiLang]
                    : STUDIO_COPY.common.saveProject[uiLang]}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleCopy('full-seo', buildFullExportText(result))
                }
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3.5 py-1.5 text-xs font-medium text-white hover:border-white/30 cursor-pointer"
              >
                {copiedKey === 'full-seo' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>
                  {copiedKey === 'full-seo'
                    ? STUDIO_COPY.common.copied[uiLang]
                    : uiLang === 'hi'
                      ? 'पूरा पैक कॉपी'
                      : 'Copy All'}
                </span>
              </button>

              <a
                href={getWhatsAppShareUrl(buildFullExportText(result))}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3.5 py-1.5 text-xs font-medium text-white hover:border-white/30"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() =>
                  onNavigate('content', {
                    topic: result.titles[0]?.title || topic,
                    format,
                    contentMode: 'script',
                  })
                }
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#E11D48] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#F43F5E] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{uiLang === 'hi' ? 'स्क्रिप्ट बनाएँ' : 'Write Script'}</span>
              </button>
            </div>
          </div>

          {/* 1. Viral-Style Video Titles */}
          <section className="rounded-2xl border border-white/10 bg-[#121216] p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-white">
                {uiLang === 'hi'
                  ? 'वायरल-स्टाइल वीडियो टाइटल्स'
                  : 'Viral-Style High-CTR Titles'}
              </h2>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    'all-titles',
                    result.titles.map((t) => t.title).join('\n')
                  )
                }
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-white/10 px-3 text-xs text-[#D4D4D8] hover:text-white cursor-pointer"
              >
                {copiedKey === 'all-titles' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{STUDIO_COPY.common.copy[uiLang]}</span>
              </button>
            </div>

            <div className="divide-y divide-white/10">
              {result.titles.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-4 py-3.5 first:pt-1 last:pb-1"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 text-[11px] font-mono-num text-[#A1A1AA]">
                      <span className="text-[#D4AF37]">0{idx + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.angle}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.title.length} chars</span>
                    </div>
                    <p
                      className={`mt-1 text-sm sm:text-base font-semibold text-white ${
                        isUrduOutput ? 'font-urdu-output' : ''
                      }`}
                    >
                      {item.title}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopy(`title-${idx}`, item.title)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/10 bg-[#09090B] px-3 py-1.5 text-xs font-medium text-[#D4D4D8] hover:border-[#E11D48] hover:text-white shrink-0 cursor-pointer"
                  >
                    {copiedKey === `title-${idx}` ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {copiedKey === `title-${idx}`
                        ? STUDIO_COPY.common.copied[uiLang]
                        : STUDIO_COPY.common.copy[uiLang]}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* 2. SEO Description */}
          <section className="rounded-2xl border border-white/10 bg-[#121216] p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-white">
                {uiLang === 'hi' ? 'SEO डिस्क्रिप्शन' : 'SEO Video Description'}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy('desc', result.description)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 text-xs font-medium text-white hover:border-[#E11D48] cursor-pointer"
                >
                  {copiedKey === 'desc' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {copiedKey === 'desc'
                      ? STUDIO_COPY.common.copied[uiLang]
                      : STUDIO_COPY.common.copy[uiLang]}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => shareContent(topic, result.description)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{STUDIO_COPY.common.share[uiLang]}</span>
                </button>
              </div>
            </div>

            <div
              className={`whitespace-pre-line rounded-xl border border-white/10 bg-[#09090B] p-4 text-sm leading-relaxed text-[#E4E4E7] ${
                isUrduOutput ? 'font-urdu-output' : ''
              }`}
            >
              {result.description}
            </div>
          </section>

          {/* 3. Hashtags & YouTube Tags Side-by-Side */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Hashtags */}
            <section className="rounded-2xl border border-white/10 bg-[#121216] p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Hash className="h-4 w-4 text-[#E11D48]" />
                  <h2 className="font-display text-base font-bold text-white">
                    {uiLang === 'hi' ? 'हैशटैग्स' : 'Hashtags'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('hashtags', hashtagsString)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 text-xs font-medium text-white hover:border-[#E11D48] cursor-pointer"
                >
                  {copiedKey === 'hashtags' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {copiedKey === 'hashtags'
                      ? STUDIO_COPY.common.copied[uiLang]
                      : STUDIO_COPY.common.copy[uiLang]}
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap gap-2 rounded-xl border border-white/10 bg-[#09090B] p-4">
                {result.hashtags.map((tag, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleCopy(`ht-${i}`, tag)}
                    className="rounded-md border border-white/10 bg-[#121216] px-2.5 py-1 text-xs font-medium text-[#E8CC75] hover:border-[#D4AF37] cursor-pointer"
                  >
                    {tag.startsWith('#') ? tag : `#${tag}`}
                  </button>
                ))}
              </div>
            </section>

            {/* YouTube Tags */}
            <section className="rounded-2xl border border-white/10 bg-[#121216] p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-[#D4AF37]" />
                  <h2 className="font-display text-base font-bold text-white">
                    {uiLang === 'hi' ? 'YouTube टैग्स व कीवर्ड्स' : 'YouTube Tags & Keywords'}
                  </h2>
                  <span className="text-xs font-mono-num text-[#A1A1AA]">
                    {tagsString.length}/500
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('tags', tagsString)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 text-xs font-medium text-white hover:border-[#E11D48] cursor-pointer"
                >
                  {copiedKey === 'tags' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {copiedKey === 'tags'
                      ? STUDIO_COPY.common.copied[uiLang]
                      : STUDIO_COPY.common.copy[uiLang]}
                  </span>
                </button>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#09090B] p-4 text-xs leading-relaxed text-[#D4D4D8]">
                {tagsString}
              </div>
            </section>
          </div>

          {/* 4. Specific SEO Tips */}
          {result.seoTips.length > 0 && (
            <section className="rounded-2xl border border-white/10 bg-[#121216] p-5 sm:p-6">
              <h2 className="font-display text-sm font-bold text-[#D4AF37]">
                {uiLang === 'hi' ? 'SEO सुधार सुझाव' : 'Ranking & CTR Checklist'}
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-[#D4D4D8]">
                {result.seoTips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E11D48]" />
                    <span className={isUrduOutput ? 'font-urdu-output flex-1' : ''}>
                      {tip}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
