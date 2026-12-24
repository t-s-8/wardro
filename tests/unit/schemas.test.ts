import { describe, expect, it } from 'vitest';
import {
  AuthSignInSchema,
  AuthSignUpSchema,
  COLOUR_PALETTE_GROUPS,
  WardrobeItemInputSchema,
  WishlistItemInputSchema,
  normalizeHexColour,
  resolveColourSwatch,
} from '@shared/schemas';

describe('shared schemas', () => {
  it('validates a complete wardrobe item payload', () => {
    const parsed = WardrobeItemInputSchema.safeParse({
      name: 'Ecru Linen Shirt',
      category: 'tops',
      subcategory: 'Shirt',
      primaryColour: 'Ivory',
      seasons: ['summer', 'spring'],
      occasions: ['everyday', 'work'],
      status: 'active',
    });
    expect(parsed.success).toBe(true);
  });

  it('rejects wardrobe item with short name', () => {
    const parsed = WardrobeItemInputSchema.safeParse({
      name: 'A',
      category: 'tops',
      subcategory: 'Shirt',
      primaryColour: 'Ivory',
    });
    expect(parsed.success).toBe(false);
  });

  it('validates sign up and enforces minimum password length', () => {
    expect(
      AuthSignUpSchema.safeParse({
        displayName: 'Alex',
        email: 'alex@example.com',
        password: 'password123',
      }).success,
    ).toBe(true);

    expect(
      AuthSignInSchema.safeParse({
        email: 'alex@example.com',
        password: 'short',
      }).success,
    ).toBe(false);
  });

  it('rejects non-http(s) wishlist URLs to prevent javascript: links', () => {
    const parsed = WishlistItemInputSchema.safeParse({
      title: 'Navy Knit',
      category: 'tops',
      reason: 'Missing neutral winter layering piece.',
      sourceUrl: 'javascript:alert(1)',
    });
    expect(parsed.success).toBe(false);
  });

  it('allows empty optional wishlist URL', () => {
    const parsed = WishlistItemInputSchema.safeParse({
      title: 'Navy Knit',
      category: 'tops',
      reason: 'Missing neutral winter layering piece.',
      sourceUrl: '',
    });
    expect(parsed.success).toBe(true);
  });

  it('provides all 9 colour families with at least 5 hex-backed shades each', () => {
    const ids = COLOUR_PALETTE_GROUPS.map((g) => g.id);
    expect(ids).toEqual([
      'reds',
      'pinks',
      'oranges',
      'yellows',
      'greens',
      'blues',
      'purples',
      'browns',
      'neutrals',
    ]);
    for (const group of COLOUR_PALETTE_GROUPS) {
      expect(group.swatches.length).toBeGreaterThanOrEqual(5);
      for (const swatch of group.swatches) {
        expect(swatch.hex).toMatch(/^#[0-9A-F]{6}$/);
      }
    }
  });

  it('maps legacy colour names onto the nearest new swatch without losing data', () => {
    expect(resolveColourSwatch('Obsidian').name).toBe('Black');
    expect(resolveColourSwatch('Cream').name).toBe('Ivory');
    expect(resolveColourSwatch('Off-White').name).toBe('Ivory');
    expect(resolveColourSwatch('Beige').name).toBe('Sand');
    expect(resolveColourSwatch('Red').name).toBe('Crimson');
    expect(resolveColourSwatch('Pink').name).toBe('Rose');
    expect(resolveColourSwatch('Gray').name).toBe('Grey');
    expect(resolveColourSwatch('Dusty Pink').hex).toBe('#C48A94');
    expect(resolveColourSwatch('#abc').hex).toBe('#AABBCC');
    expect(resolveColourSwatch('Vintage Indigo Wash').name).toBe('Vintage Indigo Wash');
  });

  it('normalizes valid hex colours and rejects invalid input', () => {
    expect(normalizeHexColour('a61c2b')).toBe('#A61C2B');
    expect(normalizeHexColour('#f0c')).toBe('#FF00CC');
    expect(normalizeHexColour('not-a-hex')).toBeNull();
  });
});
