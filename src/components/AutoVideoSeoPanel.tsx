import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Flame,
  Hash,
  Loader2,
  Monitor,
  RefreshCw,
  Search,
  Smartphone,
  Sparkles,
  Tag,
  TrendingUp,
  Type as TypeIcon,
  Zap,
} from 'lucide-react';
import {
  AutoVideoSeoResponse,
  BilingualLanguageSeoPack,
  OutputLanguage,
  UILanguage,
  VideoFormat,
} from '../types';
import { copyText } from '../utils/studioShare';

interface AutoVideoSeoPanelProps {
  uiLang: UILanguage;
  seoData: AutoVideoSeoResponse | null;
  loading: boolean;
  error: string | null;
  seoFormat: VideoFormat;
  onChangeSeoFormat: (format: VideoFormat) => void;
  seoLang: OutputLanguage;
  onChangeSeoLang: (lang: OutputLanguage) => void;
  onRegenerateSeo: (lang?: OutputLanguage) => void;
}

type BilingualViewFilter = 'both' | 'hi' | 'ur';

function formatSingleLangPackText(
  pack: BilingualLanguageSeoPack,
  formatLabel: string
): string {
  const isUr = pack.language === 'ur';
  const lines: string[] = [];
  lines.push(
    isUr
      ? `DEEN WITH IQBAL — URDU SEO (${formatLabel})`
      : `DEEN WITH IQBAL — HINDI SEO (${formatLabel})`
  );
  lines.push('');
  lines.push(isUr ? 'PRIMARY YOUTUBE TITLE:' : 'PRIMARY YOUTUBE TITLE:');
  lines.push(pack.primaryTitle);
  lines.push('');
  lines.push('2-SECOND OPENING HOOK:');
  lines.push(pack.twoSecondHook);
  lines.push('');
  lines.push('3 ALTERNATIVE TITLES:');
  pack.alternativeTitles.forEach((alt, idx) => {
    lines.push(`${idx + 1}. ${alt.title}`);
  });
  lines.push('');
  lines.push('SEO DESCRIPTION:');
  lines.push(pack.description);
  lines.push('');
  lines.push(`HASHTAGS (${pack.hashtags.length}):`);
  lines.push(pack.hashtags.join(' '));
  lines.push('');
  lines.push('SEARCH KEYWORDS:');
  lines.push(pack.searchKeywords.join(', '));
  lines.push('');
  lines.push('YOUTUBE TAGS:');
  lines.push(pack.tags.join(', '));
  return lines.join('\n');
}

interface BilingualSeoSectionCardProps {
  pack: BilingualLanguageSeoPack;
  sectionNumber: 1 | 2;
  seoFormat: VideoFormat;
  uiLang: UILanguage;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
}

