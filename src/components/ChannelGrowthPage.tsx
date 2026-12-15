import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  Calendar,
  Check,
  Copy,
  Info,
  Loader2,
  Save,
  Share2,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { STUDIO_COPY } from '../data/studioCopy';
import {
  GrowthResponse,
  SavedProject,
  StudioPage,
  StudioPrefill,
  UILanguage,
} from '../types';
import { postApiJson } from '../utils/apiClient';
import { copyText, getWhatsAppShareUrl } from '../utils/studioShare';

interface ChannelGrowthPageProps {
  uiLang: UILanguage;
  onSaveProject: (entry: Omit<SavedProject, 'id' | 'createdAt'>) => void;
  onNavigate: (page: StudioPage, prefill?: StudioPrefill) => void;
}

export const ChannelGrowthPage: React.FC<ChannelGrowthPageProps> = ({
  uiLang,
  onSaveProject,
  onNavigate,
}) => {
  const [channelUrl, setChannelUrl] = useState('');
  const [niche, setNiche] = useState('Islamic History & Educational Shorts');
  const [uploadFrequency, setUploadFrequency] = useState('3 Shorts + 1 Long Video / week');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<GrowthResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  const handleAnalyze = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!channelUrl.trim()) {
      setError(
        uiLang === 'hi'
          ? 'कृपया अपना YouTube चैनल URL या @handle दर्ज करें।'
          : 'Please enter a YouTube channel URL or @handle.'
      );
      return;
    }

    setLoading(true);
    setError(null);
    setSavedFlag(false);

    try {
      const response = await postApiJson<GrowthResponse>(
        '/api/growth',
        {
          channelUrl: channelUrl.trim(),
          niche: niche.trim(),
          uploadFrequency: uploadFrequency.trim(),
          uiLang,
        },
        uiLang
      );
      if (!response.ok) {
        setError(response.error);
        return;
      }
      setData(response.data);
    } finally {
      setLoading(false);
    }
  };

  const buildGrowthExport = (res: GrowthResponse): string => {
    return [
      `SUPER YOUTUBE STUDIO — CHANNEL GROWTH PLAN`,
      `Channel: ${res.channelData.channelTitle || res.channelData.channelHandle || res.parsedUrl}`,
      `Data Mode: ${res.channelData.dataSource}`,
      '',
      '=== CHANNEL SUMMARY ===',
      res.strategy.channelSummary,
      '',
      '=== PERFORMANCE REVIEW ===',
      res.strategy.performanceReview,
      '',
      '=== NEW VIDEO IDEAS ===',
      ...res.strategy.newVideoIdeas.map(
        (v, i) => `${i + 1}. [${v.format}] ${v.title} — Hook: ${v.hook}`
      ),
      '',
      '=== COMPETITOR ANALYSIS ===',
      ...res.strategy.competitorAnalysis.map((c, i) => `${i + 1}. ${c}`),
      '',
      '=== GROWTH RECOMMENDATIONS ===',
      ...res.strategy.growthRecommendations.map((g, i) => `${i + 1}. ${g}`),
      '',
      '=== WEEKLY UPLOAD PLAN ===',
      ...res.strategy.uploadPlan.map(
        (u) => `${u.day} (${u.format}): ${u.topicAngle} — ${u.focus}`
      ),
    ].join('\n');
  };

  const handleCopyAll = async () => {
    if (!data) return;
    const ok = await copyText(buildGrowthExport(data));
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleSave = () => {
    if (!data) return;
    onSaveProject({
      type: 'growth',
      title:
        data.channelData.channelTitle ||
        data.channelData.channelHandle ||
        data.parsedUrl,
      format: 'channel',
      summary: `Channel Growth Plan · ${data.strategy.newVideoIdeas.length} video ideas · 7-day upload schedule`,
      fullText: buildGrowthExport(data),
    });
    setSavedFlag(true);
  };

  const formatNum = (val: number | null | undefined): string => {
    if (val === null || val === undefined) return '—';
    return new Intl.NumberFormat('en-US').format(val);
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <p className="text-xs font-semibold tracking-wider text-[#16834A]">
          {uiLang === 'hi'
            ? 'पेज 4 · चैनल विश्लेषण व ग्रोथ प्लानर'
            : 'PAGE 4 · CHANNEL AUDIT, IDEAS & UPLOAD PLANNER'}
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#111111]">
          {STUDIO_COPY.navFull.growth[uiLang]}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#666666]">
          {uiLang === 'hi'
            ? 'YouTube चैनल URL डालकर वास्तविक सार्वजनिक डेटा (YouTube API उपलब्ध होने पर), नए वीडियो आइडियाज़, कॉम्पिटिटर विश्लेषण और साप्ताहिक अपलोड प्लान पाएँ।'
            : 'Analyze any YouTube channel URL using official public YouTube API data when configured—zero fabricated analytics—plus video ideas, competitor positioning, and a weekly upload plan.'}
        </p>
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleAnalyze}
        className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6 space-y-4"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <label
              htmlFor="channel-url-input"
              className="mb-2 block text-xs font-semibold text-[#333333]"
            >
              {uiLang === 'hi'
                ? 'YouTube चैनल URL या @handle'
                : 'YouTube Channel URL or @handle'}
            </label>
            <input
              id="channel-url-input"
              type="text"
              value={channelUrl}
              onChange={(e) => setChannelUrl(e.target.value)}
              placeholder="https://youtube.com/@yourchannel"
              className="w-full min-h-[46px] rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] px-4 text-sm text-[#111111] placeholder-[#888888] focus:border-[#D62828] focus:outline-none"
            />
          </div>

          <div className="lg:col-span-4">
            <label
              htmlFor="channel-niche-input"
              className="mb-2 block text-xs font-semibold text-[#333333]"
            >
              {uiLang === 'hi' ? 'चैनल का विषय (Niche)' : 'Channel Niche'}
            </label>
            <input
              id="channel-niche-input"
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] px-4 text-sm text-[#111111] focus:border-[#D62828] focus:outline-none"
            />
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="upload-freq-input"
              className="mb-2 block text-xs font-semibold text-[#333333]"
            >
              {uiLang === 'hi' ? 'वर्तमान अपलोड गति' : 'Upload Schedule'}
            </label>
            <input
              id="upload-freq-input"
              type="text"
              value={uploadFrequency}
              onChange={(e) => setUploadFrequency(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] px-4 text-sm text-[#111111] focus:border-[#D62828] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 text-xs text-[#666666]">
            <ShieldCheck className="h-4 w-4 text-[#16834A] shrink-0" />
            <span>
              {uiLang === 'hi'
                ? 'कोई नकली एनालिटिक्स नहीं—केवल आधिकारिक सार्वजनिक YouTube API डेटा या स्पष्ट रणनीति।'
                : 'Zero fake analytics—uses official YouTube public APIs when configured, never simulated stats.'}
            </span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#D62828] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <TrendingUp className="h-4 w-4" />
            )}
            <span>
              {loading
                ? STUDIO_COPY.common.generating[uiLang]
                : uiLang === 'hi'
                  ? 'चैनल विश्लेषण शुरू करें'
                  : 'Analyze Channel'}
            </span>
          </button>
        </div>
      </form>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#D62828] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D62828]" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-6"
            >
              <div className="h-4 w-1/3 rounded bg-[#F5F5F5]" />
              <div className="mt-4 space-y-2.5">
                <div className="h-3 w-full rounded bg-[#F5F5F5]" />
                <div className="h-3 w-4/5 rounded bg-[#F5F5F5]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !data && !error && (
        <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-10 text-center">
          <TrendingUp className="mx-auto h-8 w-8 text-[#16834A]" />
          <h2 className="mt-3 font-display text-base font-bold text-[#111111]">
            {uiLang === 'hi'
              ? 'अपना YouTube चैनल URL पेस्ट करें'
              : 'Paste Any YouTube Channel URL to Build Your Growth Blueprint'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#666666]">
            {uiLang === 'hi'
              ? 'चैनल विश्लेषण, कॉम्पिटिटर पोज़िशनिंग, 6 नए वीडियो आइडियाज़ और 7-दिन का अपलोड कैलेंडर तुरंत तैयार होगा।'
              : 'Get channel positioning analysis, honest video performance review when API data is available, 6 next video ideas, competitor angles, and a 7-day upload schedule.'}
          </p>
        </div>
      )}

      {/* Analysis Output */}
      {!loading && data && (
        <div className="space-y-6">
          {data.demoMode && data.demoNotice && (
            <div className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] bg-[#FFFBEB] p-4 text-xs leading-relaxed text-[#16834A]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#16834A]" />
              <span>{data.demoNotice}</span>
            </div>
          )}

          {/* Transparent Official Data Status Notice */}
          <div className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] bg-[#FFFBEB] p-4 text-xs text-[#16834A]">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-1">
              <div className="font-semibold text-[#111111]">
                {data.channelData.channelTitle ||
                  data.channelData.channelHandle ||
                  data.parsedUrl}
                {data.channelData.oEmbedVideoTitle && (
                  <span className="font-normal text-[#333333]">
                    {' '}
                    · {data.channelData.oEmbedVideoTitle}
                  </span>
                )}
              </div>
              <p className="leading-relaxed">{data.channelData.apiNotice}</p>
            </div>
          </div>

          {/* Save & Share Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-5 py-3.5">
            <span className="text-xs font-mono-num text-[#666666]">
              {data.parsedUrl}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSave}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold cursor-pointer ${
                  savedFlag
                    ? 'border-[#16834A]/40 bg-[#ECFDF3] text-[#16834A]'
                    : 'border-[#16834A]/35 bg-[#FFFBEB] text-[#16834A]'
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
                onClick={handleCopyAll}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3.5 text-xs text-[#111111] hover:border-[#E5E7EB] cursor-pointer"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[#16834A]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>
                  {copied
                    ? STUDIO_COPY.common.copied[uiLang]
                    : STUDIO_COPY.common.copy[uiLang]}
                </span>
              </button>
              <a
                href={getWhatsAppShareUrl(buildGrowthExport(data))}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3.5 text-xs text-[#111111] hover:border-[#E5E7EB]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Official Live Public Metrics (ONLY rendered when real YouTube Data API v3 data exists!) */}
          {data.channelData.dataSource === 'youtube_data_api_v3' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-4">
                  <div className="text-xs text-[#666666]">
                    {uiLang === 'hi' ? 'सब्सक्राइबर्स (सार्वजनिक)' : 'Public Subscribers'}
                  </div>
                  <div className="mt-1 font-mono-num text-xl sm:text-2xl font-bold text-[#111111]">
                    {formatNum(data.channelData.subscriberCount)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-4">
                  <div className="text-xs text-[#666666]">
                    {uiLang === 'hi' ? 'कुल व्यूज़' : 'Total Views'}
                  </div>
                  <div className="mt-1 font-mono-num text-xl sm:text-2xl font-bold text-[#16834A]">
                    {formatNum(data.channelData.viewCount)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-4">
                  <div className="text-xs text-[#666666]">
                    {uiLang === 'hi' ? 'सार्वजनिक वीडियो' : 'Public Videos'}
                  </div>
                  <div className="mt-1 font-mono-num text-xl sm:text-2xl font-bold text-[#111111]">
                    {formatNum(data.channelData.videoCount)}
                  </div>
                </div>
              </div>

              {data.channelData.recentVideos.length > 0 && (
                <section className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5">
                  <h2 className="mb-3 font-display text-base font-bold text-[#111111]">
                    {uiLang === 'hi'
                      ? 'हालिया सार्वजनिक वीडियो प्रदर्शन (YouTube API)'
                      : 'Recent Public Video Performance (YouTube Data API v3)'}
                  </h2>
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E7EB] text-[#666666]">
                        <th className="py-2.5 pe-4 font-medium">Video Title</th>
                        <th className="py-2.5 px-3 text-right font-medium">Views</th>
                        <th className="py-2.5 px-3 text-right font-medium">Likes</th>
                        <th className="py-2.5 ps-3 text-right font-medium">Comments</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB]">
                      {data.channelData.recentVideos.map((vid, idx) => (
                        <tr key={idx} className="hover:bg-white/[0.02]">
                          <td className="py-3 pe-4 font-medium text-[#111111]">
                            {vid.title}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-num text-[#111111]">
                            {formatNum(vid.viewCount)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-num text-[#16834A]">
                            {formatNum(vid.likeCount)}
                          </td>
                          <td className="py-3 ps-3 text-right font-mono-num text-[#666666]">
                            {formatNum(vid.commentCount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              )}
            </div>
          )}

          {/* Channel Analysis & Video Performance Review */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6">
              <h2 className="font-display text-base font-bold text-[#111111]">
                {uiLang === 'hi' ? 'चैनल विश्लेषण' : 'Channel Positioning Analysis'}
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#333333]">
                {data.strategy.channelSummary}
              </p>
            </section>

            <section className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6">
              <h2 className="font-display text-base font-bold text-[#111111]">
                {uiLang === 'hi'
                  ? 'वीडियो प्रदर्शन समीक्षा'
                  : 'Video Performance Review'}
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#333333]">
                {data.strategy.performanceReview}
              </p>
            </section>
          </div>

          {/* 6 New Video Ideas with 1-Click Jump to SEO/Script */}
          <section className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#16834A]" />
              <h2 className="font-display text-base font-bold text-[#111111]">
                {uiLang === 'hi' ? 'अगले 6 नए वीडियो आइडियाज़' : '6 Tailored New Video Ideas'}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {data.strategy.newVideoIdeas.map((idea, idx) => {
                const isShort = idea.format.toLowerCase().includes('short');
                return (
                  <div
                    key={idx}
                    className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4"
                  >
                    <div>
                      <div className="text-[11px] font-mono-num font-semibold text-[#D62828] uppercase">
                        0{idx + 1} · {idea.format}
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-[#111111]">
                        {idea.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-[#16834A]">
                        Hook: {idea.hook}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#666666]">
                        {idea.whyItWorks}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate('seo', {
                            topic: idea.title,
                            format: isShort ? 'shorts' : 'long',
                          })
                        }
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#E5E7EB] px-2.5 text-xs font-medium text-[#111111] hover:border-[#D62828] cursor-pointer"
                      >
                        <span>{uiLang === 'hi' ? 'SEO बनाएँ' : 'Build SEO'}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate('content', {
                            topic: idea.title,
                            format: isShort ? 'shorts' : 'long',
                            contentMode: 'script',
                          })
                        }
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#E5E7EB] px-2.5 text-xs font-medium text-[#16834A] hover:border-[#16834A] cursor-pointer"
                      >
                        <span>{uiLang === 'hi' ? 'स्क्रिप्ट' : 'Script'}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Competitor Analysis & Growth Recommendations */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6">
              <div className="mb-3 flex items-center gap-2">
                <Target className="h-4 w-4 text-[#D62828]" />
                <h2 className="font-display text-base font-bold text-[#111111]">
                  {uiLang === 'hi' ? 'कॉम्पिटिटर विश्लेषण' : 'Competitor Gap Analysis'}
                </h2>
              </div>
              <ul className="space-y-2.5 text-sm text-[#333333]">
                {data.strategy.competitorAnalysis.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D62828]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6">
              <div className="mb-3 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#16834A]" />
                <h2 className="font-display text-base font-bold text-[#111111]">
                  {uiLang === 'hi'
                    ? 'ग्रोथ सिफ़ारिशें'
                    : 'Actionable Growth Recommendations'}
                </h2>
              </div>
              <ul className="space-y-2.5 text-sm text-[#333333]">
                {data.strategy.growthRecommendations.map((rec, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="font-mono-num text-xs font-semibold text-[#D62828]">
                      0{i + 1}.
                    </span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* 7-Day Upload Planning Table */}
          <section className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#D62828]" />
              <h2 className="font-display text-base font-bold text-[#111111]">
                {uiLang === 'hi' ? 'साप्ताहिक अपलोड प्लानर' : 'Weekly Upload Planning Calendar'}
              </h2>
            </div>

            <table className="w-full min-w-[540px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-[#666666]">
                  <th className="py-2.5 pe-4 font-medium">Day</th>
                  <th className="py-2.5 px-3 font-medium">Format</th>
                  <th className="py-2.5 px-3 font-medium">Topic Angle</th>
                  <th className="py-2.5 ps-3 font-medium">Growth Focus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {data.strategy.uploadPlan.map((slot, idx) => (
                  <tr key={idx} className="hover:bg-white/[0.02]">
                    <td className="py-3 pe-4 font-semibold text-[#16834A] whitespace-nowrap">
                      {slot.day}
                    </td>
                    <td className="py-3 px-3 font-mono-num text-[#111111] whitespace-nowrap">
                      {slot.format}
                    </td>
                    <td className="py-3 px-3 text-[#111111]">{slot.topicAngle}</td>
                    <td className="py-3 ps-3 text-[#666666]">{slot.focus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </div>
  );
};
