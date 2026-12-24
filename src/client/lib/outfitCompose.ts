export const CATEGORY_SCALE: Record<string, number> = {
  tops: 1.0,
  bottoms: 1.0,
  outerwear: 0.95,
  footwear: 0.62,
  accessories: 0.45,
  traditional: 1.0,
  custom: 0.85,
};

export interface OutfitPieceInput {
  id: string;
  name: string;
  category: string;
  primaryColour?: string;
}

export interface TrimmedCutout {
  id: string;
  name: string;
  category: string;
  canvas: HTMLCanvasElement;
  dataUrl: string;
  /** Width of trimmed non-transparent bounding box in source pixels */
  sourceWidth: number;
  /** Height of trimmed non-transparent bounding box in source pixels */
  sourceHeight: number;
}

export interface PlacedPiece {
  id: string;
  category: string;
  /** Top-left x inside the composition canvas */
  x: number;
  /** Top-left y inside the composition canvas */
  y: number;
  /** Drawn width in composition coordinates (never > sourceWidth) */
  width: number;
  /** Drawn height in composition coordinates (never > sourceHeight) */
  height: number;
  /** Lower zIndex sits behind (outerwear behind top) */
  zIndex: number;
}

export function getCategoryScale(category: string): number {
  return CATEGORY_SCALE[category] ?? 0.85;
}

/**
 * Pure layout solver shared by the HTML/CSS card and 2x Canvas export.
 * - Card background: warm #F7F5F1, 6% padding
 * - Tops & bottoms share one vertical centreline
 * - Outerwear sits behind the top (lower zIndex)
 * - Footwear sits on a common baseline offset to the right (never mirrored!)
 * - 6% overlap so pieces read as a composed group
 * - Never upscales a cutout past its source pixel dimensions
 */
