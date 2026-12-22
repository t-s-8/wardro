/**
 * Safe client-side Canvas image processor for non-generative resizing,
 * rotation, brightness, and contrast adjustments.
 * Keeps uploads well below the D1 no-card 1.5MB chunked limit.
 */
export async function processImageWithCanvas(
  sourceFile: File,
  options: {
    rotationDeg?: number;
    brightness?: number; // 80 - 120
    contrast?: number; // 80 - 120
    maxDimension?: number;
    quality?: number;
  } = {},
): Promise<{ blob: Blob; filename: string }> {
  const {
    rotationDeg = 0,
    brightness = 100,
    contrast = 100,
    maxDimension = 1200,
    quality = 0.84,
  } = options;

  const bitmap = await createImageBitmap(sourceFile);
  const swap = rotationDeg % 180 !== 0;
  const srcW = bitmap.width;
  const srcH = bitmap.height;

  const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
  const drawW = Math.max(1, Math.round(srcW * scale));
  const drawH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = swap ? drawH : drawW;
  canvas.height = swap ? drawW : drawH;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Canvas 2D context is unavailable in this browser.');
  }

  ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rotationDeg * Math.PI) / 180);
  ctx.drawImage(bitmap, -drawW / 2, -drawH / 2, drawW, drawH);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Image compression failed.'))),
      'image/webp',
      quality,
    );
  });

  const baseName = sourceFile.name.replace(/\.[^.]+$/, '') || 'garment';
  return { blob, filename: `${baseName}.webp` };
}