const BilingualSeoSectionCard: React.FC<BilingualSeoSectionCardProps> = ({
  pack,
  sectionNumber,
  seoFormat,
  uiLang,
  copiedKey,
  onCopy,
}) => {
  const isUr = pack.language === 'ur';
  const prefix = isUr ? 'ur' : 'hi';
  const formatLabel = seoFormat === 'long' ? 'LONG VIDEO' : 'YOUTUBE SHORTS';
  const allTitlesText = [
    `1. ${pack.primaryTitle}`,
    ...pack.alternativeTitles.map((t, i) => `${i + 2}. ${t.title}`),
  ].join('\n');
  const hashtagsString = pack.hashtags.join(' ');
  const keywordsString = pack.searchKeywords.join(', ');
  const tagsString = pack.tags.join(', ');

  return (
    <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#071B14] p-4 sm:p-5 space-y-5">
      {/* Section Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#10B981]/20 pb-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-[#D4AF37]/15 border border-[#D4AF37]/40 px-2 py-0.5 text-[11px] font-bold text-[#F3D88B]">
              {sectionNumber}. {isUr ? 'Urdu SEO · اردو' : 'Hindi SEO · हिंदी'}
            </span>
            <span className="text-[11px] font-medium text-[#9CC0B0]">
              Deen with Iqbal
            </span>
          </div>
          <h5
            dir={isUr ? 'rtl' : 'ltr'}
            className={`mt-1.5 text-sm sm:text-base font-bold text-[#F8FAF9] ${
              isUr ? 'font-urdu-output text-right' : ''
            }`}
          >
            {isUr
              ? 'اردو یوٹیوب SEO — ٹائٹل، ڈسکرپشن، ہیش ٹیگز اور کی ورڈز'
              : 'हिंदी YouTube SEO — टाइटल, डिस्क्रिप्शन, हैशटैग और कीवर्ड्स'}
          </h5>
        </div>

        <button
          type="button"
          onClick={() =>
            onCopy(`${prefix}_pack`, formatSingleLangPackText(pack, formatLabel))
          }
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#04140E] px-3 text-xs font-bold text-[#F3D88B] hover:border-[#D4AF37] hover:bg-[#0B2A1F] whitespace-nowrap cursor-pointer"
        >
          {copiedKey === `${prefix}_pack` ? (
            <Check className="h-3.5 w-3.5 text-[#10B981]" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          <span>
            {copiedKey === `${prefix}_pack`
              ? uiLang === 'hi'
                ? 'कॉपी हो गया'
                : 'Copied'
              : isUr
                ? uiLang === 'hi'
                  ? 'पूरा उर्दू SEO कॉपी'
                  : 'Copy Urdu SEO'
                : uiLang === 'hi'
                  ? 'पूरा हिंदी SEO कॉपी'
                  : 'Copy Hindi SEO'}
          </span>
        </button>
      </div>

      {/* Primary YouTube Title */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#F3D88B]">
            <Search className="h-3.5 w-3.5 text-[#10B981]" />
            <span>
              {isUr
                ? uiLang === 'hi'
                  ? 'मुख्य YouTube टाइटल (اردو)'
                  : 'Primary YouTube Title (Urdu)'
                : uiLang === 'hi'
                  ? 'मुख्य YouTube टाइटल (हिंदी)'
                  : 'Primary YouTube Title (Hindi)'}
            </span>
            <span className="font-mono-num text-[11px] font-normal text-[#8BB3A2]">
              {pack.primaryTitle.length} chars
            </span>
          </div>
          <button
            type="button"
            onClick={() => onCopy(`${prefix}_primary_title`, pack.primaryTitle)}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#04140E] px-2.5 text-xs font-semibold text-[#F3D88B] hover:border-[#D4AF37] cursor-pointer"
          >
            {copiedKey === `${prefix}_primary_title` ? (
              <Check className="h-3.5 w-3.5 text-[#10B981]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>
              {copiedKey === `${prefix}_primary_title`
                ? uiLang === 'hi'
                  ? 'कॉपी हो गया'
                  : 'Copied'
                : uiLang === 'hi'
                  ? 'टाइटल कॉपी'
                  : 'Copy Title'}
            </span>
          </button>
        </div>

        <div
          dir={isUr ? 'rtl' : 'ltr'}
          className={`rounded-xl border border-[#D4AF37]/30 bg-[#04140E] px-4 py-3 text-sm sm:text-base font-bold text-[#F8FAF9] ${
            isUr ? 'font-urdu-output text-right text-base sm:text-lg leading-relaxed' : ''
          }`}
        >
          {pack.primaryTitle}
        </div>
      </div>

      {/* 2-Second Opening Hook */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#34D399]">
            <Zap className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>
              {isUr
                ? uiLang === 'hi'
                  ? 'पहले 2 सेकंड का हुक (اردو)'
                  : 'First 2-Second Hook (Urdu)'
                : uiLang === 'hi'
                  ? 'पहले 2 सेकंड का हुक (हिंदी)'
                  : 'First 2-Second Hook (Hindi)'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onCopy(`${prefix}_hook`, pack.twoSecondHook)}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[#10B981]/30 bg-[#04140E] px-2.5 text-[11px] font-semibold text-[#D1FAE5] hover:border-[#D4AF37] cursor-pointer"
          >
            {copiedKey === `${prefix}_hook` ? (
              <Check className="h-3 w-3 text-[#10B981]" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            <span>
              {copiedKey === `${prefix}_hook`
                ? 'Copied'
                : uiLang === 'hi'
                  ? 'हुक कॉपी'
                  : 'Copy Hook'}
            </span>
          </button>
        </div>
        <div
          dir={isUr ? 'rtl' : 'ltr'}
          className={`rounded-xl border border-[#10B981]/25 bg-[#04140E]/90 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#E2F3EC] ${
            isUr ? 'font-urdu-output text-right text-base leading-relaxed' : ''
          }`}
        >
          {pack.twoSecondHook}
        </div>
      </div>

      {/* 3 Alternative Titles (Individual Copy Button on Each) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#F3D88B]">
            {isUr
              ? uiLang === 'hi'
                ? '3 वैकल्पिक टाइटल (متبادل ٹائٹلز)'
                : '3 Alternative Titles (Urdu)'
              : uiLang === 'hi'
                ? '3 वैकल्पिक टाइटल (हिंदी)'
                : '3 Alternative Titles (Hindi)'}
          </span>
          <button
            type="button"
            onClick={() => onCopy(`${prefix}_all_titles`, allTitlesText)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#34D399] hover:text-[#F3D88B] cursor-pointer"
          >
            {copiedKey === `${prefix}_all_titles` ? (
              <Check className="h-3 w-3" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            <span>
              {copiedKey === `${prefix}_all_titles`
                ? 'Copied'
                : uiLang === 'hi'
                  ? 'सभी टाइटल कॉपी'
                  : 'Copy All Titles'}
            </span>
          </button>
        </div>

        <div className="divide-y divide-[#10B981]/15 rounded-xl border border-[#10B981]/20 bg-[#04140E]">
          {pack.alternativeTitles.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-mono-num text-[#8BB3A2]">
                  ALT 0{idx + 1} · {item.angle} · {item.title.length} chars
                </div>
                <p
                  dir={isUr ? 'rtl' : 'ltr'}
                  className={`mt-0.5 text-xs sm:text-sm font-semibold text-[#F8FAF9] ${
                    isUr ? 'font-urdu-output text-right text-base leading-relaxed' : ''
                  }`}
                >
                  {item.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onCopy(`${prefix}_alt_${idx}`, item.title)}
                className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg border border-[#10B981]/25 bg-[#071B14] px-2.5 text-[11px] font-semibold text-[#D1FAE5] hover:border-[#D4AF37] hover:text-[#F3D88B] cursor-pointer"
              >
                {copiedKey === `${prefix}_alt_${idx}` ? (
                  <Check className="h-3 w-3 text-[#10B981]" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>
                  {copiedKey === `${prefix}_alt_${idx}`
                    ? 'Copied'
                    : uiLang === 'hi'
                      ? 'कॉपी'
                      : 'Copy'}
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* SEO Description */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#F3D88B]">
            {isUr
              ? uiLang === 'hi'
                ? 'मुकम्मल SEO डिस्क्रिप्शन (اردو)'
                : 'Complete SEO Description (Urdu)'
              : uiLang === 'hi'
                ? 'वीडियो SEO डिस्क्रिप्शन (हिंदी)'
                : 'SEO Video Description (Hindi)'}
          </span>
          <button
            type="button"
            onClick={() => onCopy(`${prefix}_desc`, pack.description)}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#04140E] px-2.5 text-xs font-semibold text-[#F3D88B] hover:border-[#D4AF37] cursor-pointer"
          >
            {copiedKey === `${prefix}_desc` ? (
              <Check className="h-3.5 w-3.5 text-[#10B981]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>
              {copiedKey === `${prefix}_desc`
                ? uiLang === 'hi'
                  ? 'कॉपी हो गया'
                  : 'Copied'
                : uiLang === 'hi'
                  ? 'डिस्क्रिप्शन कॉपी'
                  : 'Copy Description'}
            </span>
          </button>
        </div>
        <div
          dir={isUr ? 'rtl' : 'ltr'}
          className={`whitespace-pre-line rounded-xl border border-[#10B981]/20 bg-[#04140E] p-3.5 text-xs sm:text-sm leading-relaxed text-[#E2F3EC] ${
            isUr ? 'font-urdu-output text-right text-base leading-loose' : ''
          }`}
        >
          {pack.description}
        </div>
      </div>

      {/* 3–5 Focused Relevant Hashtags */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#F3D88B]">
            <Hash className="h-3.5 w-3.5 text-[#10B981]" />
            <span>
              {uiLang === 'hi'
                ? `प्रासंगिक हैशटैग (${pack.hashtags.length} · 3–5 Shorts मानक)`
                : `Relevant Hashtags (${pack.hashtags.length} · 3–5 Focused)`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onCopy(`${prefix}_hashtags`, hashtagsString)}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#04140E] px-2.5 text-[11px] font-semibold text-[#F3D88B] hover:border-[#D4AF37] cursor-pointer"
          >
            {copiedKey === `${prefix}_hashtags` ? (
              <Check className="h-3 w-3 text-[#10B981]" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            <span>
              {copiedKey === `${prefix}_hashtags`
                ? 'Copied'
                : uiLang === 'hi'
                  ? 'हैशटैग कॉपी'
                  : 'Copy Hashtags'}
            </span>
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#10B981]/20 bg-[#04140E] p-3">
          {pack.hashtags.map((tag, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onCopy(`${prefix}_ht_${i}`, tag)}
              className="rounded-md border border-[#10B981]/25 bg-[#071B14] px-2.5 py-1 text-xs font-semibold text-[#F3D88B] hover:border-[#D4AF37] cursor-pointer"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Search Keywords & YouTube Tags */}
      <div className="grid grid-cols-1 gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#F3D88B]">
              <TrendingUp className="h-3.5 w-3.5 text-[#10B981]" />
              <span>
                {isUr
                  ? uiLang === 'hi'
                    ? `सर्च कीवर्ड्स (${pack.searchKeywords.length})`
                    : `Search Keywords (${pack.searchKeywords.length})`
                  : uiLang === 'hi'
                    ? `सर्च कीवर्ड्स (${pack.searchKeywords.length})`
                    : `Search Keywords (${pack.searchKeywords.length})`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onCopy(`${prefix}_keywords`, keywordsString)}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[#10B981]/30 bg-[#04140E] px-2.5 text-[11px] font-semibold text-[#D1FAE5] hover:border-[#D4AF37] cursor-pointer"
            >
              {copiedKey === `${prefix}_keywords` ? (
                <Check className="h-3 w-3 text-[#10B981]" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
              <span>
                {copiedKey === `${prefix}_keywords`
                  ? 'Copied'
                  : uiLang === 'hi'
                    ? 'कीवर्ड्स कॉपी'
                    : 'Copy Keywords'}
              </span>
            </button>
          </div>
          <div
            dir={isUr ? 'rtl' : 'ltr'}
            className={`rounded-xl border border-[#10B981]/20 bg-[#04140E] p-3 text-xs leading-relaxed text-[#D1FAE5] ${
              isUr ? 'font-urdu-output text-right text-sm leading-loose' : ''
            }`}
          >
            {keywordsString}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#F3D88B]">
              <Tag className="h-3.5 w-3.5 text-[#10B981]" />
              <span>
                {uiLang === 'hi'
                  ? `YouTube टैग्स (${pack.tags.length})`
                  : `YouTube Studio Tags (${pack.tags.length})`}
              </span>
              <span className="font-mono-num text-[11px] font-normal text-[#8BB3A2]">
                {tagsString.length}/500
              </span>
            </div>
            <button
              type="button"
              onClick={() => onCopy(`${prefix}_tags`, tagsString)}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[#10B981]/30 bg-[#04140E] px-2.5 text-[11px] font-semibold text-[#D1FAE5] hover:border-[#D4AF37] cursor-pointer"
            >
              {copiedKey === `${prefix}_tags` ? (
                <Check className="h-3 w-3 text-[#10B981]" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
              <span>
                {copiedKey === `${prefix}_tags`
                  ? 'Copied'
                  : uiLang === 'hi'
                    ? 'टैग्स कॉपी'
                    : 'Copy Tags'}
              </span>
            </button>
          </div>
          <div
            dir={isUr ? 'rtl' : 'ltr'}
            className={`rounded-xl border border-[#10B981]/20 bg-[#04140E] p-3 text-xs leading-relaxed text-[#E2F3EC] ${
              isUr ? 'font-urdu-output text-right text-sm leading-loose' : ''
            }`}
          >
            {tagsString}
          </div>
        </div>
      </div>
    </div>
  );
};

export const AutoVideoSeoPanel: React.FC<AutoVideoSeoPanelProps> = ({
  uiLang,
  seoData,
  loading,
  error,
  seoFormat,
  onChangeSeoFormat,
  seoLang,
  onRegenerateSeo,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [viewFilter, setViewFilter] = useState<BilingualViewFilter>('both');

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyText(text);
    if (ok) {
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    }
  };

  const activeBundle = seoData
    ? seoFormat === 'long'
      ? seoData.long
      : seoData.shorts
    : null;

  const hindiPack = activeBundle?.hindi;
  const urduPack = activeBundle?.urdu;
  const shortsOpt = activeBundle?.shortsOptimization;
  const hasBilingual = Boolean(hindiPack && urduPack);

  const buildCompleteCopyText = (): string => {
    if (!activeBundle) return '';
    const formatLabel =
      seoFormat === 'long' ? 'YOUTUBE LONG VIDEO SEO' : 'YOUTUBE SHORTS SEO';
    const lines: string[] = [];
    lines.push(`DEEN WITH IQBAL — BILINGUAL ${formatLabel}`);
    if (shortsOpt) {
      lines.push(`Category: ${shortsOpt.detectedCategory}`);
      lines.push(`2s Hook (Hindi): ${shortsOpt.openingHookHi}`);
      lines.push(`2s Hook (Urdu): ${shortsOpt.openingHookUr}`);
    }
    lines.push('');

    if (hindiPack) {
      lines.push('========================================');
      lines.push('1. HINDI SEO');
      lines.push('========================================');
      lines.push(formatSingleLangPackText(hindiPack, formatLabel));
      lines.push('');
    }

    if (urduPack) {
      lines.push('========================================');
      lines.push('2. URDU SEO');
      lines.push('========================================');
      lines.push(formatSingleLangPackText(urduPack, formatLabel));
      lines.push('');
    }

    if (!hindiPack && !urduPack) {
      lines.push('TITLES:');
      activeBundle.titles.forEach((t, idx) => lines.push(`${idx + 1}. ${t.title}`));
      lines.push('');
      lines.push('DESCRIPTION:');
      lines.push(activeBundle.description);
      lines.push('');
      lines.push(`HASHTAGS (${activeBundle.hashtags.length}):`);
      lines.push(activeBundle.hashtags.join(' '));
      lines.push('');
      lines.push('YOUTUBE TAGS:');
      lines.push(activeBundle.tags.join(', '));
      lines.push('');
    }

    if (activeBundle.thumbnailTexts.length > 0) {
      lines.push('THUMBNAIL TEXT IDEAS:');
      activeBundle.thumbnailTexts.forEach((txt) => lines.push(`- ${txt}`));
    }
    return lines.join('\n');
  };

  return (
    <section className="rounded-2xl border border-[#D4AF37]/35 bg-[#04140E] p-4 sm:p-6 space-y-5">
      {/* Header + Format Toggle + Full Bilingual Copy */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#10B981]/20 pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CC0B0]">
            <span className="font-semibold text-[#F3D88B]">
              {uiLang === 'hi'
                ? 'हिंदी + اردو YouTube SEO जनरेटर'
                : 'Hindi + Urdu YouTube SEO Generator'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {seoFormat === 'long'
                ? uiLang === 'hi'
                  ? 'लॉन्ग वीडियो SEO (16:9)'
                  : 'Long Video SEO (16:9)'
                : uiLang === 'hi'
                  ? 'शॉर्ट्स फ़ीड ऑप्टिमाइज़्ड (9:16)'
                  : 'Shorts Feed Optimized (9:16)'}
            </span>
          </div>
          <h4 className="mt-1 font-display text-base sm:text-lg font-bold text-[#F8FAF9]">
            {uiLang === 'hi'
              ? '1. हिंदी SEO व 2. उर्दू SEO — 2-सेकंड हुक, टाइटल, 3 विकल्प, डिस्क्रिप्शन, 3–5 हैशटैग व टैग्स'
              : '1. Hindi SEO & 2. Urdu SEO — 2s Hook, Title, 3 Alternatives, Description, 3–5 Hashtags & Tags'}
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Shorts vs Long SEO Switch */}
          <div className="inline-flex items-center gap-1 rounded-xl border border-[#10B981]/25 bg-[#071B14] p-1">
            <button
              type="button"
              onClick={() => onChangeSeoFormat('shorts')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                seoFormat === 'shorts'
                  ? 'bg-[#059669] text-white'
                  : 'text-[#9CC0B0] hover:text-white'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>{uiLang === 'hi' ? 'शॉर्ट्स SEO' : 'Shorts SEO'}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSeoFormat('long')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                seoFormat === 'long'
                  ? 'bg-[#059669] text-white'
                  : 'text-[#9CC0B0] hover:text-white'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>{uiLang === 'hi' ? 'लॉन्ग SEO' : 'Long Video SEO'}</span>
            </button>
          </div>

          {activeBundle && (
            <button
              type="button"
              onClick={() => handleCopy('all_seo', buildCompleteCopyText())}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 text-xs font-extrabold text-[#04140E] hover:bg-[#E8CC75] whitespace-nowrap cursor-pointer"
            >
              {copiedKey === 'all_seo' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>
                {copiedKey === 'all_seo'
                  ? uiLang === 'hi'
                    ? 'दोनों भाषाओं का SEO कॉपी'
                    : 'Bilingual SEO Copied'
                  : uiLang === 'hi'
                    ? 'पूरा हिंदी + उर्दू SEO कॉपी'
                    : 'Copy Full Hindi + Urdu SEO'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Bilingual View Filter Bar + Regenerate */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#10B981]/20 bg-[#071B14] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#F3D88B] whitespace-nowrap">
            {uiLang === 'hi' ? 'भाषा व्यू:' : 'Display:'}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                {
                  id: 'both',
                  label: uiLang === 'hi' ? 'दोनों (हिंदी + اردو)' : 'Both (Hindi + Urdu)',
                },
                { id: 'hi', label: '1. हिंदी SEO' },
                { id: 'ur', label: '2. اردو SEO' },
              ] as const
            ).map((opt) => {
              const active = viewFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setViewFilter(opt.id)}
                  className={`min-h-[34px] rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'border-[#D4AF37] bg-[#0B2A1F] text-[#F3D88B]'
                      : 'border-[#10B981]/20 bg-[#04140E] text-[#9CC0B0] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRegenerateSeo(seoLang)}
          disabled={loading}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#10B981]/30 bg-[#04140E] px-3 text-xs font-semibold text-[#D1FAE5] hover:border-[#D4AF37] disabled:opacity-50 whitespace-nowrap cursor-pointer"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F3D88B]" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5 text-[#34D399]" />
          )}
          <span>{uiLang === 'hi' ? 'SEO रीजनरेट करें' : 'Regenerate SEO'}</span>
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center gap-3 rounded-xl border border-[#D4AF37]/25 bg-[#071B14] p-5 text-xs text-[#F3D88B]">
          <Loader2 className="h-4 w-4 animate-spin text-[#10B981]" />
          <span>
            {uiLang === 'hi'
              ? 'आपके वीडियो विषय के लिए हिंदी और उर्दू दोनों में स्मार्ट YouTube SEO तैयार हो रहा है...'
              : 'Generating smart Hindi & Urdu YouTube SEO + Shorts Feed optimization for your video...'}
          </span>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Demo Mode Notice */}
      {seoData?.demoMode && seoData.demoNotice && !loading && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#D4AF37]/30 bg-[#071B14] px-4 py-3 text-xs text-[#F3D88B]">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
          <span>{seoData.demoNotice}</span>
        </div>
      )}

      {/* Populated Bilingual SEO Content */}
      {activeBundle && !loading && (
        <div className="space-y-6">
          {/* 3. Shorts Feed & Search Optimization Summary Banner */}
          {shortsOpt && (
            <div className="rounded-2xl border border-[#10B981]/30 bg-[#071B14] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#10B981]/15 pb-3">
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-[#D4AF37]" />
                  <h5 className="text-xs sm:text-sm font-bold text-[#F3D88B]">
                    {uiLang === 'hi'
                      ? 'शॉर्ट्स फ़ीड और सर्च ऑप्टिमाइज़ेशन (Shorts Feed Optimization)'
                      : 'Shorts Feed & Search Optimization'}
                  </h5>
                </div>
                <span className="rounded-md border border-[#10B981]/30 bg-[#04140E] px-2.5 py-1 text-[11px] font-semibold text-[#34D399]">
                  {shortsOpt.detectedCategory}
                </span>
              </div>

              {/* 2-Second Opening Hooks Side-by-Side */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-[#10B981]/20 bg-[#04140E] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#F3D88B]">
                      {uiLang === 'hi'
                        ? 'पहले 2 सेकंड का हुक (हिंदी)'
                        : 'First 2-Second Hook (Hindi)'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy('opt_hook_hi', shortsOpt.openingHookHi)}
                      className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-[#10B981]/25 bg-[#071B14] px-2 text-[11px] font-semibold text-[#D1FAE5] hover:border-[#D4AF37] cursor-pointer"
                    >
                      {copiedKey === 'opt_hook_hi' ? (
                        <Check className="h-3 w-3 text-[#10B981]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedKey === 'opt_hook_hi' ? 'Copied' : uiLang === 'hi' ? 'कॉपी' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-[#F8FAF9]">
                    {shortsOpt.openingHookHi}
                  </p>
                </div>

                <div className="rounded-xl border border-[#10B981]/20 bg-[#04140E] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#F3D88B]">
                      {uiLang === 'hi'
                        ? 'पहले 2 सेकंड का हुक (اردو)'
                        : 'First 2-Second Hook (Urdu)'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy('opt_hook_ur', shortsOpt.openingHookUr)}
                      className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-[#10B981]/25 bg-[#071B14] px-2 text-[11px] font-semibold text-[#D1FAE5] hover:border-[#D4AF37] cursor-pointer"
                    >
                      {copiedKey === 'opt_hook_ur' ? (
                        <Check className="h-3 w-3 text-[#10B981]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedKey === 'opt_hook_ur' ? 'Copied' : uiLang === 'hi' ? 'कॉपी' : 'Copy'}</span>
                    </button>
                  </div>
                  <p
                    dir="rtl"
                    className="font-urdu-output text-right text-sm sm:text-base font-semibold leading-relaxed text-[#F8FAF9]"
                  >
                    {shortsOpt.openingHookUr}
                  </p>
                </div>
              </div>

              {/* Topic-Matched Trending Keywords + Honest Discoverability Guidance */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {shortsOpt.matchedTrendingKeywords.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#34D399]">
                        {uiLang === 'hi'
                          ? 'विषय से मेल खाते ट्रेंडिंग कीवर्ड्स'
                          : 'Topic-Matched Trending Keywords'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            'opt_trending',
                            shortsOpt.matchedTrendingKeywords.join(', ')
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F3D88B] hover:underline cursor-pointer"
                      >
                        {copiedKey === 'opt_trending' ? (
                          <Check className="h-3 w-3 text-[#10B981]" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>{copiedKey === 'opt_trending' ? 'Copied' : uiLang === 'hi' ? 'कॉपी' : 'Copy'}</span>
                      </button>
                    </div>
                    <div className="rounded-xl border border-[#10B981]/20 bg-[#04140E] p-3 text-xs leading-relaxed text-[#E2F3EC]">
                      {shortsOpt.matchedTrendingKeywords.join(' · ')}
                    </div>
                  </div>
                )}

                {shortsOpt.discoverabilityTips.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-[#F3D88B]">
                      {uiLang === 'hi'
                        ? 'सही दर्शकों तक पहुँचने के सुझाव'
                        : 'Audience & Search Discoverability Tips'}
                    </span>
                    <ul className="space-y-1.5 rounded-xl border border-[#10B981]/20 bg-[#04140E] p-3 text-xs text-[#D1FAE5]">
                      {shortsOpt.discoverabilityTips.map((tip, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4AF37]" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 1. Hindi SEO & 2. Urdu SEO — Separate Bilingual Panels */}
          {hasBilingual && hindiPack && urduPack ? (
            <div
              className={`grid grid-cols-1 gap-5 ${
                viewFilter === 'both' ? 'xl:grid-cols-2' : ''
              }`}
            >
              {(viewFilter === 'both' || viewFilter === 'hi') && (
                <BilingualSeoSectionCard
                  pack={hindiPack}
                  sectionNumber={1}
                  seoFormat={seoFormat}
                  uiLang={uiLang}
                  copiedKey={copiedKey}
                  onCopy={handleCopy}
                />
              )}
              {(viewFilter === 'both' || viewFilter === 'ur') && (
                <BilingualSeoSectionCard
                  pack={urduPack}
                  sectionNumber={2}
                  seoFormat={seoFormat}
                  uiLang={uiLang}
                  copiedKey={copiedKey}
                  onCopy={handleCopy}
                />
              )}
            </div>
          ) : (
            /* Graceful Legacy Fallback */
            <div className="space-y-4 rounded-xl border border-[#10B981]/20 bg-[#071B14] p-4">
              {activeBundle.titles.map((t, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 border-b border-[#10B981]/15 pb-2.5 last:border-b-0 last:pb-0"
                >
                  <p className="text-sm font-semibold text-[#F8FAF9]">{t.title}</p>
                  <button
                    type="button"
                    onClick={() => handleCopy(`legacy_t_${idx}`, t.title)}
                    className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[#10B981]/25 bg-[#04140E] px-2.5 text-xs text-[#D1FAE5] cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                    <span>{copiedKey === `legacy_t_${idx}` ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Thumbnail Text Ideas (Preserved Existing Feature) */}
          {activeBundle.thumbnailTexts.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#F3D88B]">
                <TypeIcon className="h-4 w-4 text-[#10B981]" />
                <span>
                  {uiLang === 'hi'
                    ? 'थंबनेल / कवर टेक्स्ट सुझाव'
                    : 'Thumbnail / Cover Text Ideas'}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {activeBundle.thumbnailTexts.map((txt, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#10B981]/20 bg-[#071B14] px-3.5 py-2.5"
                  >
                    <span className="text-xs sm:text-sm font-bold text-[#F9E4A6]">
                      {txt}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(`thumb_${idx}`, txt)}
                      className="inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-md border border-[#10B981]/25 bg-[#04140E] px-2 text-[11px] font-semibold text-[#D1FAE5] hover:border-[#D4AF37] cursor-pointer"
                    >
                      {copiedKey === `thumb_${idx}` ? (
                        <Check className="h-3 w-3 text-[#10B981]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>
                        {copiedKey === `thumb_${idx}`
                          ? 'Copied'
                          : uiLang === 'hi'
                            ? 'कॉपी'
                            : 'Copy'}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
