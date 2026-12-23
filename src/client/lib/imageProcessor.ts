/**
 * Client-side Canvas image processor for non-generative resizing,
 * rotation, brightness, and contrast adjustments.
 * Converts to WebP and compresses each upload to <= ~250 KB before leaving the browser,
 * so the 20 MB per-user quota on the 500 MB free D1 database holds ~80 garments.
 */
export const TARGET_MAX_UPLOAD_BYTES = 250 * 1024; // ~250 KB

export async function processImageWithCanvas(
  sourceFile: File,
  options: {
    rotationDeg?: number;
    brightness?: number; // 80 - 120
    contrast?: number; // 80 - 120
    maxDimension?: number;
    maxBytes?: number;
    quality?: number;
  } = {},
): Promise<{ blob: Blob; filename: string }> {
  const {
    rotationDeg = 0,
    brightness = 100,
    contrast = 100,
    maxDimension = 1200,
    maxBytes = TARGET_MAX_UPLOAD_BYTES,
    quality = 0.82,
  } = options;

  const bitmap = await createImageBitmap(sourceFile);
  const swap = rotationDeg % 180 !== 0;

  async function render(dim: number, q: number): Promise<Blob> {
    const scale = Math.min(1, dim / Math.max(bitmap.width, bitmap.height));
    const drawW = Math.max(1, Math.round(bitmap.width * scale));
    const drawH = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = swap ? drawH : drawW;
    canvas.height = swap ? drawW : drawH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable in this browser.');
    }

    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotationDeg * Math.PI) / 180);
    ctx.drawImage(bitmap, -drawW / 2, -drawH / 2, drawW, drawH);

    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Image compression failed.'))),
        'image/webp',
        q,
      );
    });
  }

  let blob: Blob;
  try {
    let dim = maxDimension;
    let q = quality;
    blob = await render(dim, q);

    // Iteratively lower WebP quality, then dimensions, until <= target cap (~250 KB)
    while (blob.size > maxBytes && q > 0.42) {
      q = Math.max(0.42, Number((q - 0.1).toFixed(2)));
      blob = await render(dim, q);
    }
    while (blob.size > maxBytes && dim > 640) {
      dim = Math.max(640, Math.round(dim * 0.8));
      blob = await render(dim, q);
    }
  } finally {
    bitmap.close();
  }

  const baseName = sourceFile.name.replace(/\.[^.]+$/, '') || 'garment';
  return { blob, filename: `${baseName}.webp` };
}
