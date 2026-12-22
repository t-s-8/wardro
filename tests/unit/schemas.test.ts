import { describe, expect, it } from 'vitest';
import {
  AuthSignInSchema,
  AuthSignUpSchema,
  WardrobeItemInputSchema,
  WishlistItemInputSchema,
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
});
