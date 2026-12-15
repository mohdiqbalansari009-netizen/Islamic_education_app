import React, { useEffect, useRef, useState } from 'react';
import { Download, ImagePlus, RefreshCw } from 'lucide-react';
import { THUMBNAIL_BACKDROPS } from '../data/studioCopy';
import { ThumbnailConcept, UILanguage, VideoFormat } from '../types';

interface ThumbnailCanvasGeneratorProps {
  uiLang: UILanguage;
  format: VideoFormat;
  concept?: ThumbnailConcept | null;
  suggestedTexts?: string[];
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines.slice(0, 3);
}

export const ThumbnailCanvasGenerator: React.FC<
  ThumbnailCanvasGeneratorProps
> = ({ uiLang, format, concept, suggestedTexts = [] }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [backdropId, setBackdropId] = useState<string>('crimson');
  const [customImageUrl, setCustomImageUrl] = useState<string | null>(null);
  const [primaryText, setPrimaryText] = useState<string>(
    uiLang === 'hi' ? 'सच्ची ऐतिहासिक कहानी' : 'THE UNTOLD STORY'
  );
  const [secondaryText, setSecondaryText] = useState<string>(
    uiLang === 'hi'
      ? 'प्रामाणिक संदर्भों के साथ पूरा विश्लेषण'
      : 'Full Breakdown With Verified Facts'
  );
  const [badgeText, setBadgeText] = useState<string>('MUST WATCH');
  const [accentColor, setAccentColor] = useState<string>('#E11D48');
  const [headlineColor, setHeadlineColor] = useState<string>('#FAFAFA');

  // Sync AI-generated concept when a new one arrives
  useEffect(() => {
    if (!concept) return;
    if (concept.primaryText) setPrimaryText(concept.primaryText);
    if (concept.secondaryText) setSecondaryText(concept.secondaryText);
    if (concept.badgeText) setBadgeText(concept.badgeText);
    if (concept.suggestedPalette === 'islamic') {
      setBackdropId('islamic');
      setAccentColor('#D4AF37');
      setHeadlineColor('#FAFAFA');
    } else if (concept.suggestedPalette === 'gold') {
      setBackdropId('gold');
      setAccentColor('#D4AF37');
      setHeadlineColor('#FFF7D6');
    } else if (concept.suggestedPalette === 'studio') {
      setBackdropId('studio');
      setAccentColor('#E11D48');
      setHeadlineColor('#FAFAFA');
    } else {
      setBackdropId('crimson');
      setAccentColor('#E11D48');
      setHeadlineColor('#FAFAFA');
    }
  }, [concept]);

  const width = format === 'shorts' ? 1080 : 1280;
  const height = format === 'shorts' ? 1920 : 720;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const selectedBackdrop =
      THUMBNAIL_BACKDROPS.find((b) => b.id === backdropId) ||
      THUMBNAIL_BACKDROPS[0];
    const imgSrc = customImageUrl || selectedBackdrop.src;

    const drawOverlay = () => {
      // Dark cinematic directional scrim
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, 'rgba(9, 9, 11, 0.88)');
      grad.addColorStop(0.55, 'rgba(9, 9, 11, 0.50)');
      grad.addColorStop(1, 'rgba(9, 9, 11, 0.78)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Subtle frame line
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, width - 48, height - 48);

      // Accent top bar strip
      ctx.fillStyle = accentColor;
      ctx.fillRect(24, 24, width * 0.28, 8);

      const padX = format === 'shorts' ? 84 : 88;
      const contentWidth = width - padX * 2;
      const startY = format === 'shorts' ? height * 0.42 : height * 0.33;

      // Badge kicker
      if (badgeText.trim()) {
        ctx.font = `700 ${format === 'shorts' ? 38 : 30}px "Outfit", "Noto Sans Devanagari", sans-serif`;
        const bText = badgeText.trim().toUpperCase();
        const metrics = ctx.measureText(bText);
        const bw = metrics.width + 44;
        const bh = format === 'shorts' ? 66 : 52;
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.roundRect(padX, startY - bh - 26, bw, bh, 8);
        ctx.fill();

        ctx.fillStyle = accentColor === '#D4AF37' ? '#09090B' : '#FFFFFF';
        ctx.textBaseline = 'middle';
        ctx.fillText(bText, padX + 22, startY - bh / 2 - 26);
      }

      // Main Headline
      const headlineSize = format === 'shorts' ? 114 : 96;
      ctx.font = `800 ${headlineSize}px "Outfit", "Noto Sans Devanagari", sans-serif`;
      ctx.textBaseline = 'top';
      const lines = wrapTextLines(ctx, primaryText || 'SUPER YOUTUBE STUDIO', contentWidth);

      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;

      let cursorY = startY;
      lines.forEach((line, index) => {
        ctx.fillStyle = index === lines.length - 1 && lines.length > 1 ? '#F3D88B' : headlineColor;
        ctx.fillText(line, padX, cursorY);
        cursorY += headlineSize * 1.15;
      });

      // Secondary Subtitle
      if (secondaryText.trim()) {
        ctx.shadowBlur = 12;
        ctx.font = `600 ${format === 'shorts' ? 48 : 38}px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif`;
        ctx.fillStyle = '#E4E4E7';
        const subLines = wrapTextLines(ctx, secondaryText, contentWidth).slice(0, 2);
        cursorY += 18;
        subLines.forEach((line) => {
          ctx.fillText(line, padX, cursorY);
          cursorY += (format === 'shorts' ? 48 : 38) * 1.3;
        });
      }

      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Bottom subtle studio rule
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.font = `600 ${format === 'shorts' ? 30 : 22}px "JetBrains Mono", monospace`;
      ctx.fillText(
        format === 'shorts' ? '9:16 SHORTS HD' : '16:9 YOUTUBE HD',
        padX,
        height - 72
      );
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      // Cover-fit draw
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
      ctx.fillStyle = '#09090B';
      ctx.fillRect(0, 0, width, height);
      drawOverlay();
    };
    img.src = imgSrc;
  }, [
    backdropId,
    customImageUrl,
    primaryText,
    secondaryText,
    badgeText,
    accentColor,
    headlineColor,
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
    link.download = `super-yt-thumbnail-${format}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-[#111111]">
            {uiLang === 'hi'
              ? 'HD थंबनेल इमेज जनरेटर (100% फ्री)'
              : 'HD Thumbnail Image Generator (100% Free)'}
          </h3>
          <p className="text-xs text-[#666666] font-mono-num">
            {format === 'shorts' ? '1080 × 1920 PNG (Shorts)' : '1280 × 720 PNG (YouTube HD)'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadPng}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D62828] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B91C1C] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>
            {uiLang === 'hi' ? 'HD PNG डाउनलोड करें' : 'Download HD PNG'}
          </span>
        </button>
      </div>

      {/* Live Canvas Preview */}
      <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-black p-2">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className={`mx-auto block rounded-lg ${
            format === 'shorts'
              ? 'max-h-[420px] w-auto aspect-[9/16]'
              : 'w-full h-auto aspect-video'
          }`}
        />
      </div>

      {/* Quick Click to Apply AI Thumbnail Text Suggestions */}
      {suggestedTexts.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium text-[#16834A]">
            {uiLang === 'hi'
              ? 'AI सुझाए गए टेक्स्ट (थंबनेल पर लगाने के लिए क्लिक करें):'
              : 'AI Text Suggestions (click any to apply to canvas):'}
          </p>
          <div className="flex flex-wrap gap-2">
            {suggestedTexts.map((txt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPrimaryText(txt)}
                className="min-h-[38px] rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3 py-1.5 text-xs font-medium text-[#111111] transition-colors hover:border-[#16834A]/35 hover:text-[#16834A] cursor-pointer"
              >
                {txt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Controls Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#666666]">
            {uiLang === 'hi' ? 'मुख्य हेडलाइन टेक्स्ट' : 'Main Headline Text'}
          </label>
          <input
            type="text"
            value={primaryText}
            onChange={(e) => setPrimaryText(e.target.value)}
            maxLength={60}
            className="w-full min-h-[42px] rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3.5 text-sm text-[#111111] focus:border-[#D62828] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#666666]">
            {uiLang === 'hi' ? 'सबटाइटल / सेकेंडरी टेक्स्ट' : 'Subtitle / Supporting Text'}
          </label>
          <input
            type="text"
            value={secondaryText}
            onChange={(e) => setSecondaryText(e.target.value)}
            maxLength={90}
            className="w-full min-h-[42px] rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3.5 text-sm text-[#111111] focus:border-[#D62828] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#666666]">
            {uiLang === 'hi' ? 'टॉप लेबल (वैकल्पिक)' : 'Top Callout Label (Optional)'}
          </label>
          <input
            type="text"
            value={badgeText}
            onChange={(e) => setBadgeText(e.target.value)}
            maxLength={24}
            className="w-full min-h-[42px] rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3.5 text-sm text-[#111111] focus:border-[#D62828] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#666666]">
            {uiLang === 'hi' ? 'एक्सेंट रंग' : 'Accent Color'}
          </label>
          <div className="flex items-center gap-2">
            {[
              { color: '#E11D48', name: 'Red' },
              { color: '#D4AF37', name: 'Gold' },
              { color: '#FAFAFA', name: 'White' },
            ].map((swatch) => (
              <button
                key={swatch.color}
                type="button"
                onClick={() => setAccentColor(swatch.color)}
                className={`min-h-[42px] flex-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  accentColor === swatch.color
                    ? 'border-white bg-[#E5E7EB] text-[#111111]'
                    : 'border-[#E5E7EB] bg-[#F5F5F5] text-[#666666]'
                }`}
              >
                {swatch.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Studio Backdrop Picker + Custom Photo Upload */}
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#666666]">
            {uiLang === 'hi' ? 'स्टूडियो बैकग्राउंड चुनें या अपनी फ़ोटो अपलोड करें' : 'Studio Backdrops or Upload Your Photo'}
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
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] px-3 py-1.5 text-xs font-medium text-[#111111] hover:border-[#16834A]/35 cursor-pointer"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span>{uiLang === 'hi' ? 'फ़ोटो अपलोड' : 'Upload Photo'}</span>
            </button>
            {customImageUrl && (
              <button
                type="button"
                onClick={() => setCustomImageUrl(null)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 text-xs text-[#666666] hover:text-[#111111] cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {THUMBNAIL_BACKDROPS.map((bg) => (
            <button
              key={bg.id}
              type="button"
              onClick={() => {
                setCustomImageUrl(null);
                setBackdropId(bg.id);
              }}
              className={`group overflow-hidden rounded-lg border text-start transition-colors cursor-pointer ${
                !customImageUrl && backdropId === bg.id
                  ? 'border-[#D62828] ring-1 ring-[#D62828]'
                  : 'border-[#E5E7EB] hover:border-[#E5E7EB]'
              }`}
            >
              <img
                src={bg.src}
                alt={bg.label[uiLang]}
                referrerPolicy="no-referrer"
                className="aspect-video w-full object-cover"
              />
              <div className="truncate bg-[#F5F5F5] px-2 py-1.5 text-[11px] text-[#333333]">
                {bg.label[uiLang]}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
