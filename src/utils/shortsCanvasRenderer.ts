import { ANIMATED_VISUAL_CATALOG } from '../data/animatedShortsCatalog';
import {
  AnimatedAmbientEffect,
  AnimatedShortScene,
  AnimatedShortStory,
  AnimatedVisualKey,
} from '../types';

export const SCENE_DURATION_SEC = 5;
export const TOTAL_SHORTS_DURATION_SEC = 20;
const TRANSITION_DURATION_SEC = 0.6;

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

function drawSceneVisualLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: AnimatedShortScene,
  imageMap: LoadedVisualMap,
  progress: number,
  extraZoom = 0
) {
  const asset =
    ANIMATED_VISUAL_CATALOG[scene.visualKey] || ANIMATED_VISUAL_CATALOG.mountain_dawn;
  const img = imageMap[scene.visualKey];
  const eased = easeInOutSine(progress);

  if (!img || img.naturalWidth === 0 || img.naturalHeight === 0) {
    // Rich emerald-gold animated architectural gradient fallback if an image is still loading
    const bg = ctx.createLinearGradient(0, 0, width * 0.4, height);
    bg.addColorStop(0, '#041812');
    bg.addColorStop(0.5, '#0A2E22');
    bg.addColorStop(1, '#030E0A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  // Compute cover-fit scale + active camera motion (real zoom, pan, parallax!)
  const baseScale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
  let zoom = 1.12;
  let panXRatio = 0;
  let panYRatio = 0;

  switch (scene.cameraMotion) {
    case 'zoom_in':
      zoom = 1.06 + eased * 0.17 + extraZoom;
      panXRatio = (eased - 0.5) * 0.03;
      panYRatio = -0.02 + eased * 0.035;
      break;
    case 'pan_right':
      zoom = 1.2 + extraZoom;
      panXRatio = -0.075 + eased * 0.15;
      panYRatio = Math.sin(progress * Math.PI) * 0.018;
      break;
    case 'pan_left':
      zoom = 1.2 + extraZoom;
      panXRatio = 0.075 - eased * 0.15;
      panYRatio = -Math.sin(progress * Math.PI) * 0.018;
      break;
    case 'zoom_out_parallax':
    default:
      zoom = 1.24 - eased * 0.16 + extraZoom;
      panXRatio = (0.5 - eased) * 0.04;
      panYRatio = 0.025 - eased * 0.04;
      break;
  }

  const drawW = img.naturalWidth * baseScale * zoom;
  const drawH = img.naturalHeight * baseScale * zoom;
  const maxOffsetX = Math.max(0, (drawW - width) / 2);
  const maxOffsetY = Math.max(0, (drawH - height) / 2);

  const dx = (width - drawW) / 2 + Math.max(-maxOffsetX, Math.min(maxOffsetX, panXRatio * width));
  const dy = (height - drawH) / 2 + Math.max(-maxOffsetY, Math.min(maxOffsetY, panYRatio * height));

  ctx.drawImage(img, dx, dy, drawW, drawH);

  // Subtle emerald-dark documentary color grading + top/bottom readability gradients
  ctx.fillStyle = asset.tint;
  ctx.fillRect(0, 0, width, height);

  const topShade = ctx.createLinearGradient(0, 0, 0, height * 0.34);
  topShade.addColorStop(0, 'rgba(3, 13, 10, 0.82)');
  topShade.addColorStop(0.55, 'rgba(3, 13, 10, 0.35)');
  topShade.addColorStop(1, 'rgba(3, 13, 10, 0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(0, 0, width, height * 0.34);

  const bottomShade = ctx.createLinearGradient(0, height * 0.5, 0, height);
  bottomShade.addColorStop(0, 'rgba(3, 12, 9, 0)');
  bottomShade.addColorStop(0.45, 'rgba(3, 12, 9, 0.65)');
  bottomShade.addColorStop(1, 'rgba(3, 12, 9, 0.94)');
  ctx.fillStyle = bottomShade;
  ctx.fillRect(0, height * 0.5, width, height * 0.5);
}

function drawAtmosphericMotion(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  effect: AnimatedAmbientEffect,
  timeSec: number,
  sceneSeed: number
) {
  ctx.save();

  // Sweeping golden atmospheric volumetric light shaft (always moves smoothly with timeSec!)
  const beamX = width * (0.2 + 0.6 * ((Math.sin(timeSec * 0.35 + sceneSeed) + 1) / 2));
  const beamGrad = ctx.createRadialGradient(
    beamX,
    height * 0.18,
    width * 0.02,
    beamX,
    height * 0.28,
    width * 0.72
  );
  if (effect === 'warm_embers') {
    beamGrad.addColorStop(0, 'rgba(245, 178, 66, 0.22)');
    beamGrad.addColorStop(0.55, 'rgba(212, 175, 55, 0.08)');
    beamGrad.addColorStop(1, 'rgba(212, 175, 55, 0)');
  } else if (effect === 'crescent_stars') {
    beamGrad.addColorStop(0, 'rgba(120, 224, 188, 0.17)');
    beamGrad.addColorStop(0.5, 'rgba(212, 175, 55, 0.07)');
    beamGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
  } else {
    beamGrad.addColorStop(0, 'rgba(243, 216, 139, 0.22)');
    beamGrad.addColorStop(0.5, 'rgba(16, 185, 129, 0.07)');
    beamGrad.addColorStop(1, 'rgba(243, 216, 139, 0)');
  }
  ctx.fillStyle = beamGrad;
  ctx.fillRect(0, 0, width, height);

  // Diagonal drifting volumetric light rays for 'light_rays' & 'golden_dust'
  if (effect === 'light_rays' || effect === 'golden_dust') {
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 3; i++) {
      const offset = ((timeSec * 0.055 + i * 0.33 + sceneSeed * 0.17) % 1.4) - 0.2;
      const rx = offset * width;
      const rayGrad = ctx.createLinearGradient(rx, 0, rx + width * 0.22, height * 0.75);
      rayGrad.addColorStop(0, 'rgba(243, 216, 139, 0.11)');
      rayGrad.addColorStop(0.6, 'rgba(243, 216, 139, 0.03)');
      rayGrad.addColorStop(1, 'rgba(243, 216, 139, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + width * 0.16, 0);
      ctx.lineTo(rx + width * 0.38, height * 0.8);
      ctx.lineTo(rx + width * 0.14, height * 0.8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // Deterministic 36-particle parallax field (dust motes, embers, or twinkling night stars)
  const particleCount = 36;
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
      px = ((rand1 + timeSec * 0.008 * depth) % 1) * width;
      py = rand2 * height * 0.52;
      radius = (1.4 + (i % 3) * 1.1) * (width / 1080);
      alpha = 0.25 + 0.65 * Math.abs(Math.sin(timeSec * (1.2 + rand1 * 1.8) + i));
      ctx.fillStyle = `rgba(248, 244, 224, ${alpha.toFixed(3)})`;
    } else if (effect === 'warm_embers') {
      px =
        ((rand1 + Math.sin(timeSec * 0.9 + i) * 0.04 + timeSec * 0.015 * depth) % 1 + 1) %
        1 *
        width;
      py = (((rand2 - timeSec * 0.075 * depth) % 1) + 1) % 1 * height;
      radius = (2.0 + (i % 4) * 1.1) * (width / 1080);
      alpha = 0.28 + 0.5 * Math.sin(timeSec * 2.4 + i) * 0.5 + 0.2;
      ctx.fillStyle = `rgba(251, 191, 36, ${Math.min(0.85, alpha).toFixed(3)})`;
    } else {
      // golden_dust / light_rays
      px = ((rand1 + timeSec * 0.022 * depth + Math.sin(timeSec * 0.6 + i) * 0.02) % 1 + 1) % 1 * width;
      py = (((rand2 - timeSec * 0.032 * depth) % 1) + 1) % 1 * height;
      radius = (1.8 + (i % 4) * 1.0) * (width / 1080);
      alpha = 0.22 + 0.45 * Math.abs(Math.sin(timeSec * 1.4 + i * 0.7));
      ctx.fillStyle = `rgba(243, 216, 139, ${alpha.toFixed(3)})`;
    }

    ctx.beginPath();
    ctx.arc(px, py, Math.max(0.8, radius), 0, Math.PI * 2);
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
  const s = width / 1080;
  ctx.save();

  // Refined antique-gold architectural border inset
  const inset = 28 * s;
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.32)';
  ctx.lineWidth = Math.max(1, 2 * s);
  ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);

  // Corner filigree accents
  const cornerLen = 42 * s;
  ctx.strokeStyle = 'rgba(243, 216, 139, 0.85)';
  ctx.lineWidth = Math.max(1.5, 3.5 * s);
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
  }

  // Top 4-segment Stories/Shorts progress bar (5s per segment)
  const barY = 58 * s;
  const barGap = 14 * s;
  const totalBarW = width - inset * 2 - 44 * s;
  const segW = (totalBarW - barGap * 3) / 4;
  const startX = inset + 22 * s;
  const barH = 7 * s;

  for (let i = 0; i < 4; i++) {
    const bx = startX + i * (segW + barGap);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    roundRectPath(ctx, bx, barY, segW, barH, barH / 2);
    ctx.fill();

    let fillRatio = 0;
    if (i < sceneIndex) fillRatio = 1;
    else if (i === sceneIndex) fillRatio = Math.max(0, Math.min(1, sceneProgress));

    if (fillRatio > 0) {
      const grad = ctx.createLinearGradient(bx, barY, bx + segW, barY);
      grad.addColorStop(0, '#10B981');
      grad.addColorStop(1, '#F3D88B');
      ctx.fillStyle = grad;
      roundRectPath(ctx, bx, barY, segW * fillRatio, barH, barH / 2);
      ctx.fill();
    }
  }

  // Top Scene Pill + Topic Label (inside upper safe area)
  const scene = story.scenes[sceneIndex];
  const isRtl = story.language === 'ur';
  const badgeY = 92 * s;

  ctx.fillStyle = 'rgba(4, 22, 16, 0.78)';
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
  ctx.lineWidth = Math.max(1, 2 * s);
  const pillW = Math.min(width - 140 * s, 520 * s);
  const pillH = 54 * s;
  const pillX = (width - pillW) / 2;
  roundRectPath(ctx, pillX, badgeY, pillW, pillH, 27 * s);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F3D88B';
  ctx.font = `700 ${Math.round(24 * s)}px "Plus Jakarta Sans", "Noto Sans Devanagari", "Noto Nastaliq Urdu", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  const headerLabel = `SCENE ${sceneIndex + 1}/4  ·  ${scene.title}`.slice(0, 42);
  ctx.fillText(headerLabel, width / 2, badgeY + pillH / 2, pillW - 32 * s);

  // Top Topic Subtitle
  ctx.fillStyle = 'rgba(209, 250, 229, 0.92)';
  ctx.font = `600 ${Math.round(28 * s)}px "Plus Jakarta Sans", "Noto Sans Devanagari", "Noto Nastaliq Urdu", system-ui, sans-serif`;
  ctx.fillText(story.title.slice(0, 56), width / 2, badgeY + pillH + 40 * s, width - 140 * s);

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

function drawAnimatedCaptions(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  story: AnimatedShortStory,
  scene: AnimatedShortScene,
  sceneProgress: number
) {
  const s = width / 1080;
  const isRtl = story.language === 'ur';
  ctx.save();

  // Entrance & exit micro-animation for crisp cinematic caption feel
  const enterT = easeOutCubic(Math.min(1, sceneProgress / 0.14));
  const exitT = sceneProgress > 0.92 ? 1 - (sceneProgress - 0.92) / 0.08 : 1;
  const opacity = Math.max(0, Math.min(1, enterT * exitT));
  const slideOffsetY = (1 - enterT) * 32 * s;

  ctx.globalAlpha = opacity;

  // Safe center-lower mobile YouTube Shorts caption area (avoids right-hand icons & bottom metadata!)
  const boxMarginX = 86 * s;
  const boxW = width - boxMarginX * 2;
  const fontSize = isRtl ? Math.round(44 * s) : Math.round(46 * s);
  const lineHeight = isRtl ? Math.round(74 * s) : Math.round(62 * s);
  const fontFamily = isRtl
    ? '"Noto Nastaliq Urdu", "Noto Sans Arabic", serif'
    : '"Plus Jakarta Sans", "Noto Sans Devanagari", system-ui, sans-serif';

  ctx.font = `800 ${fontSize}px ${fontFamily}`;
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Prefer narration for word-synced karaoke captions, or captionLines if narration is empty
  const captionSource = scene.narration.trim() || scene.captionLines.join(' ');
  const wrappedLines = wrapLines(ctx, captionSource, boxW - 72 * s, 3);
  const boxPadY = 34 * s;
  const boxH = wrappedLines.length * lineHeight + boxPadY * 2;
  const boxY = height * 0.655 - boxH / 2 + slideOffsetY;

  // Frosted emerald-obsidian card backdrop
  ctx.fillStyle = 'rgba(4, 18, 13, 0.84)';
  roundRectPath(ctx, boxMarginX, boxY, boxW, boxH, 28 * s);
  ctx.fill();

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.58)';
  ctx.lineWidth = Math.max(1.5, 2.5 * s);
  ctx.stroke();

  // Animated golden accent progress underline inside the caption box
  const accentW = (boxW - 72 * s) * Math.max(0.08, Math.min(1, sceneProgress));
  const accentGrad = ctx.createLinearGradient(
    boxMarginX + 36 * s,
    boxY,
    boxMarginX + boxW - 36 * s,
    boxY
  );
  accentGrad.addColorStop(0, '#10B981');
  accentGrad.addColorStop(0.5, '#F3D88B');
  accentGrad.addColorStop(1, '#D4AF37');
  ctx.fillStyle = accentGrad;
  roundRectPath(ctx, boxMarginX + 36 * s, boxY + 12 * s, accentW, 6 * s, 3 * s);
  ctx.fill();

  // Word-synced karaoke highlight (LTR & RTL cleanly handled!)
  const allWords = wrappedLines.flatMap((line) => line.split(/\s+/).filter(Boolean));
  const activeWordCount = Math.max(
    1,
    Math.ceil(Math.min(1, sceneProgress * 1.06) * allWords.length)
  );

  if (isRtl) {
    // For Urdu Nastaliq connected script, keep ligatures intact by rendering whole lines with progressive golden reveal
    wrappedLines.forEach((line, idx) => {
      const lineY = boxY + boxPadY + lineHeight * (idx + 0.5) + 4 * s;
      const lineStartProgress = idx / wrappedLines.length;
      const isSpoken = sceneProgress >= lineStartProgress;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 10 * s;
      ctx.fillStyle = isSpoken ? '#FFF7DC' : 'rgba(209, 250, 229, 0.65)';
      ctx.fillText(line, width / 2, lineY, boxW - 60 * s);
    });
  } else {
    let runningWordIdx = 0;
    wrappedLines.forEach((line, idx) => {
      const lineY = boxY + boxPadY + lineHeight * (idx + 0.5) + 4 * s;
      const words = line.split(/\s+/).filter(Boolean);
      const spaceWidth = ctx.measureText(' ').width;
      const wordWidths = words.map((w) => ctx.measureText(w).width);
      const totalLineW =
        wordWidths.reduce((sum, w) => sum + w, 0) +
        spaceWidth * Math.max(0, words.length - 1);

      let cursorX = width / 2 - totalLineW / 2;
      ctx.textAlign = 'left';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 10 * s;

      words.forEach((word, wIdx) => {
        const isCurrent = runningWordIdx === activeWordCount - 1;
        const isPassed = runningWordIdx < activeWordCount;
        ctx.fillStyle = isCurrent
          ? '#F3D88B'
          : isPassed
            ? '#FFFFFF'
            : 'rgba(209, 250, 229, 0.58)';
        ctx.fillText(word, cursorX, lineY);
        cursorX += wordWidths[wIdx] + spaceWidth;
        runningWordIdx++;
      });
    });
  }

  // Bottom authentic verification watermark strip (above Shorts bottom bar)
  ctx.shadowBlur = 0;
  ctx.textAlign = 'center';
  ctx.direction = 'ltr';
  ctx.fillStyle = 'rgba(243, 216, 139, 0.78)';
  ctx.font = `600 ${Math.round(21 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(
    'ISLAMIC HISTORY AI  ·  AUTHENTIC NON-FIGURATIVE STORY',
    width / 2,
    height - 108 * s
  );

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
 * Deterministic frame renderer shared by BOTH the live 60fps 9:16 Video Player
 * and the offline 1080×1920 30fps MP4 Exporter.
 */
export function renderAnimatedShortFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  story: AnimatedShortStory,
  imageMap: LoadedVisualMap,
  timeSec: number
) {
  const clampedTime = Math.max(0, Math.min(TOTAL_SHORTS_DURATION_SEC - 0.001, timeSec));
  const sceneIndex = Math.min(3, Math.floor(clampedTime / SCENE_DURATION_SEC));
  const sceneLocalTime = clampedTime - sceneIndex * SCENE_DURATION_SEC;
  const sceneProgress = Math.max(0, Math.min(1, sceneLocalTime / SCENE_DURATION_SEC));
  const currentScene = story.scenes[sceneIndex];

  if (!currentScene) return;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  const inTransition = sceneIndex > 0 && sceneLocalTime < TRANSITION_DURATION_SEC;

  if (inTransition) {
    const prevScene = story.scenes[sceneIndex - 1];
    const transT = easeInOutSine(sceneLocalTime / TRANSITION_DURATION_SEC);

    // Draw outgoing scene at end of its motion
    drawSceneVisualLayer(ctx, width, height, prevScene, imageMap, 1.0);

    // Composite incoming scene using its cinematic transition style
    ctx.save();
    if (currentScene.transition === 'gold_wipe') {
      const wipeX = width * transT;
      ctx.beginPath();
      ctx.rect(0, 0, wipeX, height);
      ctx.clip();
      drawSceneVisualLayer(ctx, width, height, currentScene, imageMap, sceneProgress);
      ctx.restore();

      // Glowing golden light-curtain sweep edge
      const glowW = width * 0.14;
      const glowGrad = ctx.createLinearGradient(wipeX - glowW, 0, wipeX + glowW, 0);
      glowGrad.addColorStop(0, 'rgba(243, 216, 139, 0)');
      glowGrad.addColorStop(0.5, 'rgba(243, 216, 139, 0.72)');
      glowGrad.addColorStop(1, 'rgba(243, 216, 139, 0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(wipeX - glowW, 0, glowW * 2, height);
    } else if (currentScene.transition === 'zoom_dissolve') {
      ctx.globalAlpha = transT;
      const extraZoom = (1 - transT) * 0.16;
      drawSceneVisualLayer(ctx, width, height, currentScene, imageMap, sceneProgress, extraZoom);
      ctx.restore();
    } else if (currentScene.transition === 'lantern_glow') {
      ctx.globalAlpha = transT;
      drawSceneVisualLayer(ctx, width, height, currentScene, imageMap, sceneProgress);
      ctx.restore();

      // Warm lantern bloom peak at midpoint of transition
      const flashAlpha = Math.sin(transT * Math.PI) * 0.48;
      const bloom = ctx.createRadialGradient(
        width / 2,
        height * 0.42,
        10,
        width / 2,
        height * 0.42,
        width * 0.85
      );
      bloom.addColorStop(0, `rgba(254, 240, 180, ${flashAlpha.toFixed(3)})`);
      bloom.addColorStop(1, 'rgba(212, 175, 55, 0)');
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, width, height);
    } else {
      // crossfade
      ctx.globalAlpha = transT;
      drawSceneVisualLayer(ctx, width, height, currentScene, imageMap, sceneProgress);
      ctx.restore();
    }
  } else {
    drawSceneVisualLayer(ctx, width, height, currentScene, imageMap, sceneProgress);
  }

  // Animated parallax particles & drifting golden light beams
  drawAtmosphericMotion(
    ctx,
    width,
    height,
    currentScene.ambientEffect,
    clampedTime,
    sceneIndex + 1
  );

  // Architectural frame, 4-segment progress bar & scene header
  drawIslamicFrameAndHud(ctx, width, height, story, sceneIndex, sceneProgress);

  // Mobile-safe word-synced animated captions
  drawAnimatedCaptions(ctx, width, height, story, currentScene, sceneProgress);

  ctx.restore();
}