export function computeOutfitLayout(
  pieces: Array<{
    id: string;
    category: string;
    sourceWidth: number;
    sourceHeight: number;
  }>,
  canvasWidth: number,
  canvasHeight: number,
  paddingRatio = 0.06,
): PlacedPiece[] {
  if (pieces.length === 0) return [];

  const padX = canvasWidth * paddingRatio;
  const padY = canvasHeight * paddingRatio;
  const innerW = canvasWidth - padX * 2;
  const innerH = canvasHeight - padY * 2;
  const centreX = canvasWidth * 0.5;
  const overlapRatio = 0.06;

  // Helper to fit inside a box without ever upscaling beyond source pixels
  const fitBox = (
    piece: { sourceWidth: number; sourceHeight: number; category: string },
    maxBoxW: number,
    maxBoxH: number,
  ) => {
    const scaleFactor = getCategoryScale(piece.category);
    const targetW = maxBoxW * scaleFactor;
    const targetH = maxBoxH * scaleFactor;
    const aspect = piece.sourceWidth / Math.max(1, piece.sourceHeight);

    let w = targetW;
    let h = w / aspect;
    if (h > targetH) {
      h = targetH;
      w = h * aspect;
    }

    // Never upscale past source pixel dimensions
    if (w > piece.sourceWidth) {
      w = piece.sourceWidth;
      h = w / aspect;
    }
    if (h > piece.sourceHeight) {
      h = piece.sourceHeight;
      w = h * aspect;
    }
    return { width: Math.max(1, w), height: Math.max(1, h) };
  };

  const placed: PlacedPiece[] = [];
  const tops = pieces.filter(
    (p) => p.category === 'tops' || p.category === 'traditional',
  );
  const outerwear = pieces.filter((p) => p.category === 'outerwear');
  const bottoms = pieces.filter(
    (p) => p.category === 'bottoms' || p.category === 'custom',
  );
  const footwear = pieces.filter((p) => p.category === 'footwear');
  const accessories = pieces.filter((p) => p.category === 'accessories');

  const topMaxW = innerW * 0.62;
  const topMaxH = innerH * 0.46;
  const bottomMaxW = innerW * 0.56;
  const bottomMaxH = innerH * 0.48;

  let currentBottomY = padY + innerH * 0.46;

  // Outerwear behind top
  outerwear.forEach((p, idx) => {
    const { width, height } = fitBox(p, topMaxW * 1.15, topMaxH * 1.12);
    const offset = idx * (innerW * 0.04);
    placed.push({
      id: p.id,
      category: p.category,
      x: centreX - width / 2 - innerW * 0.08 + offset,
      y: padY + innerH * 0.02,
      width,
      height,
      zIndex: 10 + idx,
    });
  });

  // Top(s) centred on vertical centreline
  tops.forEach((p, idx) => {
    const { width, height } = fitBox(p, topMaxW, topMaxH);
    const x = centreX - width / 2 + idx * 14;
    const y = padY + innerH * 0.05;
    currentBottomY = Math.max(currentBottomY, y + height);
    placed.push({
      id: p.id,
      category: p.category,
      x,
      y,
      width,
      height,
      zIndex: 20 + idx,
    });
  });

  // Bottom(s) share the exact same vertical centreline with 6% overlap beneath top
  const overlapPx = innerH * overlapRatio;
  let bottomEndY = currentBottomY;
  bottoms.forEach((p, idx) => {
    const { width, height } = fitBox(p, bottomMaxW, bottomMaxH);
    const x = centreX - width / 2 + idx * 14;
    const y =
      tops.length > 0 || outerwear.length > 0
        ? Math.min(canvasHeight - padY - height, currentBottomY - overlapPx)
        : padY + innerH * 0.12;
    bottomEndY = Math.max(bottomEndY, y + height);
    placed.push({
      id: p.id,
      category: p.category,
      x,
      y,
      width,
      height,
      zIndex: 18 + idx,
    });
  });

  // Footwear sits on a common baseline offset to the right (never mirrored into fake pair!)
  const footwearBaseline = Math.min(
    canvasHeight - padY,
    Math.max(bottomEndY, padY + innerH * 0.96),
  );
  footwear.forEach((p, idx) => {
    const { width, height } = fitBox(p, innerW * 0.44, innerH * 0.34);
    const x = Math.min(
      canvasWidth - padX - width,
      centreX + innerW * 0.06 + idx * (width * 0.45),
    );
    const y = Math.max(padY, footwearBaseline - height);
    placed.push({
      id: p.id,
      category: p.category,
      x,
      y,
      width,
      height,
      zIndex: 30 + idx,
    });
  });

  // Accessories sit cleanly on the upper right edge
  accessories.forEach((p, idx) => {
    const { width, height } = fitBox(p, innerW * 0.42, innerH * 0.34);
    const x = canvasWidth - padX - width - idx * (innerW * 0.04);
    const y = padY + innerH * 0.06 + idx * (height * 0.65);
    placed.push({
      id: p.id,
      category: p.category,
      x,
      y,
      width,
      height,
      zIndex: 35 + idx,
    });
  });

  return placed.sort((a, b) => a.zIndex - b.zIndex);
}

/**
 * Finds the tight alpha bounding box of a loaded cutout image and crops it.
 * Never returns padded empty margins, and never upscales beyond source pixels.
 */
