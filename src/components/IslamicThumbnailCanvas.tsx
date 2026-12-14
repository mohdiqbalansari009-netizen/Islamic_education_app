import React, { useEffect, useRef, useState } from 'react';
import { Download, ImagePlus, RefreshCw } from 'lucide-react';
import { ISLAMIC_THUMBNAIL_BACKDROPS } from '../data/islamicCreatorData';
import { ThumbnailConcept, UILanguage, VideoFormat } from '../types';

interface IslamicThumbnailCanvasProps {
  uiLang: UILanguage;
  format: VideoFormat;
  concept?: ThumbnailConcept | null;
  suggestedTexts?: string[];
  arabicMotif?: string;
}

const ARABIC_SCRIPT_REGEX = /[\u0600-\u06FF]/;

const CALLIGRAPHY_MOTIFS = [
  { id: 'none', label: 'None', text: '' },
  { id: 'bismillah', label: 'بِسْمِ اللَّهِ', text: 'بِسْمِ اللَّهِ' },
  { id: 'seerah', label: 'السيرة النبوية', text: 'السيرة النبوية' },
  { id: 'hadith', label: 'صحيح البخاري', text: 'صحيح البخاري' },
  { id: 'jummah', label: 'جمعة مباركة', text: 'جمعة مباركة' },
  { id: 'quran', label: 'القرآن الكريم', text: 'القرآن الكريم' },
];

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

