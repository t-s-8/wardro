import { describe, expect, it } from 'vitest';
import { CATEGORY_SCALE, computeOutfitLayout } from '@/lib/outfitCompose';
import { applyPixelBrightnessContrast } from '@/lib/imageProcessor';

describe('outfit composition layout', () => {
  it('uses the exact per-category scales', () => {
    expect(CATEGORY_SCALE.tops).toBe(1.0);
    expect(CATEGORY_SCALE.bottoms).toBe(1.0);
    expect(CATEGORY_SCALE.outerwear).toBe(0.95);
    expect(CATEGORY_SCALE.footwear).toBe(0.62);
    expect(CATEGORY_SCALE.accessories).toBe(0.45);
  });

  it('centres top and bottom, puts outerwear behind top, offsets footwear right, and never mirrors a single shoe', () => {
    const pieces = [
      { id: 'coat', category: 'outerwear', sourceWidth: 800, sourceHeight: 1000 },
      { id: 'shirt', category: 'tops', sourceWidth: 800, sourceHeight: 900 },
      { id: 'pants', category: 'bottoms', sourceWidth: 700, sourceHeight: 1000 },
      { id: 'shoe', category: 'footwear', sourceWidth: 600, sourceHeight: 400 },
      { id: 'watch', category: 'accessories', sourceWidth: 400, sourceHeight: 400 },
    ];
    const layout = computeOutfitLayout(pieces, 1080, 1350, 0.06);
    expect(layout).toHaveLength(5); // single shoe is never duplicated into a fake pair

    const coat = layout.find((p) => p.id === 'coat')!;
    const shirt = layout.find((p) => p.id === 'shirt')!;
    const pants = layout.find((p) => p.id === 'pants')!;
    const shoe = layout.find((p) => p.id === 'shoe')!;

    // Outerwear sits behind top
    expect(coat.zIndex).toBeLessThan(shirt.zIndex);

    // Top and bottom share one vertical centreline
    const shirtCentre = shirt.x + shirt.width / 2;
    const pantsCentre = pants.x + pants.width / 2;
    expect(Math.abs(shirtCentre - pantsCentre)).toBeLessThan(1);

    // Overlap between top and bottom
    expect(pants.y).toBeLessThan(shirt.y + shirt.height);

    // Footwear sits offset to the right of centreline
    expect(shoe.x + shoe.width / 2).toBeGreaterThan(540);
  });

  it('never upscales a cutout past its source pixel dimensions', () => {
    const tiny = [{ id: 'tiny', category: 'tops', sourceWidth: 120, sourceHeight: 150 }];
    const layout = computeOutfitLayout(tiny, 1080, 1350, 0.06);
    expect(layout[0]!.width).toBeLessThanOrEqual(120);
    expect(layout[0]!.height).toBeLessThanOrEqual(150);
  });
});

describe('applyPixelBrightnessContrast (iOS Safari-safe)', () => {
  it('adjusts RGB pixels directly without ctx.filter and preserves alpha', () => {
    const pixels = new Uint8ClampedArray([100, 120, 140, 180]);
    applyPixelBrightnessContrast(pixels, 120, 110);
    expect(pixels[0]).toBeGreaterThan(100);
    expect(pixels[1]).toBeGreaterThan(120);
    expect(pixels[2]).toBeGreaterThan(140);
    expect(pixels[3]).toBe(180); // alpha preserved
  });
});
