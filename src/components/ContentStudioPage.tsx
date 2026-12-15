import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  BookOpen,
  Check,
  Clapperboard,
  Copy,
  FileText,
  Film,
  Image as ImageIcon,
  Lightbulb,
  Loader2,
  PlaySquare,
  Save,
  Scissors,
  Share2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { STUDIO_COPY } from '../data/studioCopy';
import {
  ContentResult,
  ContentToolMode,
  OutputLanguage,
  SavedProject,
  StudioPrefill,
  UILanguage,
  VideoFormat,
} from '../types';
import { postApiJson } from '../utils/apiClient';
import { copyText, getWhatsAppShareUrl } from '../utils/studioShare';
import { ThumbnailCanvasGenerator } from './ThumbnailCanvasGenerator';

interface ContentStudioPageProps {
  uiLang: UILanguage;
  prefill?: StudioPrefill | null;
  onClearPrefill: () => void;
  onSaveProject: (entry: Omit<SavedProject, 'id' | 'createdAt'>) => void;
}

export const ContentStudioPage: React.FC<ContentStudioPageProps> = ({
  uiLang,
  prefill,
  onClearPrefill,
  onSaveProject,
}) => {
  const [mode, setMode] = useState<ContentToolMode>('script');
  const [format, setFormat] = useState<VideoFormat>('shorts');
  const [outputLang, setOutputLang] = useState<OutputLanguage>('hi');
  const [tone, setTone] = useState<string>('Documentary & High-Retention');
  const [topic, setTopic] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ContentResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    if (!prefill) return;
    if (prefill.contentMode) setMode(prefill.contentMode);
    if (prefill.format) setFormat(prefill.format);
    if (prefill.topic) setTopic(prefill.topic);
    onClearPrefill();
  }, [prefill, onClearPrefill]);

  const modes: { id: ContentToolMode; label: { en: string; hi: string }; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'script', label: { en: 'Video Script', hi: 'वीडियो स्क्रिप्ट' }, icon: FileText },
    { id: 'islamic_story', label: { en: 'Islamic Story', hi: 'इस्लामी कहानी' }, icon: BookOpen },
    { id: 'islamic_ideas', label: { en: 'Islamic History Ideas', hi: 'इस्लामी इतिहास आइडियाज़' }, icon: Lightbulb },
    { id: 'scene_prompts', label: { en: 'Shorts & Scene Prompts', hi: 'सीन प्रॉम्प्ट्स' }, icon: Clapperboard },
    { id: 'thumbnail_kit', label: { en: 'Thumbnail & Editing', hi: 'थंबनेल व एडिटिंग' }, icon: ImageIcon },
  ];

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
          ? 'कृपया कंटेंट तैयार करने के लिए विषय लिखें।'
          : 'Please enter a topic or story title (at least 3 characters).'
      );
      return;
    }

    setLoading(true);
    setError(null);
    setSavedFlag(false);

    try {
      const response = await postApiJson<ContentResult>(
        '/api/content',
        {
          mode,
          topic: topic.trim(),
          format,
          outputLang,
          tone,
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

  const buildFullExport = (data: ContentResult): string => {
    return [
      `SUPER YOUTUBE STUDIO — ${mode.toUpperCase()} (${format.toUpperCase()})`,
      `Title: ${data.headline}`,
      '',
      '=== HOOK (0-5s) ===',
      data.hook,
      '',
      '=== MAIN SCRIPT / CONTENT ===',
      data.mainContent,
      '',
      '=== SCENE PROMPTS ===',
      ...data.scenePrompts.map(
        (s) => `[${s.timestamp}] ${s.visualPrompt} | Camera: ${s.cameraCue} | Audio: ${s.audioCue}`
      ),
      '',
      '=== THUMBNAIL TEXT IDEAS ===',
      ...data.thumbnailTexts.map((t, i) => `${i + 1}. ${t}`),
      '',
      '=== VIDEO EDITING TIPS ===',
      ...data.editingTips.map((tip, i) => `${i + 1}. ${tip}`),
      data.sourceNote ? `\n=== SOURCE NOTE ===\n${data.sourceNote}` : '',
    ].join('\n');
  };

  const handleSave = () => {
    if (!result) return;
    onSaveProject({
      type: 'content',
      title: result.headline || topic,
      format,
      outputLang,
      summary: `${mode.replace('_', ' ')} · ${format.toUpperCase()} · ${outputLang.toUpperCase()}`,
      fullText: buildFullExport(result),
    });
    setSavedFlag(true);
  };

  const isUrduOutput = outputLang === 'ur';

  return (
    <div className="space-y-6 pb-8">
      <div>
        <p className="text-xs font-semibold tracking-wider text-[#16834A]">
          {uiLang === 'hi'
            ? 'पेज 3 · स्क्रिप्ट, इस्लामी इतिहास, सीन प्रॉम्प्ट्स व थंबनेल'
            : 'PAGE 3 · SCRIPTS, ISLAMIC HISTORY, SCENES & HD THUMBNAILS'}
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#111111]">
          {STUDIO_COPY.navFull.content[uiLang]}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#666666]">
          {uiLang === 'hi'
            ? 'AI वीडियो स्क्रिप्ट, प्रामाणिक इस्लामी कहानियाँ, शॉर्ट्स व सीन प्रॉम्प्ट्स, एडिटिंग टिप्स और मुफ़्त HD थंबनेल इमेज तैयार करें।'
            : 'Create production scripts, authentic Islamic stories & history ideas, B-roll scene prompts, editing checklists, and downloadable HD thumbnails.'}
        </p>
      </div>

      {/* Mode Selector Tabs */}
      <div className="flex flex-wrap gap-2">
        {modes.map((m) => {
          const Icon = m.icon;
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-[#D62828] bg-[#D62828] text-white'
                  : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#333333] hover:border-[#E5E7EB] hover:text-[#111111]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{m.label[uiLang]}</span>
            </button>
          );
        })}
      </div>

      {/* Generator Form */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6 space-y-5"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Format */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#333333]">
              {uiLang === 'hi' ? 'फ़ॉर्मेट' : 'Format'}
            </label>
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-1">
              <button
                type="button"
                onClick={() => setFormat('shorts')}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  format === 'shorts'
                    ? 'bg-[#D62828] text-white'
                    : 'text-[#666666] hover:text-[#111111]'
                }`}
              >
                <PlaySquare className="h-3.5 w-3.5" />
                <span>Shorts</span>
              </button>
              <button
                type="button"
                onClick={() => setFormat('long')}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  format === 'long'
                    ? 'bg-[#D62828] text-white'
                    : 'text-[#666666] hover:text-[#111111]'
                }`}
              >
                <Film className="h-3.5 w-3.5" />
                <span>Long</span>
              </button>
            </div>
          </div>

          {/* Language */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#333333]">
              {uiLang === 'hi' ? 'भाषा' : 'Output Language'}
            </label>
            <div className="grid grid-cols-4 gap-1 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-1">
              {(
                [
                  { id: 'hi', label: 'हिंदी' },
                  { id: 'ur', label: 'اردو' },
                  { id: 'en', label: 'EN' },
                  { id: 'hinglish', label: 'Hing' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setOutputLang(item.id)}
                  className={`min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer ${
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

          {/* Tone */}
          <div>
            <label
              htmlFor="content-tone"
              className="mb-2 block text-xs font-semibold text-[#333333]"
            >
              {uiLang === 'hi' ? 'स्टाइल / टोन' : 'Storytelling Tone'}
            </label>
            <select
              id="content-tone"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] px-3 text-xs text-[#111111] focus:border-[#D62828] focus:outline-none"
            >
              <option value="Documentary & High-Retention">Documentary & High-Retention</option>
              <option value="Respectful Scholarly Islamic">Respectful Scholarly Islamic</option>
              <option value="Fast-Paced Viral Shorts">Fast-Paced Viral Shorts</option>
              <option value="Emotional Storytelling">Emotional Storytelling</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="content-topic"
            className="mb-2 block text-xs font-semibold text-[#333333]"
          >
            {mode === 'islamic_story' || mode === 'islamic_ideas'
              ? uiLang === 'hi'
                ? 'इस्लामी इतिहास विषय या घटना'
                : 'Islamic History Topic or Event'
              : uiLang === 'hi'
                ? 'वीडियो विषय या कहानी का आइडिया'
                : 'Video Topic or Story Prompt'}
          </label>
          <textarea
            id="content-topic"
            rows={2}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder={
              mode === 'islamic_story'
                ? uiLang === 'hi'
                  ? 'उदाहरण: हज़रत उमर (रज़ि.) का न्याय, ग़ज़वा-ए-ख़ंदक़, या सुलह-ए-हुदैबिया'
                  : 'e.g., Treaty of Hudaybiyyah, Justice of Hazrat Umar RA, or Hijrah to Madinah'
                : uiLang === 'hi'
                  ? 'अपना वीडियो विषय लिखें—AI स्क्रिप्ट, सीन प्रॉम्प्ट्स, थंबनेल टेक्स्ट और एडिटिंग टिप्स सब तैयार करेगा'
                  : 'Describe your video topic to generate script, scene prompts, thumbnail text hooks & editing tips'
            }
            className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-3.5 text-sm text-[#111111] placeholder-[#888888] focus:border-[#D62828] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              'Conquest of Makkah 8 AH peaceful forgiveness',
              'Compilation of Quran under Abu Bakr and Uthman RA',
              '5 YouTube editing tricks that double watch time',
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
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#D62828] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>
              {loading
                ? STUDIO_COPY.common.generating[uiLang]
                : STUDIO_COPY.common.generate[uiLang]}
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
        <div className="space-y-4">
          <div className="h-56 animate-pulse rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-6">
            <div className="h-5 w-1/2 rounded bg-[#F5F5F5]" />
            <div className="mt-4 space-y-3">
              <div className="h-3 w-full rounded bg-[#F5F5F5]" />
              <div className="h-3 w-11/12 rounded bg-[#F5F5F5]" />
              <div className="h-3 w-4/5 rounded bg-[#F5F5F5]" />
            </div>
          </div>
        </div>
      )}

      {/* AI Generated Output */}
      {!loading && result && (
        <div className="space-y-6">
          {result.demoMode && result.demoNotice && (
            <div className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] bg-[#FFFBEB] p-4 text-xs leading-relaxed text-[#16834A]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#16834A]" />
              <span>{result.demoNotice}</span>
            </div>
          )}

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-5 py-4">
            <h2
              className={`font-display text-base font-bold text-[#111111] ${
                isUrduOutput ? 'font-urdu-output' : ''
              }`}
            >
              {result.headline}
            </h2>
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
                onClick={() => handleCopy('all-content', buildFullExport(result))}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3.5 text-xs font-medium text-[#111111] hover:border-[#E5E7EB] cursor-pointer"
              >
                {copiedKey === 'all-content' ? (
                  <Check className="h-3.5 w-3.5 text-[#16834A]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>
                  {copiedKey === 'all-content'
                    ? STUDIO_COPY.common.copied[uiLang]
                    : STUDIO_COPY.common.copy[uiLang]}
                </span>
              </button>

              <a
                href={getWhatsAppShareUrl(buildFullExport(result))}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3.5 text-xs font-medium text-[#111111] hover:border-[#E5E7EB]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Source Authenticity Note (Islamic Mode) */}
          {result.sourceNote && result.sourceNote.trim().length > 0 && (
            <div className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] bg-[#FFFBEB] p-4 text-xs text-[#16834A]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <p className={isUrduOutput ? 'font-urdu-output flex-1 text-sm' : 'leading-relaxed'}>
                {result.sourceNote}
              </p>
            </div>
          )}

          {/* Opening Hook */}
          <section className="rounded-2xl border border-[#D62828] bg-[#FFFFFF] shadow-xs p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#D62828]">
                {uiLang === 'hi' ? '0–5 सेकंड ओपनिंग हुक' : '0–5 Second Opening Hook'}
              </span>
              <button
                type="button"
                onClick={() => handleCopy('hook', result.hook)}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#E5E7EB] px-2.5 text-xs text-[#333333] hover:text-[#111111] cursor-pointer"
              >
                {copiedKey === 'hook' ? (
                  <Check className="h-3.5 w-3.5 text-[#16834A]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{STUDIO_COPY.common.copy[uiLang]}</span>
              </button>
            </div>
            <p
              className={`mt-2.5 text-sm sm:text-base font-medium text-[#111111] ${
                isUrduOutput ? 'font-urdu-output' : 'leading-relaxed'
              }`}
            >
              {result.hook}
            </p>
          </section>

          {/* Main Script / Story / Ideas */}
          <section className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#111111]">
                {uiLang === 'hi' ? 'पूर्ण स्क्रिप्ट व विवरण' : 'Script & Production Breakdown'}
              </h3>
              <button
                type="button"
                onClick={() => handleCopy('main', result.mainContent)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3 text-xs text-[#111111] hover:border-[#D62828] cursor-pointer"
              >
                {copiedKey === 'main' ? (
                  <Check className="h-3.5 w-3.5 text-[#16834A]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>
                  {copiedKey === 'main'
                    ? STUDIO_COPY.common.copied[uiLang]
                    : STUDIO_COPY.common.copy[uiLang]}
                </span>
              </button>
            </div>
            <div
              className={`whitespace-pre-line rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 sm:p-5 text-sm leading-relaxed text-[#111111] ${
                isUrduOutput ? 'font-urdu-output' : ''
              }`}
            >
              {result.mainContent}
            </div>
          </section>

          {/* Video Scene Prompts Table */}
          {result.scenePrompts.length > 0 && (
            <section className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clapperboard className="h-4 w-4 text-[#16834A]" />
                  <h3 className="font-display text-base font-bold text-[#111111]">
                    {uiLang === 'hi'
                      ? 'शॉर्ट्स व वीडियो सीन प्रॉम्प्ट्स'
                      : 'Shorts & Video Scene Prompts'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      'scenes',
                      result.scenePrompts
                        .map(
                          (s) =>
                            `[${s.timestamp}] ${s.visualPrompt} (Camera: ${s.cameraCue} | Audio: ${s.audioCue})`
                        )
                        .join('\n')
                    )
                  }
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3 text-xs text-[#111111] hover:border-[#D62828] cursor-pointer"
                >
                  {copiedKey === 'scenes' ? (
                    <Check className="h-3.5 w-3.5 text-[#16834A]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{STUDIO_COPY.common.copy[uiLang]}</span>
                </button>
              </div>

              <div className="space-y-3">
                {result.scenePrompts.map((scene, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num">
                      <span className="font-semibold text-[#D62828]">
                        {scene.timestamp}
                      </span>
                      <span className="text-[#16834A]">{scene.cameraCue}</span>
                    </div>
                    <p className="mt-2 text-sm text-[#111111] leading-relaxed">
                      {scene.visualPrompt}
                    </p>
                    <p className="mt-1.5 text-xs text-[#666666]">
                      Audio / SFX: {scene.audioCue}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Editing Tips */}
          {result.editingTips.length > 0 && (
            <section className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6">
              <div className="mb-3 flex items-center gap-2">
                <Scissors className="h-4 w-4 text-[#D62828]" />
                <h3 className="font-display text-base font-bold text-[#111111]">
                  {uiLang === 'hi' ? 'वीडियो एडिटिंग टिप्स' : 'Video Editing & Retention Tips'}
                </h3>
              </div>
              <ul className="space-y-2.5 text-sm text-[#333333]">
                {result.editingTips.map((tip, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="font-mono-num text-xs font-semibold text-[#16834A]">
                      0{i + 1}.
                    </span>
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

      {/* Always-Available Free HD Thumbnail Image Generator */}
      <section className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs p-5 sm:p-6">
        <ThumbnailCanvasGenerator
          uiLang={uiLang}
          format={format}
          concept={result?.thumbnailConcept ?? null}
          suggestedTexts={result?.thumbnailTexts ?? []}
        />
      </section>
    </div>
  );
};
