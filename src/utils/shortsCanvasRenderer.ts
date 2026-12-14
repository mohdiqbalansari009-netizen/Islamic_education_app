import { ANIMATED_VISUAL_CATALOG } from '../data/animatedShortsCatalog';
import {
  AnimatedAmbientEffect,
  AnimatedShortScene,
  AnimatedShortStory,
  AnimatedVisualKey,
} from '../types';

export const DEFAULT_STORY_SCENE_DURATION_SEC = 5;
export const DEFAULT_QUOTE_SCENE_DURATION_SEC = 6;
const TRANSITION_DURATION_SEC = 0.72;

export function getSceneDurationSec(story: AnimatedShortStory | null | undefined): number {
  if (!story) return DEFAULT_STORY_SCENE_DURATION_SEC;
  if (typeof story.sceneDurationSec === 'number' && story.sceneDurationSec >= 3) {
    return story.sceneDurationSec;
  }
  return story.contentMode === 'quotes'
    ? DEFAULT_QUOTE_SCENE_DURATION_SEC
    : DEFAULT_STORY_SCENE_DURATION_SEC;
}

export function getStoryDurationSec(story: AnimatedShortStory | null | undefined): number {
  if (!story || !Array.isArray(story.scenes) || story.scenes.length === 0) {
    return 20;
  }
  return story.scenes.length * getSceneDurationSec(story);
}

export type LoadedVisualMap = Partial<Record<AnimatedVisualKey, HTMLImageElement>>;

function loadSingleImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function preloadStoryVisuals(
  visualKeys: AnimatedVisualKey[]
): Promise<LoadedVisualMap> {
  const uniqueKeys = Array.from(new Set(visualKeys));
  const entries = await Promise.all(
    uniqueKeys.map(async (key) => {
      const asset = ANIMATED_VISUAL_CATALOG[key] || ANIMATED_VISUAL_CATALOG.mountain_dawn;
      const img = await loadSingleImage(asset.src);
      return [key, img] as const;
    })
  );
  const map: LoadedVisualMap = {};
  for (const [key, img] of entries) {
    if (img) map[key] = img;
  }
  return map;
}

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function easeInOutSine(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return -(Math.cos(Math.PI * clamped) - 1) / 2;
}

function drawEightPointIslamicStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
) {
  ctx.beginPath();
  const points = 16;
  for (let i = 0; i < points; i++) {
    const angle = (i * Math.PI) / 8 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawSceneVisualLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: AnimatedShortScene,
  imageMap: LoadedVisualMap,
  progress: number,
  isQuotesMode: boolean,
  extraZoom = 0
) {
  const asset =
    ANIMATED_VISUAL_CATALOG[scene.visualKey] || ANIMATED_VISUAL_CATALOG.mountain_dawn;
  const img = imageMap[scene.visualKey];
  const eased = easeInOutSine(progress);

  if (!img || img.naturalWidth === 0 || img.naturalHeight === 0) {
    const bg = ctx.createLinearGradient(0, 0, width * 0.4, height);
    bg.addColorStop(0, '#041812');
    bg.addColorStop(0.5, '#0A2E22');
    bg.addColorStop(1, '#030E0A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  // Smooth Ken Burns slow zoom & pan camera movement
  const baseScale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
  let zoom = 1.12;
  let panXRatio = 0;
  let panYRatio = 0;

  switch (scene.cameraMotion) {
    case 'zoom_in':
      zoom = 1.05 + eased * 0.15 + extraZoom;
      panXRatio = (eased - 0.5) * 0.028;
      panYRatio = -0.015 + eased * 0.03;
      break;
    case 'pan_right':
      zoom = 1.18 + extraZoom;
      panXRatio = -0.065 + eased * 0.13;
      panYRatio = Math.sin(progress * Math.PI) * 0.014;
      break;
    case 'pan_left':
      zoom = 1.18 + extraZoom;
      panXRatio = 0.065 - eased * 0.13;
      panYRatio = -Math.sin(progress * Math.PI) * 0.014;
      break;
    case 'zoom_out_parallax':
    default:
      zoom = 1.22 - eased * 0.14 + extraZoom;
      panXRatio = (0.5 - eased) * 0.032;
      panYRatio = 0.02 - eased * 0.032;
      break;
  }

  const drawW = img.naturalWidth * baseScale * zoom;
  const drawH = img.naturalHeight * baseScale * zoom;
  const maxOffsetX = Math.max(0, (drawW - width) / 2);
  const maxOffsetY = Math.max(0, (drawH - height) / 2);

  const dx = (width - drawW) / 2 + Math.max(-maxOffsetX, Math.min(maxOffsetX, panXRatio * width));
  const dy = (height - drawH) / 2 + Math.max(-maxOffsetY, Math.min(maxOffsetY, panYRatio * height));

  ctx.drawImage(img, dx, dy, drawW, drawH);

  // Subtle emerald-obsidian atmospheric grading
  ctx.fillStyle = asset.tint;
  ctx.fillRect(0, 0, width, height);

  if (isQuotesMode) {
    // Rich radial vignette so centered golden & white quote typography radiates cleanly
    const radial = ctx.createRadialGradient(
      width / 2,
      height * 0.48,
      Math.min(width, height) * 0.08,
      width / 2,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    radial.addColorStop(0, 'rgba(3, 14, 10, 0.42)');
    radial.addColorStop(0.55, 'rgba(3, 13, 9, 0.62)');
    radial.addColorStop(1, 'rgba(2, 9, 7, 0.88)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, width, height);
  } else {
    const isLandscape = width > height;
    const topH = height * (isLandscape ? 0.28 : 0.34);
    const topShade = ctx.createLinearGradient(0, 0, 0, topH);
    topShade.addColorStop(0, 'rgba(3, 13, 10, 0.80)');
    topShade.addColorStop(0.55, 'rgba(3, 13, 10, 0.28)');
    topShade.addColorStop(1, 'rgba(3, 13, 10, 0)');
    ctx.fillStyle = topShade;
    ctx.fillRect(0, 0, width, topH);

    const bottomStart = height * (isLandscape ? 0.55 : 0.48);
    const bottomShade = ctx.createLinearGradient(0, bottomStart, 0, height);
    bottomShade.addColorStop(0, 'rgba(3, 12, 9, 0)');
    bottomShade.addColorStop(0.45, 'rgba(3, 12, 9, 0.64)');
    bottomShade.addColorStop(1, 'rgba(3, 12, 9, 0.94)');
    ctx.fillStyle = bottomShade;
    ctx.fillRect(0, bottomStart, width, height - bottomStart);
  }
}

function drawAtmosphericMotion(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  effect: AnimatedAmbientEffect,
  timeSec: number,
  sceneSeed: number
) {
  const s = Math.min(width, height) / 1080;
  ctx.save();

  // Subtle slow-drifting Islamic geometric watermark behind particles
  ctx.save();
  ctx.translate(width / 2, height * 0.48);
  ctx.rotate(timeSec * 0.025 + sceneSeed * 0.4);
  ctx.strokeStyle = 'rgba(243, 216, 139, 0.055)';
  ctx.lineWidth = Math.max(1, 2 * s);
  const motifR = Math.min(width, height) * 0.36;
  drawEightPointIslamicStar(ctx, 0, 0, motifR, motifR * 0.68);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, motifR * 0.54, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Warm volumetric light orb
  const beamX = width * (0.2 + 0.6 * ((Math.sin(timeSec * 0.32 + sceneSeed) + 1) / 2));
  const beamGrad = ctx.createRadialGradient(
    beamX,
    height * 0.16,
    Math.min(width, height) * 0.02,
    beamX,
    height * 0.26,
    Math.max(width, height) * 0.62
  );
  if (effect === 'warm_embers') {
    beamGrad.addColorStop(0, 'rgba(245, 185, 76, 0.24)');
    beamGrad.addColorStop(0.52, 'rgba(212, 175, 55, 0.09)');
    beamGrad.addColorStop(1, 'rgba(212, 175, 55, 0)');
  } else if (effect === 'crescent_stars') {
    beamGrad.addColorStop(0, 'rgba(120, 224, 188, 0.18)');
    beamGrad.addColorStop(0.5, 'rgba(212, 175, 55, 0.08)');
    beamGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
  } else {
    beamGrad.addColorStop(0, 'rgba(243, 216, 139, 0.24)');
    beamGrad.addColorStop(0.52, 'rgba(16, 185, 129, 0.08)');
    beamGrad.addColorStop(1, 'rgba(243, 216, 139, 0)');
  }
  ctx.fillStyle = beamGrad;
  ctx.fillRect(0, 0, width, height);

  // Diagonal light shafts
  if (effect === 'light_rays' || effect === 'golden_dust') {
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 3; i++) {
      const offset = ((timeSec * 0.048 + i * 0.34 + sceneSeed * 0.17) % 1.4) - 0.2;
      const rx = offset * width;
      const rayGrad = ctx.createLinearGradient(rx, 0, rx + width * 0.22, height * 0.78);
      rayGrad.addColorStop(0, 'rgba(243, 216, 139, 0.12)');
      rayGrad.addColorStop(0.6, 'rgba(243, 216, 139, 0.035)');
      rayGrad.addColorStop(1, 'rgba(243, 216, 139, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + width * 0.15, 0);
      ctx.lineTo(rx + width * 0.36, height * 0.82);
      ctx.lineTo(rx + width * 0.12, height * 0.82);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // Deterministic 42-particle shimmering golden light field
  const particleCount = 42;
  for (let i = 0; i < particleCount; i++) {
    const seedA = Math.sin(i * 12.9898 + sceneSeed * 78.233) * 43758.5453;
    const rand1 = seedA - Math.floor(seedA);
    const seedB = Math.sin(i * 93.989 + sceneSeed * 19.19) * 24634.6345;
    const rand2 = seedB - Math.floor(seedB);
    const depth = 0.4 + (i % 5) * 0.22;

    let px: number;
    let py: number;
    let radius: number;
    let alpha: number;

    if (effect === 'crescent_stars') {
      px = ((rand1 + timeSec * 0.007 * depth) % 1) * width;
      py = rand2 * height * 0.56;
      radius = (1.6 + (i % 3) * 1.15) * s;
      alpha = 0.28 + 0.65 * Math.abs(Math.sin(timeSec * (1.2 + rand1 * 1.8) + i));
      ctx.fillStyle = `rgba(250, 244, 220, ${alpha.toFixed(3)})`;
    } else if (effect === 'warm_embers') {
      px =
        ((rand1 + Math.sin(timeSec * 0.85 + i) * 0.035 + timeSec * 0.014 * depth) % 1 + 1) %
        1 *
        width;
      py = (((rand2 - timeSec * 0.068 * depth) % 1) + 1) % 1 * height;
      radius = (2.1 + (i % 4) * 1.15) * s;
      alpha = 0.30 + 0.48 * Math.sin(timeSec * 2.2 + i) * 0.5 + 0.2;
      ctx.fillStyle = `rgba(251, 191, 36, ${Math.min(0.88, alpha).toFixed(3)})`;
    } else {
      px =
        ((rand1 + timeSec * 0.02 * depth + Math.sin(timeSec * 0.55 + i) * 0.02) % 1 + 1) %
        1 *
        width;
      py = (((rand2 - timeSec * 0.03 * depth) % 1) + 1) % 1 * height;
      radius = (1.9 + (i % 4) * 1.05) * s;
      alpha = 0.24 + 0.48 * Math.abs(Math.sin(timeSec * 1.35 + i * 0.7));
      ctx.fillStyle = `rgba(243, 216, 139, ${alpha.toFixed(3)})`;
    }

    ctx.beginPath();
    ctx.arc(px, py, Math.max(0.85, radius), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawIslamicFrameAndHud(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  story: AnimatedShortStory,
  sceneIndex: number,
  sceneProgress: number
) {
  const isLandscape = width > height;
  const isQuotes = story.contentMode === 'quotes';
  const s = Math.min(width, height) / 1080;
  const totalScenes = story.scenes.length;
  ctx.save();

  // Double antique-gold architectural border inset
  const inset = (isLandscape ? 24 : 28) * s;
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.36)';
  ctx.lineWidth = Math.max(1, 2.2 * s);
  ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);

  const innerInset = inset + 9 * s;
  ctx.strokeStyle = 'rgba(243, 216, 139, 0.16)';
  ctx.lineWidth = Math.max(0.8, 1.2 * s);
  ctx.strokeRect(innerInset, innerInset, width - innerInset * 2, height - innerInset * 2);

  // Corner filigree & miniature 8-point Islamic star medallions
  const cornerLen = 44 * s;
  ctx.strokeStyle = 'rgba(243, 216, 139, 0.88)';
  ctx.lineWidth = Math.max(1.5, 3.2 * s);
  const corners = [
    [inset, inset, 1, 1],
    [width - inset, inset, -1, 1],
    [inset, height - inset, 1, -1],
    [width - inset, height - inset, -1, -1],
  ] as const;

  for (const [cx, cy, dirX, dirY] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dirX * cornerLen, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dirY * cornerLen);
    ctx.stroke();

    // Small 8-point gold geometric star nested near each corner
    ctx.fillStyle = 'rgba(243, 216, 139, 0.55)';
    drawEightPointIslamicStar(
      ctx,
      cx + dirX * 19 * s,
      cy + dirY * 19 * s,
      8.5 * s,
      4.5 * s
    );
    ctx.fill();
  }

  // Top timeline progress bar
  const barY = (isLandscape ? 46 : 62) * s;
  const startX = inset + 36 * s;
  const totalBarW = width - inset * 2 - 72 * s;
  const barH = 7 * s;

  if (totalScenes <= 12) {
    const barGap = (totalScenes <= 6 ? 12 : 7) * s;
    const segW = (totalBarW - barGap * (totalScenes - 1)) / totalScenes;
    for (let i = 0; i < totalScenes; i++) {
      const bx = startX + i * (segW + barGap);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.20)';
      roundRectPath(ctx, bx, barY, segW, barH, barH / 2);
      ctx.fill();

      let fillRatio = 0;
      if (i < sceneIndex) fillRatio = 1;
      else if (i === sceneIndex) fillRatio = Math.max(0, Math.min(1, sceneProgress));

      if (fillRatio > 0) {
        const grad = ctx.createLinearGradient(bx, barY, bx + segW, barY);
        grad.addColorStop(0, '#10B981');
        grad.addColorStop(0.55, '#F3D88B');
        grad.addColorStop(1, '#D4AF37');
        ctx.fillStyle = grad;
        roundRectPath(ctx, bx, barY, segW * fillRatio, barH, barH / 2);
        ctx.fill();
      }
    }
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    roundRectPath(ctx, startX, barY, totalBarW, barH, barH / 2);
    ctx.fill();

    const overallProgress = Math.max(
      0,
      Math.min(1, (sceneIndex + sceneProgress) / totalScenes)
    );
    const fillGrad = ctx.createLinearGradient(startX, barY, startX + totalBarW, barY);
    fillGrad.addColorStop(0, '#10B981');
    fillGrad.addColorStop(0.65, '#F3D88B');
    fillGrad.addColorStop(1, '#D4AF37');
    ctx.fillStyle = fillGrad;
    roundRectPath(ctx, startX, barY, totalBarW * overallProgress, barH, barH / 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(4, 20, 14, 0.65)';
    for (let i = 1; i < totalScenes; i++) {
      const tx = startX + (totalBarW * i) / totalScenes;
      ctx.fillRect(tx - 1 * s, barY, 2 * s, barH);
    }
  }

  // Top Header Strip (Clean viewer-facing title only)
  const scene = story.scenes[sceneIndex];
  const isRtl = story.language === 'ur';
  const badgeY = (isLandscape ? 70 : 96) * s;

  ctx.fillStyle = 'rgba(4, 22, 16, 0.78)';
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.58)';
  ctx.lineWidth = Math.max(1, 2 * s);
  const pillW = Math.min(width - 150 * s, (isLandscape ? 620 : 560) * s);
  const pillH = (isLandscape ? 46 : 52) * s;
  const pillX = (width - pillW) / 2;
  roundRectPath(ctx, pillX, badgeY, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F3D88B';
  ctx.font = `700 ${Math.round((isLandscape ? 22 : 24) * s)}px "Plus Jakarta Sans", "Noto Sans Devanagari", "Noto Nastaliq Urdu", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  const counterPrefix = isQuotes
    ? `${sceneIndex + 1} / ${totalScenes}`
    : `Scene ${sceneIndex + 1} / ${totalScenes}`;
  const headerLabel = `${counterPrefix}  ·  ${scene.title}`.slice(0, 50);
  ctx.fillText(headerLabel, width / 2, badgeY + pillH / 2, pillW - 36 * s);

  if (!isQuotes) {
    ctx.fillStyle = 'rgba(209, 250, 229, 0.92)';
    ctx.font = `600 ${Math.round((isLandscape ? 24 : 27) * s)}px "Plus Jakarta Sans", "Noto Sans Devanagari", "Noto Nastaliq Urdu", system-ui, sans-serif`;
    ctx.fillText(
      story.title.slice(0, isLandscape ? 74 : 54),
      width / 2,
      badgeY + pillH + (isLandscape ? 30 : 38) * s,
      width - 150 * s
    );
  }

  ctx.restore();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

/**
 * Dedicated Illuminated Golden & White Quote Card for Islamic Quotes & Naseehat Mode
 */
function drawAnimatedQuoteCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  story: AnimatedShortStory,
  scene: AnimatedShortScene,
  sceneProgress: number
) {
  const isLandscape = width > height;
  const s = Math.min(width, height) / 1080;
  const isRtl = story.language === 'ur';
  ctx.save();

  const enterT = easeOutCubic(Math.min(1, sceneProgress / 0.16));
  const exitT = sceneProgress > 0.90 ? 1 - (sceneProgress - 0.90) / 0.10 : 1;
  const opacity = Math.max(0, Math.min(1, enterT * exitT));
  const liftY = (1 - enterT) * 34 * s;

  ctx.globalAlpha = opacity;

  const cardW = isLandscape ? Math.min(width * 0.78, 1380 * s) : width - 132 * s;
  const cardX = (width - cardW) / 2;

  const fontFamily = isRtl
    ? '"Noto Nastaliq Urdu", "Noto Sans Arabic", serif'
    : '"Plus Jakarta Sans", "Noto Sans Devanagari", system-ui, sans-serif';

  const quoteFontSize = isLandscape
    ? Math.round((isRtl ? 46 : 48) * s)
    : Math.round((isRtl ? 50 : 52) * s);
  const quoteLineHeight = isLandscape
    ? Math.round((isRtl ? 78 : 66) * s)
    : Math.round((isRtl ? 86 : 72) * s);

  ctx.font = `700 ${quoteFontSize}px ${fontFamily}`;
  ctx.direction = isRtl ? 'rtl' : 'ltr';

  const quoteText = scene.captionText.trim() || scene.captionLines.join(' ');
  const wrappedLines = wrapLines(ctx, quoteText, cardW - 110 * s, isLandscape ? 4 : 6);

  const hasAttribution = Boolean(scene.attribution && scene.attribution.trim());
  const topOrnamentH = 92 * s;
  const bottomAreaH = (hasAttribution ? 112 : 66) * s;
  const bodyH = wrappedLines.length * quoteLineHeight;
  const cardH = Math.max(320 * s, topOrnamentH + bodyH + bottomAreaH);
  const cardY = height * (isLandscape ? 0.52 : 0.50) - cardH / 2 + liftY;

  // Frosted emerald-obsidian illuminated quote panel
  const panelGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  panelGrad.addColorStop(0, 'rgba(5, 24, 17, 0.84)');
  panelGrad.addColorStop(0.5, 'rgba(3, 16, 12, 0.88)');
  panelGrad.addColorStop(1, 'rgba(5, 22, 16, 0.86)');
  ctx.fillStyle = panelGrad;
  roundRectPath(ctx, cardX, cardY, cardW, cardH, 32 * s);
  ctx.fill();

  // Outer & inner golden borders
  ctx.strokeStyle = 'rgba(243, 216, 139, 0.68)';
  ctx.lineWidth = Math.max(1.5, 2.8 * s);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.26)';
  ctx.lineWidth = Math.max(1, 1.4 * s);
  roundRectPath(ctx, cardX + 12 * s, cardY + 12 * s, cardW - 24 * s, cardH - 24 * s, 24 * s);
  ctx.stroke();

  // Top ornamental Islamic geometric star & golden divider rule
  const ornamentY = cardY + 48 * s;
  const ruleW = Math.min(cardW * 0.32, 210 * s);
  const leftRuleGrad = ctx.createLinearGradient(width / 2 - ruleW - 26 * s, ornamentY, width / 2 - 26 * s, ornamentY);
  leftRuleGrad.addColorStop(0, 'rgba(243, 216, 139, 0)');
  leftRuleGrad.addColorStop(1, 'rgba(243, 216, 139, 0.85)');
  ctx.strokeStyle = leftRuleGrad;
  ctx.lineWidth = Math.max(1, 2 * s);
  ctx.beginPath();
  ctx.moveTo(width / 2 - ruleW - 26 * s, ornamentY);
  ctx.lineTo(width / 2 - 26 * s, ornamentY);
  ctx.stroke();

  const rightRuleGrad = ctx.createLinearGradient(width / 2 + 26 * s, ornamentY, width / 2 + ruleW + 26 * s, ornamentY);
  rightRuleGrad.addColorStop(0, 'rgba(243, 216, 139, 0.85)');
  rightRuleGrad.addColorStop(1, 'rgba(243, 216, 139, 0)');
  ctx.strokeStyle = rightRuleGrad;
  ctx.beginPath();
  ctx.moveTo(width / 2 + 26 * s, ornamentY);
  ctx.lineTo(width / 2 + ruleW + 26 * s, ornamentY);
  ctx.stroke();

  ctx.fillStyle = '#F3D88B';
  drawEightPointIslamicStar(ctx, width / 2, ornamentY, 15 * s, 7.5 * s);
  ctx.fill();

  // Quote body lines with gentle staggered luminous reveal (Gold & White typography!)
  ctx.font = `700 ${quoteFontSize}px ${fontFamily}`;
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const startTextY = cardY + topOrnamentH + quoteLineHeight * 0.5;
  wrappedLines.forEach((line, idx) => {
    const lineDelay = 0.08 + idx * 0.07;
    const lineReveal = easeOutCubic(Math.min(1, Math.max(0, (sceneProgress - lineDelay) / 0.22)));
    const lineY = startTextY + idx * quoteLineHeight + (1 - lineReveal) * 14 * s;

    ctx.save();
    ctx.globalAlpha = opacity * (0.28 + 0.72 * lineReveal);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 14 * s;
    // Highlight opening line in luminous warm gold and flowing lines in pure crisp white
    ctx.fillStyle = idx === 0 ? '#F9E4A6' : '#FFFFFF';
    ctx.fillText(line, width / 2, lineY, cardW - 92 * s);
    ctx.restore();
  });

  // Bottom golden attribution line & animated progress shimmer
  if (hasAttribution && scene.attribution) {
    const attrY = cardY + cardH - 56 * s;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
    ctx.shadowBlur = 8 * s;
    ctx.fillStyle = '#F3D88B';
    ctx.font = `600 ${Math.round((isLandscape ? 23 : 26) * s)}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.fillText(`—  ${scene.attribution.trim()}  —`, width / 2, attrY, cardW - 96 * s);
    ctx.restore();
  }

  // Subtle animated golden shimmer rule along bottom edge of card
  const barW = (cardW - 96 * s) * Math.max(0.06, Math.min(1, sceneProgress));
  const barGrad = ctx.createLinearGradient(cardX + 48 * s, 0, cardX + cardW - 48 * s, 0);
  barGrad.addColorStop(0, '#10B981');
  barGrad.addColorStop(0.5, '#F3D88B');
  barGrad.addColorStop(1, '#D4AF37');
  ctx.fillStyle = barGrad;
  roundRectPath(ctx, cardX + 48 * s, cardY + cardH - 22 * s, barW, 4.5 * s, 2.25 * s);
  ctx.fill();

  // Elegant glowing golden brand signature
  const brandY = height - (isLandscape ? 48 : 92) * s;
  const brandSize = Math.round((isLandscape ? 24 : 27) * s);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'ltr';
  ctx.font = `700 ${brandSize}px "Cinzel", "Outfit", Georgia, serif`;
  ctx.shadowColor = 'rgba(212, 175, 55, 0.72)';
  ctx.shadowBlur = 16 * s;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  const goldGrad = ctx.createLinearGradient(0, brandY - brandSize * 0.6, 0, brandY + brandSize * 0.6);
  goldGrad.addColorStop(0, '#FFF6CC');
  goldGrad.addColorStop(0.5, '#F0CE73');
  goldGrad.addColorStop(1, '#C99828');
  ctx.fillStyle = goldGrad;
  ctx.fillText('Deen with Iqbal', width / 2, brandY);
  ctx.restore();

  ctx.restore();
}

/**
 * Crisp Cinematic Lower-Third / Safe-Zone Captions for Islamic History Stories Mode
 */
function drawAnimatedStoryCaptions(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  story: AnimatedShortStory,
  scene: AnimatedShortScene,
  sceneProgress: number
) {
  const isLandscape = width > height;
  const s = Math.min(width, height) / 1080;
  const isRtl = story.language === 'ur';
  ctx.save();

  const enterT = easeOutCubic(Math.min(1, sceneProgress / 0.14));
  const exitT = sceneProgress > 0.91 ? 1 - (sceneProgress - 0.91) / 0.09 : 1;
  const opacity = Math.max(0, Math.min(1, enterT * exitT));
  const slideOffsetY = (1 - enterT) * 26 * s;

  ctx.globalAlpha = opacity;

  const boxW = isLandscape ? Math.min(width * 0.78, 1480 * s) : width - 160 * s;
  const boxX = (width - boxW) / 2;
  const fontSize = isLandscape
    ? Math.round((isRtl ? 40 : 42) * s)
    : Math.round((isRtl ? 44 : 46) * s);
  const lineHeight = isLandscape
    ? Math.round((isRtl ? 68 : 58) * s)
    : Math.round((isRtl ? 76 : 64) * s);
  const fontFamily = isRtl
    ? '"Noto Nastaliq Urdu", "Noto Sans Arabic", serif'
    : '"Plus Jakarta Sans", "Noto Sans Devanagari", system-ui, sans-serif';

  ctx.font = `800 ${fontSize}px ${fontFamily}`;
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const captionSource = scene.captionText.trim() || scene.captionLines.join(' ');
  const wrappedLines = wrapLines(ctx, captionSource, boxW - 80 * s, isLandscape ? 2 : 3);
  const boxPadY = (isLandscape ? 28 : 34) * s;
  const boxH = wrappedLines.length * lineHeight + boxPadY * 2;
  const boxY = height * (isLandscape ? 0.78 : 0.67) - boxH / 2 + slideOffsetY;

  // Frosted emerald-obsidian cinema caption card
  ctx.fillStyle = 'rgba(4, 18, 13, 0.85)';
  roundRectPath(ctx, boxX, boxY, boxW, boxH, 24 * s);
  ctx.fill();

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.62)';
  ctx.lineWidth = Math.max(1.5, 2.4 * s);
  ctx.stroke();

  // Animated golden progress rule inside caption card
  const accentW = (boxW - 72 * s) * Math.max(0.08, Math.min(1, sceneProgress));
  const accentGrad = ctx.createLinearGradient(boxX + 36 * s, boxY, boxX + boxW - 36 * s, boxY);
  accentGrad.addColorStop(0, '#10B981');
  accentGrad.addColorStop(0.5, '#F3D88B');
  accentGrad.addColorStop(1, '#D4AF37');
  ctx.fillStyle = accentGrad;
  roundRectPath(ctx, boxX + 36 * s, boxY + 11 * s, accentW, 5 * s, 2.5 * s);
  ctx.fill();

  // Clean staggered line reveal in Gold & White (pure visual typography, zero voice karaoke)
  wrappedLines.forEach((line, idx) => {
    const lineY = boxY + boxPadY + lineHeight * (idx + 0.5) + 3 * s;
    const lineReveal = easeOutCubic(
      Math.min(1, Math.max(0, (sceneProgress - idx * 0.09) / 0.22))
    );
    ctx.save();
    ctx.globalAlpha = opacity * (0.35 + 0.65 * lineReveal);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.88)';
    ctx.shadowBlur = 12 * s;
    ctx.fillStyle = idx === 0 ? '#F9E4A6' : '#FFFFFF';
    ctx.fillText(line, width / 2, lineY, boxW - 64 * s);
    ctx.restore();
  });

  // Elegant glowing golden brand signature
  const brandY = height - (isLandscape ? 48 : 92) * s;
  const brandSize = Math.round((isLandscape ? 24 : 27) * s);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'ltr';
  ctx.font = `700 ${brandSize}px "Cinzel", "Outfit", Georgia, serif`;
  ctx.shadowColor = 'rgba(212, 175, 55, 0.72)';
  ctx.shadowBlur = 16 * s;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  const goldGrad = ctx.createLinearGradient(0, brandY - brandSize * 0.6, 0, brandY + brandSize * 0.6);
  goldGrad.addColorStop(0, '#FFF6CC');
  goldGrad.addColorStop(0.5, '#F0CE73');
  goldGrad.addColorStop(1, '#C99828');
  ctx.fillStyle = goldGrad;
  ctx.fillText('Deen with Iqbal', width / 2, brandY);
  ctx.restore();

  ctx.restore();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Deterministic frame renderer shared by BOTH the live 60fps Video Player (9:16 & 16:9)
 * and the offline 1080×1920 / 1920×1080 30fps MP4 Exporter for Stories (5s/scene) & Quotes (6s/quote).
 */
export function renderAnimatedShortFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  story: AnimatedShortStory,
  imageMap: LoadedVisualMap,
  timeSec: number
) {
  const totalScenes = story.scenes.length;
  if (totalScenes === 0) return;

  const sceneDur = getSceneDurationSec(story);
  const totalDuration = totalScenes * sceneDur;
  const clampedTime = Math.max(0, Math.min(totalDuration - 0.001, timeSec));
  const sceneIndex = Math.min(totalScenes - 1, Math.floor(clampedTime / sceneDur));
  const sceneLocalTime = clampedTime - sceneIndex * sceneDur;
  const sceneProgress = Math.max(0, Math.min(1, sceneLocalTime / sceneDur));
  const currentScene = story.scenes[sceneIndex];
  const isQuotes = story.contentMode === 'quotes';

  if (!currentScene) return;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  const inTransition = sceneIndex > 0 && sceneLocalTime < TRANSITION_DURATION_SEC;

  if (inTransition) {
    const prevScene = story.scenes[sceneIndex - 1];
    const transT = easeInOutSine(sceneLocalTime / TRANSITION_DURATION_SEC);

    drawSceneVisualLayer(ctx, width, height, prevScene, imageMap, 1.0, isQuotes);

    ctx.save();
    if (currentScene.transition === 'gold_wipe') {
      const wipeX = width * transT;
      ctx.beginPath();
      ctx.rect(0, 0, wipeX, height);
      ctx.clip();
      drawSceneVisualLayer(ctx, width, height, currentScene, imageMap, sceneProgress, isQuotes);
      ctx.restore();

      const glowW = width * 0.12;
      const glowGrad = ctx.createLinearGradient(wipeX - glowW, 0, wipeX + glowW, 0);
      glowGrad.addColorStop(0, 'rgba(243, 216, 139, 0)');
      glowGrad.addColorStop(0.5, 'rgba(243, 216, 139, 0.72)');
      glowGrad.addColorStop(1, 'rgba(243, 216, 139, 0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(wipeX - glowW, 0, glowW * 2, height);
    } else if (currentScene.transition === 'zoom_dissolve') {
      ctx.globalAlpha = transT;
      const extraZoom = (1 - transT) * 0.16;
      drawSceneVisualLayer(
        ctx,
        width,
        height,
        currentScene,
        imageMap,
        sceneProgress,
        isQuotes,
        extraZoom
      );
      ctx.restore();
    } else if (currentScene.transition === 'lantern_glow') {
      ctx.globalAlpha = transT;
      drawSceneVisualLayer(ctx, width, height, currentScene, imageMap, sceneProgress, isQuotes);
      ctx.restore();

      const flashAlpha = Math.sin(transT * Math.PI) * 0.44;
      const bloom = ctx.createRadialGradient(
        width / 2,
        height * 0.46,
        10,
        width / 2,
        height * 0.46,
        Math.max(width, height) * 0.65
      );
      bloom.addColorStop(0, `rgba(254, 240, 180, ${flashAlpha.toFixed(3)})`);
      bloom.addColorStop(1, 'rgba(212, 175, 55, 0)');
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.globalAlpha = transT;
      drawSceneVisualLayer(ctx, width, height, currentScene, imageMap, sceneProgress, isQuotes);
      ctx.restore();
    }
  } else {
    drawSceneVisualLayer(ctx, width, height, currentScene, imageMap, sceneProgress, isQuotes);
  }

  drawAtmosphericMotion(
    ctx,
    width,
    height,
    currentScene.ambientEffect,
    clampedTime,
    sceneIndex + 1
  );

  drawIslamicFrameAndHud(ctx, width, height, story, sceneIndex, sceneProgress);

  if (isQuotes) {
    drawAnimatedQuoteCard(ctx, width, height, story, currentScene, sceneProgress);
  } else {
    drawAnimatedStoryCaptions(ctx, width, height, story, currentScene, sceneProgress);
  }

  ctx.restore();
}