export function trimImageToAlphaBox(img: HTMLImageElement): {
  canvas: HTMLCanvasElement;
  dataUrl: string;
  sourceWidth: number;
  sourceHeight: number;
} {
  const natW = Math.max(1, img.naturalWidth || img.width);
  const natH = Math.max(1, img.naturalHeight || img.height);

  const probe = document.createElement('canvas');
  probe.width = natW;
  probe.height = natH;
  const pCtx = probe.getContext('2d');
  if (!pCtx) {
    return { canvas: probe, dataUrl: img.src, sourceWidth: natW, sourceHeight: natH };
  }

  pCtx.drawImage(img, 0, 0, natW, natH);

  let minX = natW;
  let minY = natH;
  let maxX = -1;
  let maxY = -1;

  try {
    const { data } = pCtx.getImageData(0, 0, natW, natH);
    for (let y = 0; y < natH; y++) {
      for (let x = 0; x < natW; x++) {
        const alpha = data[(y * natW + x) * 4 + 3] ?? 0;
        if (alpha > 12) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
  } catch {
    return { canvas: probe, dataUrl: img.src, sourceWidth: natW, sourceHeight: natH };
  }

  if (maxX < minX || maxY < minY) {
    return { canvas: probe, dataUrl: img.src, sourceWidth: natW, sourceHeight: natH };
  }

  const trimW = maxX - minX + 1;
  const trimH = maxY - minY + 1;
  const trimmed = document.createElement('canvas');
  trimmed.width = trimW;
  trimmed.height = trimH;
  const tCtx = trimmed.getContext('2d');
  if (tCtx) {
    tCtx.drawImage(probe, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
  }

  return {
    canvas: trimmed,
    dataUrl: trimmed.toDataURL('image/png'),
    sourceWidth: trimW,
    sourceHeight: trimH,
  };
}

/**
 * Exports a composed outfit card as a 1080x1350 image (WebP q=0.86, checking blob.type
 * in case Safari silently falls back to PNG).
 * Renders at 2x (2160x2700) then downscales once with imageSmoothingQuality = 'high'.
 * Shadows use canvas shadow properties (NOT ctx.filter, which iOS Safari disables).
 */
export async function exportOutfitCardImage(
  cutouts: TrimmedCutout[],
  title: string,
): Promise<{ blob: Blob; extension: 'webp' | 'png' }> {
  const OUT_W = 1080;
  const OUT_H = 1350;
  const SCALE = 2;

  const hiRes = document.createElement('canvas');
  hiRes.width = OUT_W * SCALE;
  hiRes.height = OUT_H * SCALE;
  const ctx = hiRes.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  // Warm card background (never pure white so ivory/white garments read clearly)
  ctx.fillStyle = '#F7F5F1';
  ctx.fillRect(0, 0, hiRes.width, hiRes.height);

  // Subtle hairline inset border
  const inset = Math.round(hiRes.width * 0.032);
  ctx.strokeStyle = '#DFD8CC';
  ctx.lineWidth = SCALE;
  ctx.strokeRect(inset, inset, hiRes.width - inset * 2, hiRes.height - inset * 2);

  // Compute layout directly in logical 1080x1350 space (respecting source pixel ceiling!)
  // Reserve footer room for subtle title
  const layout = computeOutfitLayout(cutouts, OUT_W, OUT_H - 96, 0.06);
  const byId = new Map(cutouts.map((c) => [c.id, c]));

  for (const slot of layout) {
    const piece = byId.get(slot.id);
    if (!piece) continue;

    ctx.save();
    ctx.shadowColor = 'rgba(24,20,16,0.16)';
    ctx.shadowBlur = 22 * SCALE;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 8 * SCALE;
    ctx.drawImage(
      piece.canvas,
      slot.x * SCALE,
      slot.y * SCALE,
      slot.width * SCALE,
      slot.height * SCALE,
    );
    ctx.restore();
  }

  // Editorial caption at bottom
  ctx.fillStyle = '#524B45';
  ctx.font = `500 ${18 * SCALE}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(title.slice(0, 48), hiRes.width / 2, hiRes.height - 54 * SCALE);

  ctx.fillStyle = '#8A8178';
  ctx.font = `500 ${10 * SCALE}px Inter, -apple-system, sans-serif`;
  ctx.fillText('WARDRO', hiRes.width / 2, hiRes.height - 32 * SCALE);

  // Single high-quality downscale to 1080x1350
  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = OUT_W;
  finalCanvas.height = OUT_H;
  const fCtx = finalCanvas.getContext('2d');
  if (!fCtx) throw new Error('Canvas 2D context unavailable.');
  fCtx.imageSmoothingEnabled = true;
  fCtx.imageSmoothingQuality = 'high';
  fCtx.drawImage(hiRes, 0, 0, OUT_W, OUT_H);

  const blob = await new Promise<Blob>((resolve, reject) => {
    finalCanvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Could not encode outfit image.'))),
      'image/webp',
      0.86,
    );
  });

  // Safari versions may silently return image/png when asked for image/webp
  const extension: 'webp' | 'png' = blob.type === 'image/webp' ? 'webp' : 'png';
  return { blob, extension };
}
