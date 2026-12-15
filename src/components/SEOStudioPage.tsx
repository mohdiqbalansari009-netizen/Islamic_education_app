import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  Check,
  Copy,
  Film,
  Flame,
  Hash,
  Loader2,
  PlaySquare,
  Save,
  Search,
  Share2,
  Sparkles,
  Tag,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  MY_ISLAMIC_CHANNEL_HASHTAGS,
  MY_ISLAMIC_CHANNEL_TAGS,
} from '../data/islamicCreatorData';
import { STUDIO_COPY } from '../data/studioCopy';
import {
  BilingualLanguageSeoPack,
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

type BilingualViewFilter = 'both' | 'hi' | 'ur';

const NICHES = [
  'Islamic History',
  'Quran & Tafseer',
  'Sahih Hadith & Sunnah',
  'Islamic Quotes & Naseehat',
  'Seerat-un-Nabi ﷺ',
  'Education & Facts',
  'Motivation & Mindset',
  'Storytelling & Documentary',
];

function formatLanguagePackForExport(
  pack: BilingualLanguageSeoPack,
  format: VideoFormat
): string {
  const isUr = pack.language === 'ur';
  return [
    isUr
      ? `=== 2. URDU SEO (${format.toUpperCase()}) — DEEN WITH IQBAL ===`
      : `=== 1. HINDI SEO (${format.toUpperCase()}) — DEEN WITH IQBAL ===`,
    '',
    'PRIMARY TITLE:',
    pack.primaryTitle,
    '',
    '2-SECOND OPENING HOOK:',
    pack.twoSecondHook,
    '',
    '3 ALTERNATIVE TITLES:',
    ...pack.alternativeTitles.map((t, i) => `${i + 1}. ${t.title}`),
    '',
    'SEO DESCRIPTION:',
    pack.description,
    '',
    `HASHTAGS (${pack.hashtags.length}):`,
    pack.hashtags.join(' '),
    '',
    'SEARCH KEYWORDS:',
    pack.searchKeywords.join(', '),
    '',
    'YOUTUBE TAGS:',
    pack.tags.join(', '),
  ].join('\n');
}

interface StudioBilingualCardProps {
  pack: BilingualLanguageSeoPack;
  sectionNumber: 1 | 2;
  format: VideoFormat;
  topic: string;
  uiLang: UILanguage;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
}

const StudioBilingualCard: React.FC<StudioBilingualCardProps> = ({
  pack,
  sectionNumber,
  format,
  topic,
  uiLang,
  copiedKey,
  onCopy,
}) => {
  const isUr = pack.language === 'ur';
  const prefix = isUr ? 'ur' : 'hi';
  const hashtagsString = pack.hashtags.join(' ');
  const keywordsString = pack.searchKeywords.join(', ');
  const tagsString = pack.tags.join(', ');
  const allTitlesText = [
    `1. ${pack.primaryTitle}`,
    ...pack.alternativeTitles.map((t, i) => `${i + 2}. ${t.title}`),
  ].join('\n');

  return (
    <section className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md border border-[#16834A]/35 bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-bold text-[#16834A]">
              {sectionNumber}. {isUr ? 'Urdu SEO · اردو' : 'Hindi SEO · हिंदी'}
            </span>
            <span className="text-[11px] font-medium text-[#666666]">
              Deen with Iqbal
            </span>
          </div>
          <h2
            dir={isUr ? 'rtl' : 'ltr'}
            className={`mt-1.5 font-display text-base sm:text-lg font-bold text-[#111111] ${
              isUr ? 'font-urdu-output text-right' : ''
            }`}
          >
            {isUr
              ? 'اردو یوٹیوب SEO — ٹائٹل، 3 متبادل، ڈسکرپشن، ہیش ٹیگز اور ٹیگز'
              : 'हिंदी YouTube SEO — टाइटल, 3 विकल्प, डिस्क्रिप्शन, हैशटैग और टैग्स'}
          </h2>
        </div>

        <button
          type="button"
          onClick={() =>
            onCopy(`${prefix}-full-pack`, formatLanguagePackForExport(pack, format))
          }
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#16834A]/35 bg-[#FFFBEB] px-3 text-xs font-semibold text-[#16834A] hover:border-[#16834A] whitespace-nowrap cursor-pointer"
        >
          {copiedKey === `${prefix}-full-pack` ? (
            <Check className="h-3.5 w-3.5 text-[#16834A]" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          <span>
            {copiedKey === `${prefix}-full-pack`
              ? STUDIO_COPY.common.copied[uiLang]
              : isUr
                ? uiLang === 'hi'
                  ? 'पूरा उर्दू SEO कॉपी'
                  : 'Copy Urdu Pack'
                : uiLang === 'hi'
                  ? 'पूरा हिंदी SEO कॉपी'
                  : 'Copy Hindi Pack'}
          </span>
        </button>
      </div>

      {/* Primary YouTube Title */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#16834A]">
            <Search className="h-3.5 w-3.5 text-[#D62828]" />
            <span>
              {isUr
                ? uiLang === 'hi'
                  ? 'आकर्षक मुख्य टाइटल (اردو)'
                  : 'Primary YouTube Title (Urdu)'
                : uiLang === 'hi'
                  ? 'आकर्षक मुख्य टाइटल (हिंदी)'
                  : 'Primary YouTube Title (Hindi)'}
            </span>
            <span className="font-mono-num text-[11px] font-normal text-[#666666]">
              {pack.primaryTitle.length} chars
            </span>
          </div>
          <button
            type="button"
            onClick={() => onCopy(`${prefix}-primary-title`, pack.primaryTitle)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3 text-xs font-medium text-[#111111] hover:border-[#D62828] cursor-pointer"
          >
            {copiedKey === `${prefix}-primary-title` ? (
              <Check className="h-3.5 w-3.5 text-[#16834A]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>
              {copiedKey === `${prefix}-primary-title`
                ? STUDIO_COPY.common.copied[uiLang]
                : STUDIO_COPY.common.copy[uiLang]}
            </span>
          </button>
        </div>

        <div
          dir={isUr ? 'rtl' : 'ltr'}
          className={`rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] px-4 py-3 text-sm sm:text-base font-bold text-[#111111] ${
            isUr ? 'font-urdu-output text-right text-base sm:text-lg leading-relaxed' : ''
          }`}
        >
          {pack.primaryTitle}
        </div>
      </div>

      {/* 2-Second Hook */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#16834A]">
            <Zap className="h-3.5 w-3.5 text-[#D62828]" />
            <span>
              {isUr
                ? uiLang === 'hi'
                  ? 'पहले 2 सेकंड का हुक (اردو)'
                  : '2-Second Opening Hook (Urdu)'
                : uiLang === 'hi'
                  ? 'पहले 2 सेकंड का हुक (हिंदी)'
                  : '2-Second Opening Hook (Hindi)'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onCopy(`${prefix}-hook`, pack.twoSecondHook)}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-2.5 text-xs text-[#333333] hover:border-[#D62828] hover:text-[#111111] cursor-pointer"
          >
            {copiedKey === `${prefix}-hook` ? (
              <Check className="h-3.5 w-3.5 text-[#16834A]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>
              {copiedKey === `${prefix}-hook`
                ? STUDIO_COPY.common.copied[uiLang]
                : STUDIO_COPY.common.copy[uiLang]}
            </span>
          </button>
        </div>
        <div
          dir={isUr ? 'rtl' : 'ltr'}
          className={`rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] px-4 py-2.5 text-xs sm:text-sm text-[#111111] ${
            isUr ? 'font-urdu-output text-right text-base leading-relaxed' : ''
          }`}
        >
          {pack.twoSecondHook}
        </div>
      </div>

      {/* 3 Alternative Titles */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-[#333333]">
            {isUr
              ? uiLang === 'hi'
                ? '3 वैकल्पिक टाइटल (3 متبادل ٹائٹلز)'
                : '3 Alternative Titles (Urdu)'
              : uiLang === 'hi'
                ? '3 वैकल्पिक टाइटल (हिंदी)'
                : '3 Alternative Titles (Hindi)'}
          </h3>
          <button
            type="button"
            onClick={() => onCopy(`${prefix}-all-titles`, allTitlesText)}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[#E5E7EB] px-2.5 text-[11px] text-[#333333] hover:text-[#111111] cursor-pointer"
          >
            {copiedKey === `${prefix}-all-titles` ? (
              <Check className="h-3 w-3 text-[#16834A]" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            <span>
              {copiedKey === `${prefix}-all-titles`
                ? STUDIO_COPY.common.copied[uiLang]
                : uiLang === 'hi'
                  ? 'सभी टाइटल कॉपी'
                  : 'Copy All Titles'}
            </span>
          </button>
        </div>

        <div className="divide-y divide-[#E5E7EB] rounded-xl border border-[#E5E7EB] bg-[#F5F5F5]">
          {pack.alternativeTitles.map((item, idx) => (
            <div
              key={idx}
              className="flex items-start justify-between gap-3 px-3.5 py-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[11px] font-mono-num text-[#666666]">
                  <span className="text-[#16834A]">ALT 0{idx + 1}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.angle}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.title.length} chars</span>
                </div>
                <p
                  dir={isUr ? 'rtl' : 'ltr'}
                  className={`mt-1 text-sm font-semibold text-[#111111] ${
                    isUr ? 'font-urdu-output text-right text-base leading-relaxed' : ''
                  }`}
                >
                  {item.title}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onCopy(`${prefix}-alt-${idx}`, item.title)}
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-2.5 py-1 text-xs font-medium text-[#333333] hover:border-[#D62828] hover:text-[#111111] cursor-pointer"
              >
                {copiedKey === `${prefix}-alt-${idx}` ? (
                  <Check className="h-3.5 w-3.5 text-[#16834A]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>
                  {copiedKey === `${prefix}-alt-${idx}`
                    ? STUDIO_COPY.common.copied[uiLang]
                    : STUDIO_COPY.common.copy[uiLang]}
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* SEO Description */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-[#333333]">
            {isUr
              ? uiLang === 'hi'
                ? 'SEO डिस्क्रिप्शन (اردو)'
                : 'SEO Description (Urdu)'
              : uiLang === 'hi'
                ? 'SEO डिस्क्रिप्शन (हिंदी)'
                : 'SEO Description (Hindi)'}
          </h3>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onCopy(`${prefix}-desc`, pack.description)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3 text-xs font-medium text-[#111111] hover:border-[#D62828] cursor-pointer"
            >
              {copiedKey === `${prefix}-desc` ? (
                <Check className="h-3.5 w-3.5 text-[#16834A]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>
                {copiedKey === `${prefix}-desc`
                  ? STUDIO_COPY.common.copied[uiLang]
                  : STUDIO_COPY.common.copy[uiLang]}
              </span>
            </button>
            <button
              type="button"
              onClick={() => shareContent(topic, pack.description)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 text-xs text-[#666666] hover:text-[#111111] cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{STUDIO_COPY.common.share[uiLang]}</span>
            </button>
          </div>
        </div>
        <div
          dir={isUr ? 'rtl' : 'ltr'}
          className={`whitespace-pre-line rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 text-sm leading-relaxed text-[#111111] ${
            isUr ? 'font-urdu-output text-right text-base leading-loose' : ''
          }`}
        >
          {pack.description}
        </div>
      </div>

      {/* 3–5 Relevant Hashtags */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#333333]">
            <Hash className="h-3.5 w-3.5 text-[#D62828]" />
            <span>
              {uiLang === 'hi'
                ? `प्रासंगिक हैशटैग (${pack.hashtags.length} · 3–5 फ़ोकस्ड)`
                : `Relevant Hashtags (${pack.hashtags.length} · 3–5 Focused)`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onCopy(`${prefix}-hashtags`, hashtagsString)}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3 text-xs font-medium text-[#111111] hover:border-[#D62828] cursor-pointer"
          >
            {copiedKey === `${prefix}-hashtags` ? (
              <Check className="h-3.5 w-3.5 text-[#16834A]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>
              {copiedKey === `${prefix}-hashtags`
                ? STUDIO_COPY.common.copied[uiLang]
                : STUDIO_COPY.common.copy[uiLang]}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-3.5">
          {pack.hashtags.map((tag, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onCopy(`${prefix}-ht-${i}`, tag)}
              className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-2.5 py-1 text-xs font-medium text-[#16834A] hover:border-[#16834A] cursor-pointer"
            >
              {tag.startsWith('#') ? tag : `#${tag}`}
            </button>
          ))}
        </div>
      </div>

      {/* Search Keywords */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#333333]">
            <TrendingUp className="h-3.5 w-3.5 text-[#16834A]" />
            <span>
              {uiLang === 'hi'
                ? `सर्च कीवर्ड्स (${pack.searchKeywords.length})`
                : `Search Keywords (${pack.searchKeywords.length})`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onCopy(`${prefix}-keywords`, keywordsString)}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3 text-xs font-medium text-[#111111] hover:border-[#D62828] cursor-pointer"
          >
            {copiedKey === `${prefix}-keywords` ? (
              <Check className="h-3.5 w-3.5 text-[#16834A]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>
              {copiedKey === `${prefix}-keywords`
                ? STUDIO_COPY.common.copied[uiLang]
                : STUDIO_COPY.common.copy[uiLang]}
            </span>
          </button>
        </div>
        <div
          dir={isUr ? 'rtl' : 'ltr'}
          className={`rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-3.5 text-xs leading-relaxed text-[#111111] ${
            isUr ? 'font-urdu-output text-right text-sm leading-loose' : ''
          }`}
        >
          {keywordsString}
        </div>
      </div>

      {/* YouTube Tags */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#333333]">
            <Tag className="h-3.5 w-3.5 text-[#16834A]" />
            <span>
              {uiLang === 'hi' ? 'YouTube टैग्स' : 'YouTube Tags'}
            </span>
            <span className="font-mono-num text-[11px] font-normal text-[#666666]">
              {tagsString.length}/500
            </span>
          </div>
          <button
            type="button"
            onClick={() => onCopy(`${prefix}-tags`, tagsString)}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3 text-xs font-medium text-[#111111] hover:border-[#D62828] cursor-pointer"
          >
            {copiedKey === `${prefix}-tags` ? (
              <Check className="h-3.5 w-3.5 text-[#16834A]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>
              {copiedKey === `${prefix}-tags`
                ? STUDIO_COPY.common.copied[uiLang]
                : STUDIO_COPY.common.copy[uiLang]}
            </span>
          </button>
        </div>
        <div
          dir={isUr ? 'rtl' : 'ltr'}
          className={`rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-3.5 text-xs leading-relaxed text-[#333333] ${
            isUr ? 'font-urdu-output text-right text-sm leading-loose' : ''
          }`}
        >
          {tagsString}
        </div>
      </div>
    </section>
  );
};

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
  const [viewFilter, setViewFilter] = useState<BilingualViewFilter>('both');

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
    const sections: string[] = [
      `DEEN WITH IQBAL — BILINGUAL ${format.toUpperCase()} SEO PACK`,
      `Topic: ${topic}`,
      '',
    ];
    if (seo.shortsOptimization) {
      sections.push(`Category: ${seo.shortsOptimization.detectedCategory}`);
      sections.push(`2s Hook (Hindi): ${seo.shortsOptimization.openingHookHi}`);
      sections.push(`2s Hook (Urdu): ${seo.shortsOptimization.openingHookUr}`);
      sections.push('');
    }
    if (seo.hindi) {
      sections.push(formatLanguagePackForExport(seo.hindi, format));
      sections.push('');
    }
    if (seo.urdu) {
      sections.push(formatLanguagePackForExport(seo.urdu, format));
      sections.push('');
    }
    if (!seo.hindi && !seo.urdu) {
      sections.push(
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
        seo.tags.join(', ')
      );
    }
    return sections.join('\n');
  };

  const handleSave = () => {
    if (!result) return;
    onSaveProject({
      type: 'seo',
      title: result.hindi?.primaryTitle || result.titles[0]?.title || topic,
      format,
      outputLang,
      summary: `${format === 'shorts' ? 'Shorts' : 'Long'} SEO · Hindi + Urdu · 4+4 titles`,
      fullText: buildFullExportText(result),
    });
    setSavedFlag(true);
  };

  const hasBilingual = Boolean(result?.hindi && result?.urdu);
  const isUrduOutput = outputLang === 'ur';
  const tagsString = result ? result.tags.join(', ') : '';
  const hashtagsString = result ? result.hashtags.join(' ') : '';

  return (
    <div className="space-y-6 pb-8">
      <div>
        <p className="text-xs font-semibold tracking-wider text-[#16834A]">
          {uiLang === 'hi'
            ? 'पेज 2 · हिंदी + اردو SEO व शॉर्ट्स फ़ीड ऑप्टिमाइज़ेशन'
            : 'PAGE 2 · BILINGUAL HINDI + URDU SEO & SHORTS OPTIMIZATION'}
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#111111]">
          {STUDIO_COPY.navFull.seo[uiLang]}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#666666]">
          {uiLang === 'hi'
            ? 'हर वीडियो के लिए हिंदी और उर्दू दोनों में YouTube Title, 3 वैकल्पिक टाइटल, 2-सेकंड हुक, SEO डिस्क्रिप्शन, 3–5 प्रासंगिक हैशटैग और सर्च कीवर्ड्स तैयार करें।'
            : 'Generate mandatory Hindi + Urdu YouTube SEO for every video: primary title, 3 alternative titles, 2-second Shorts hook, SEO description, 3–5 focused hashtags, and search keywords.'}
        </p>
      </div>

      {/* Input Studio Panel */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6 space-y-5"
      >
        {/* Separate Shorts vs Long Video Toggle + Primary Language Focus */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#333333]">
              {uiLang === 'hi' ? 'वीडियो फ़ॉर्मेट चुनें' : 'Video Mode'}
            </label>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-1">
              <button
                type="button"
                onClick={() => setFormat('shorts')}
                className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  format === 'shorts'
                    ? 'bg-[#D62828] text-white'
                    : 'text-[#666666] hover:text-[#111111]'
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
                    ? 'bg-[#D62828] text-white'
                    : 'text-[#666666] hover:text-[#111111]'
                }`}
              >
                <Film className="h-4 w-4" />
                <span>{STUDIO_COPY.common.longVideo[uiLang]}</span>
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 flex items-center justify-between text-xs font-semibold text-[#333333]">
              <span>
                {uiLang === 'hi' ? 'प्राथमिक भाषा (दोनों हिंदी + اردو बनेंगे)' : 'Primary Focus (Always Outputs Hindi + Urdu)'}
              </span>
            </label>
            <div className="grid grid-cols-4 gap-1 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-1">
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
                      ? 'bg-[#D62828] text-white'
                      : 'text-[#666666] hover:text-[#111111]'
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
              className="mb-2 block text-xs font-semibold text-[#333333]"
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
                  ? 'उदाहरण: ग़ज़वा-ए-बद्र की सच्ची कहानी, क़ुरआन की आयत और सुकून, या सीरत-उन-नबी ﷺ'
                  : 'e.g., Battle of Badr authentic story, Quran reflection & Sukoon, or Seerat-un-Nabi ﷺ'
              }
              className="w-full min-h-[46px] rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] px-4 text-sm text-[#111111] placeholder-[#888888] focus:border-[#D62828] focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="seo-niche-select"
              className="mb-2 block text-xs font-semibold text-[#333333]"
            >
              {uiLang === 'hi' ? 'चैनल श्रेणी (Niche)' : 'Channel Niche'}
            </label>
            <select
              id="seo-niche-select"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] px-3.5 text-sm text-[#111111] focus:border-[#D62828] focus:outline-none"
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
              'Seerat-un-Nabi ﷺ Makkah & Madinah',
              'Sahih Hadith & Islamic Quotes',
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setTopic(sample)}
                className="min-h-[34px] rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3 text-xs text-[#666666] hover:border-[#E5E7EB] hover:text-[#111111] cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#D62828] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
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
                  ? 'हिंदी + उर्दू SEO जनरेट करें'
                  : 'Generate Hindi + Urdu SEO'}
            </span>
          </button>
        </div>

        {/* Saved Islamic Channel Default Tags & Hashtags Quick-Copy Strip */}
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#16834A]">
              <Tag className="h-3.5 w-3.5" />
              <span>
                {uiLang === 'hi'
                  ? 'चैनल डिफ़ॉल्ट इस्लामिक टैग्स पैक (18 कीवर्ड्स)'
                  : 'Saved Channel Islamic Tags Pack (18 Keywords)'}
              </span>
              <span className="font-mono-num text-[11px] text-[#666666]">
                {MY_ISLAMIC_CHANNEL_TAGS.join(', ').length}/500
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  handleCopy('channel-tags', MY_ISLAMIC_CHANNEL_TAGS.join(', '))
                }
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-2.5 text-[11px] font-semibold text-[#111111] hover:border-[#16834A] cursor-pointer"
              >
                {copiedKey === 'channel-tags' ? (
                  <Check className="h-3 w-3 text-[#16834A]" />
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
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-2.5 text-[11px] font-semibold text-[#16834A] hover:border-[#16834A] cursor-pointer"
              >
                {copiedKey === 'channel-hashtags' ? (
                  <Check className="h-3 w-3 text-[#16834A]" />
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
                className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-2 py-1 text-[11px] text-[#333333] hover:border-[#16834A]/35 hover:text-[#111111] cursor-pointer"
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
          className="flex items-start gap-3 rounded-xl border border-[#D62828] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D62828]" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-44 animate-pulse rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-6"
            >
              <div className="h-4 w-1/3 rounded bg-[#F5F5F5]" />
              <div className="mt-4 space-y-2.5">
                <div className="h-3 w-full rounded bg-[#F5F5F5]" />
                <div className="h-3 w-5/6 rounded bg-[#F5F5F5]" />
                <div className="h-3 w-2/3 rounded bg-[#F5F5F5]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !result && !error && (
        <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-10 text-center">
          <Search className="mx-auto h-8 w-8 text-[#16834A]" />
          <h2 className="mt-3 font-display text-base font-bold text-[#111111]">
            {uiLang === 'hi'
              ? 'अपना वीडियो टॉपिक डालें और हिंदी + उर्दू दोनों SEO पाएँ'
              : 'Enter Your Topic to Generate Bilingual Hindi + Urdu YouTube SEO'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#666666]">
            {uiLang === 'hi'
              ? 'हर वीडियो के लिए अलग-अलग हिंदी SEO और उर्दू SEO, पहले 2 सेकंड का हुक, 3 वैकल्पिक टाइटल, 3–5 प्रासंगिक हैशटैग और सर्च कीवर्ड्स तुरंत तैयार होंगे।'
              : 'Every video receives separated Hindi SEO and Urdu SEO packs with a 2-second opening hook, primary + 3 alternative titles, 3–5 focused hashtags, and clean search keywords.'}
          </p>
        </div>
      )}

      {/* Results View */}
      {!loading && result && (
        <div className="space-y-6">
          {result.demoMode && result.demoNotice && (
            <div className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] bg-[#FFFBEB] p-4 text-xs leading-relaxed text-[#16834A]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#16834A]" />
              <span>{result.demoNotice}</span>
            </div>
          )}

          {/* Action Toolbar + Bilingual Display Filter */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-5 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono-num font-semibold text-[#16834A]">
                {format === 'shorts' ? 'SHORTS SEO' : 'LONG VIDEO SEO'}
              </span>
              {hasBilingual && (
                <div className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] p-1">
                  {(
                    [
                      {
                        id: 'both',
                        label: uiLang === 'hi' ? 'दोनों (हिंदी + اردو)' : 'Both (HI + UR)',
                      },
                      { id: 'hi', label: '1. हिंदी SEO' },
                      { id: 'ur', label: '2. اردو SEO' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setViewFilter(opt.id)}
                      className={`min-h-[30px] rounded-md px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                        viewFilter === opt.id
                          ? 'bg-[#D62828] text-white'
                          : 'text-[#666666] hover:text-[#111111]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSave}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  savedFlag
                    ? 'border-[#16834A]/40 bg-[#ECFDF3] text-[#16834A]'
                    : 'border-[#16834A]/35 bg-[#FFFBEB] text-[#16834A] hover:bg-[#FEF3C7]'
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
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3.5 py-1.5 text-xs font-medium text-[#111111] hover:border-[#E5E7EB] cursor-pointer"
              >
                {copiedKey === 'full-seo' ? (
                  <Check className="h-3.5 w-3.5 text-[#16834A]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>
                  {copiedKey === 'full-seo'
                    ? STUDIO_COPY.common.copied[uiLang]
                    : uiLang === 'hi'
                      ? 'पूरा हिंदी + उर्दू कॉपी'
                      : 'Copy Full Pack'}
                </span>
              </button>

              <a
                href={getWhatsAppShareUrl(buildFullExportText(result))}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3.5 py-1.5 text-xs font-medium text-[#111111] hover:border-[#E5E7EB]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() =>
                  onNavigate('content', {
                    topic:
                      result.hindi?.primaryTitle ||
                      result.titles[0]?.title ||
                      topic,
                    format,
                    contentMode: 'script',
                  })
                }
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#D62828] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B91C1C] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{uiLang === 'hi' ? 'स्क्रिप्ट बनाएँ' : 'Write Script'}</span>
              </button>
            </div>
          </div>

          {/* 3. Shorts Feed Optimization Panel */}
          {result.shortsOptimization && (
            <section className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3">
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-[#D62828]" />
                  <h2 className="font-display text-sm sm:text-base font-bold text-[#111111]">
                    {uiLang === 'hi'
                      ? 'शॉर्ट्स फ़ीड और सर्च ऑप्टिमाइज़ेशन (Shorts Feed Optimization)'
                      : 'Shorts Feed & Search Optimization'}
                  </h2>
                </div>
                <span className="rounded-md border border-[#E5E7EB] bg-[#FFFBEB] px-2.5 py-1 text-[11px] font-semibold text-[#16834A]">
                  {result.shortsOptimization.detectedCategory}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#16834A]">
                      {uiLang === 'hi'
                        ? 'पहले 2 सेकंड का हुक (हिंदी)'
                        : 'First 2-Second Hook (Hindi)'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          'shorts-hook-hi',
                          result.shortsOptimization!.openingHookHi
                        )
                      }
                      className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-2.5 text-[11px] text-[#333333] hover:border-[#D62828] hover:text-[#111111] cursor-pointer"
                    >
                      {copiedKey === 'shorts-hook-hi' ? (
                        <Check className="h-3 w-3 text-[#16834A]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>
                        {copiedKey === 'shorts-hook-hi'
                          ? STUDIO_COPY.common.copied[uiLang]
                          : STUDIO_COPY.common.copy[uiLang]}
                      </span>
                    </button>
                  </div>
                  <p className="text-sm font-semibold text-[#111111]">
                    {result.shortsOptimization.openingHookHi}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#16834A]">
                      {uiLang === 'hi'
                        ? 'पहले 2 सेकंड का हुक (اردو)'
                        : 'First 2-Second Hook (Urdu)'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          'shorts-hook-ur',
                          result.shortsOptimization!.openingHookUr
                        )
                      }
                      className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-2.5 text-[11px] text-[#333333] hover:border-[#D62828] hover:text-[#111111] cursor-pointer"
                    >
                      {copiedKey === 'shorts-hook-ur' ? (
                        <Check className="h-3 w-3 text-[#16834A]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>
                        {copiedKey === 'shorts-hook-ur'
                          ? STUDIO_COPY.common.copied[uiLang]
                          : STUDIO_COPY.common.copy[uiLang]}
                      </span>
                    </button>
                  </div>
                  <p
                    dir="rtl"
                    className="font-urdu-output text-right text-base font-semibold leading-relaxed text-[#111111]"
                  >
                    {result.shortsOptimization.openingHookUr}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {result.shortsOptimization.matchedTrendingKeywords.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#333333]">
                        {uiLang === 'hi'
                          ? 'विषय से मेल खाते ट्रेंडिंग कीवर्ड्स'
                          : 'Topic-Matched Trending Keywords'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            'shorts-trending-kw',
                            result.shortsOptimization!.matchedTrendingKeywords.join(', ')
                          )
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#16834A] hover:underline cursor-pointer"
                      >
                        {copiedKey === 'shorts-trending-kw' ? (
                          <Check className="h-3 w-3 text-[#16834A]" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>
                          {copiedKey === 'shorts-trending-kw'
                            ? STUDIO_COPY.common.copied[uiLang]
                            : STUDIO_COPY.common.copy[uiLang]}
                        </span>
                      </button>
                    </div>
                    <div className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-3.5 text-xs leading-relaxed text-[#111111]">
                      {result.shortsOptimization.matchedTrendingKeywords.join(' · ')}
                    </div>
                  </div>
                )}

                {result.shortsOptimization.discoverabilityTips.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-[#16834A]">
                      {uiLang === 'hi'
                        ? 'सही दर्शकों तक पहुँचने के सुझाव'
                        : 'Search & Shorts Feed Discoverability'}
                    </span>
                    <ul className="space-y-1.5 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-3.5 text-xs text-[#333333]">
                      {result.shortsOptimization.discoverabilityTips.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D62828]" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* 1. Hindi SEO & 2. Urdu SEO — Separate Bilingual Cards */}
          {hasBilingual && result.hindi && result.urdu ? (
            <div
              className={`grid grid-cols-1 gap-6 ${
                viewFilter === 'both' ? 'xl:grid-cols-2' : ''
              }`}
            >
              {(viewFilter === 'both' || viewFilter === 'hi') && (
                <StudioBilingualCard
                  pack={result.hindi}
                  sectionNumber={1}
                  format={format}
                  topic={topic}
                  uiLang={uiLang}
                  copiedKey={copiedKey}
                  onCopy={handleCopy}
                />
              )}
              {(viewFilter === 'both' || viewFilter === 'ur') && (
                <StudioBilingualCard
                  pack={result.urdu}
                  sectionNumber={2}
                  format={format}
                  topic={topic}
                  uiLang={uiLang}
                  copiedKey={copiedKey}
                  onCopy={handleCopy}
                />
              )}
            </div>
          ) : (
            /* Legacy Fallback View */
            <>
              <section className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-[#111111]">
                    {uiLang === 'hi' ? 'वीडियो टाइटल्स' : 'YouTube Video Titles'}
                  </h2>
                </div>
                <div className="divide-y divide-[#E5E7EB]">
                  {result.titles.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-4 py-3.5 first:pt-1 last:pb-1"
                    >
                      <p
                        className={`text-sm sm:text-base font-semibold text-[#111111] ${
                          isUrduOutput ? 'font-urdu-output' : ''
                        }`}
                      >
                        {item.title}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopy(`title-${idx}`, item.title)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3 text-xs text-[#333333] cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{copiedKey === `title-${idx}` ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-[#111111]">Hashtags</h2>
                    <button
                      type="button"
                      onClick={() => handleCopy('hashtags', hashtagsString)}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3 text-xs text-[#111111] cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </button>
                  </div>
                  <div className="text-xs text-[#16834A]">{hashtagsString}</div>
                </section>
                <section className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-[#111111]">YouTube Tags</h2>
                    <button
                      type="button"
                      onClick={() => handleCopy('tags', tagsString)}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3 text-xs text-[#111111] cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </button>
                  </div>
                  <div className="text-xs text-[#333333]">{tagsString}</div>
                </section>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