export const IslamicThumbnailCanvas: React.FC<IslamicThumbnailCanvasProps> = ({
  uiLang,
  format,
  concept,
  suggestedTexts = [],
  arabicMotif = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [backdropId, setBackdropId] = useState<string>('emerald_arch');
  const [customImageUrl, setCustomImageUrl] = useState<string | null>(null);
  const [primaryText, setPrimaryText] = useState<string>(
    uiLang === 'hi' ? 'सच्चा इस्लामी इतिहास' : 'AUTHENTIC ISLAMIC HISTORY'
  );
  const [secondaryText, setSecondaryText] = useState<string>(
    uiLang === 'hi'
      ? 'क़ुरआन और सहीह बुखारी के प्रामाणिक संदर्भ'
      : 'Grounded in Quran & Verified References'
  );
  const [topCalligraphy, setTopCalligraphy] = useState<string>('بِسْمِ اللَّهِ');
  const [kickerText, setKickerText] = useState<string>('DOCUMENTARY');
  const [accentColor, setAccentColor] = useState<string>('#D4AF37');

  useEffect(() => {
    if (!concept) return;
    if (concept.primaryText) setPrimaryText(concept.primaryText);
    if (concept.secondaryText) setSecondaryText(concept.secondaryText);
    if (concept.badgeText) setKickerText(concept.badgeText);
  }, [concept]);

  useEffect(() => {
    if (arabicMotif && arabicMotif.trim().length <= 36 && ARABIC_SCRIPT_REGEX.test(arabicMotif)) {
      setTopCalligraphy(arabicMotif.trim());
    }
  }, [arabicMotif]);

  const width = format === 'shorts' ? 1080 : 1280;
  const height = format === 'shorts' ? 1920 : 720;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const selectedBg =
      ISLAMIC_THUMBNAIL_BACKDROPS.find((b) => b.id === backdropId) ||
      ISLAMIC_THUMBNAIL_BACKDROPS[0];
    const imgSrc = customImageUrl || selectedBg.src;

    const isUrduOrArabic = ARABIC_SCRIPT_REGEX.test(primaryText);

    const drawOverlay = () => {
      // Deep emerald-obsidian directional contrast scrim
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, 'rgba(3, 18, 13, 0.90)');
      grad.addColorStop(0.55, 'rgba(4, 24, 17, 0.56)');
      grad.addColorStop(1, 'rgba(3, 14, 10, 0.84)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Elegant double antique-gold geometric frame
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, width - 48, height - 48);

      ctx.strokeStyle = 'rgba(16, 185, 129, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(36, 36, width - 72, height - 72);

      // Subtle emerald-gold corner ornaments
      const cLen = format === 'shorts' ? 54 : 44;
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 5;
      // Top-left
      ctx.beginPath();
      ctx.moveTo(24, 24 + cLen);
      ctx.lineTo(24, 24);
      ctx.lineTo(24 + cLen, 24);
      // Top-right
      ctx.moveTo(width - 24 - cLen, 24);
      ctx.lineTo(width - 24, 24);
      ctx.lineTo(width - 24, 24 + cLen);
      // Bottom-left
      ctx.moveTo(24, height - 24 - cLen);
      ctx.lineTo(24, height - 24);
      ctx.lineTo(24 + cLen, height - 24);
      // Bottom-right
      ctx.moveTo(width - 24 - cLen, height - 24);
      ctx.lineTo(width - 24, height - 24);
      ctx.lineTo(width - 24, height - 24 - cLen);
      ctx.stroke();

      const padX = format === 'shorts' ? 88 : 92;
      const contentWidth = width - padX * 2;
      const anchorX = isUrduOrArabic ? width - padX : padX;

      ctx.direction = isUrduOrArabic ? 'rtl' : 'ltr';
      ctx.textAlign = isUrduOrArabic ? 'right' : 'left';

      // Top Arabic calligraphy motif (always centered at top)
      if (topCalligraphy.trim()) {
        ctx.save();
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.font = `600 ${format === 'shorts' ? 54 : 40}px "Noto Nastaliq Urdu", serif`;
        ctx.fillStyle = '#F3D88B';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 16;
        ctx.fillText(topCalligraphy.trim(), width / 2, format === 'shorts' ? 110 : 58);
        ctx.restore();
      }

      const startY = format === 'shorts' ? height * 0.40 : height * 0.31;

      // Kicker label
      if (kickerText.trim()) {
        ctx.save();
        ctx.direction = 'ltr';
        ctx.textAlign = isUrduOrArabic ? 'right' : 'left';
        ctx.font = `700 ${format === 'shorts' ? 34 : 26}px "Outfit", "Noto Sans Devanagari", sans-serif`;
        ctx.fillStyle = accentColor;
        ctx.textBaseline = 'bottom';
        ctx.fillText(kickerText.trim().toUpperCase(), anchorX, startY - 22);
        ctx.restore();
      }

      // Main Headline
      const headlineSize = isUrduOrArabic
        ? format === 'shorts'
          ? 92
          : 78
        : format === 'shorts'
          ? 106
          : 88;
      ctx.font = isUrduOrArabic
        ? `700 ${headlineSize}px "Noto Nastaliq Urdu", serif`
        : `800 ${headlineSize}px "Outfit", "Noto Sans Devanagari", sans-serif`;
      ctx.textBaseline = 'top';

      const lines = wrapLines(ctx, primaryText || 'ISLAMIC CREATOR MODE', contentWidth, 3);
      ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;

      let cursorY = startY;
      const lineFactor = isUrduOrArabic ? 1.58 : 1.18;
      lines.forEach((line, index) => {
        ctx.fillStyle =
          index === lines.length - 1 && lines.length > 1 ? '#F3D88B' : '#FFFFFF';
        ctx.fillText(line, anchorX, cursorY);
        cursorY += headlineSize * lineFactor;
      });

      // Supporting Subtitle
      if (secondaryText.trim()) {
        const subIsRtl = ARABIC_SCRIPT_REGEX.test(secondaryText);
        ctx.direction = subIsRtl ? 'rtl' : 'ltr';
        ctx.textAlign = subIsRtl ? 'right' : 'left';
        const subX = subIsRtl ? width - padX : padX;
        const subSize = subIsRtl
          ? format === 'shorts'
            ? 42
            : 34
          : format === 'shorts'
            ? 44
            : 34;
        ctx.font = subIsRtl
          ? `600 ${subSize}px "Noto Nastaliq Urdu", serif`
          : `600 ${subSize}px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif`;
        ctx.fillStyle = '#D1FAE5';
        ctx.shadowBlur = 12;

        const subLines = wrapLines(ctx, secondaryText, contentWidth, 2);
        cursorY += 16;
        subLines.forEach((line) => {
          ctx.fillText(line, subX, cursorY);
          cursorY += subSize * (subIsRtl ? 1.65 : 1.32);
        });
      }

      // Reset shadow and draw footer format cue + golden brand signature
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = 'rgba(243, 216, 139, 0.78)';
      ctx.font = `600 ${format === 'shorts' ? 26 : 19}px "JetBrains Mono", monospace`;
      ctx.fillText(
        format === 'shorts' ? '9:16 SHORTS HD' : '16:9 YOUTUBE HD',
        padX,
        height - 76
      );

      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      const brandFontSize = format === 'shorts' ? 32 : 25;
      ctx.font = `700 ${brandFontSize}px "Cinzel", "Outfit", Georgia, serif`;
      ctx.shadowColor = 'rgba(212, 175, 55, 0.72)';
      ctx.shadowBlur = 14;
      const brandGrad = ctx.createLinearGradient(0, height - 102, 0, height - 70);
      brandGrad.addColorStop(0, '#FFF6CC');
      brandGrad.addColorStop(0.5, '#F0CE73');
      brandGrad.addColorStop(1, '#C99828');
      ctx.fillStyle = brandGrad;
      ctx.fillText('Deen with Iqbal', width - padX, height - 74);
      ctx.restore();
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const imgRatio = img.width / img.height;
      const canvasRatio = width / height;
      let drawW = width;
      let drawH = height;
      let offsetX = 0;
      let offsetY = 0;

      if (imgRatio > canvasRatio) {
        drawW = height * imgRatio;
        offsetX = -(drawW - width) / 2;
      } else {
        drawH = width / imgRatio;
        offsetY = -(drawH - height) / 2;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      drawOverlay();
    };
    img.onerror = () => {
      ctx.fillStyle = '#04140E';
      ctx.fillRect(0, 0, width, height);
      drawOverlay();
    };
    img.src = imgSrc;
  }, [
    backdropId,
    customImageUrl,
    primaryText,
    secondaryText,
    topCalligraphy,
    kickerText,
    accentColor,
    width,
    height,
    format,
  ]);

  const handleUploadPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `islamic-studio-thumbnail-${format}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-[#F8FAF9]">
            {uiLang === 'hi'
              ? 'मुफ़्त HD इस्लामिक थंबनेल स्टूडियो (गैर-चित्रात्मक)'
              : 'Free HD Islamic Thumbnail Studio (Non-Figurative)'}
          </h3>
          <p className="text-xs text-[#9CC0B0] font-mono-num">
            {format === 'shorts'
              ? '1080 × 1920 PNG · Hindi / Urdu / English'
              : '1280 × 720 PNG · Hindi / Urdu / English'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadPng}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#04140E] transition-colors hover:bg-[#E8CC75] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>
            {uiLang === 'hi' ? 'HD PNG डाउनलोड करें' : 'Download HD PNG'}
          </span>
        </button>
      </div>

      {/* Live Canvas Preview */}
      <div className="overflow-hidden rounded-xl border border-[#D4AF37]/25 bg-[#030F0B] p-2">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className={`mx-auto block rounded-lg ${
            format === 'shorts'
              ? 'max-h-[430px] w-auto aspect-[9/16]'
              : 'w-full h-auto aspect-video'
          }`}
        />
      </div>

      {/* Click-to-Apply AI Text Suggestions */}
      {suggestedTexts.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium text-[#F3D88B]">
            {uiLang === 'hi'
              ? 'AI सुझाए गए हेडलाइन टेक्स्ट (थंबनेल पर लगाने के लिए क्लिक करें):'
              : 'AI Headline Suggestions (click any to apply to canvas):'}
          </p>
          <div className="flex flex-wrap gap-2">
            {suggestedTexts.map((txt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPrimaryText(txt)}
                className="min-h-[38px] rounded-lg border border-[#D4AF37]/25 bg-[#0A221A] px-3 py-1.5 text-xs font-medium text-[#F8FAF9] transition-colors hover:border-[#D4AF37] hover:text-[#F3D88B] cursor-pointer"
              >
                {txt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Typography & Motif Controls */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9CC0B0]">
            {uiLang === 'hi'
              ? 'मुख्य हेडलाइन (हिंदी / اردو / English)'
              : 'Main Headline (Hindi / اردو / English)'}
          </label>
          <input
            type="text"
            value={primaryText}
            onChange={(e) => setPrimaryText(e.target.value)}
            maxLength={70}
            dir={ARABIC_SCRIPT_REGEX.test(primaryText) ? 'rtl' : 'ltr'}
            className="w-full min-h-[44px] rounded-lg border border-[#10B981]/25 bg-[#04140E] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9CC0B0]">
            {uiLang === 'hi' ? 'सबटाइटल / संदर्भ लाइन' : 'Subtitle / Reference Line'}
          </label>
          <input
            type="text"
            value={secondaryText}
            onChange={(e) => setSecondaryText(e.target.value)}
            maxLength={95}
            dir={ARABIC_SCRIPT_REGEX.test(secondaryText) ? 'rtl' : 'ltr'}
            className="w-full min-h-[44px] rounded-lg border border-[#10B981]/25 bg-[#04140E] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9CC0B0]">
            {uiLang === 'hi' ? 'टॉप लेबल (वैकल्पिक)' : 'Top Kicker Label (Optional)'}
          </label>
          <input
            type="text"
            value={kickerText}
            onChange={(e) => setKickerText(e.target.value)}
            maxLength={28}
            className="w-full min-h-[44px] rounded-lg border border-[#10B981]/25 bg-[#04140E] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9CC0B0]">
            {uiLang === 'hi' ? 'फ़्रेम और एक्सेंट रंग' : 'Frame & Accent Color'}
          </label>
          <div className="flex items-center gap-2">
            {[
              { color: '#D4AF37', name: uiLang === 'hi' ? 'सुनहरा' : 'Gold' },
              { color: '#10B981', name: uiLang === 'hi' ? 'पन्ना हरा' : 'Emerald' },
              { color: '#F8FAF9', name: uiLang === 'hi' ? 'सफ़ेद' : 'Ivory' },
            ].map((swatch) => (
              <button
                key={swatch.color}
                type="button"
                onClick={() => setAccentColor(swatch.color)}
                className={`min-h-[44px] flex-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  accentColor === swatch.color
                    ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#F3D88B]'
                    : 'border-[#10B981]/20 bg-[#04140E] text-[#9CC0B0]'
                }`}
              >
                {swatch.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Top Arabic Calligraphic Header Preset */}
      <div>
        <span className="mb-2 block text-xs font-medium text-[#9CC0B0]">
          {uiLang === 'hi' ? 'शीर्ष अरबी कैलीग्राफ़ी मोटिफ़' : 'Top Arabic Calligraphy Motif'}
        </span>
        <div className="flex flex-wrap gap-2">
          {CALLIGRAPHY_MOTIFS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setTopCalligraphy(m.text)}
              className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                topCalligraphy === m.text
                  ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#F3D88B]'
                  : 'border-[#10B981]/20 bg-[#04140E] text-[#D1FAE5] hover:border-[#D4AF37]/50'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Non-Figurative Islamic Backdrops + Upload */}
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#9CC0B0]">
            {uiLang === 'hi'
              ? 'गैर-चित्रात्मक इस्लामिक बैकग्राउंड चुनें या फ़ोटो अपलोड करें'
              : 'Non-Figurative Architectural Backdrops or Upload Photo'}
          </span>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadPhoto}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/30 bg-[#0A221A] px-3 py-1.5 text-xs font-medium text-[#F3D88B] hover:border-[#D4AF37] cursor-pointer"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span>{uiLang === 'hi' ? 'फ़ोटो अपलोड' : 'Upload Photo'}</span>
            </button>
            {customImageUrl && (
              <button
                type="button"
                onClick={() => setCustomImageUrl(null)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#10B981]/25 px-2.5 text-xs text-[#9CC0B0] hover:text-white cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {ISLAMIC_THUMBNAIL_BACKDROPS.map((bg) => (
            <button
              key={bg.id}
              type="button"
              onClick={() => {
                setCustomImageUrl(null);
                setBackdropId(bg.id);
              }}
              className={`group overflow-hidden rounded-lg border text-start transition-colors cursor-pointer ${
                !customImageUrl && backdropId === bg.id
                  ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]'
                  : 'border-[#10B981]/20 hover:border-[#D4AF37]/50'
              }`}
            >
              <img
                src={bg.src}
                alt={bg.label[uiLang]}
                referrerPolicy="no-referrer"
                className="aspect-video w-full object-cover"
              />
              <div className="truncate bg-[#04140E] px-2 py-1.5 text-[11px] text-[#D1FAE5]">
                {bg.label[uiLang]}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
