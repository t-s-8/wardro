import { describe, expect, it } from 'vitest';
import {
  generateDeterministicOutfits,
  validateOwnedItemIds,
  type WardrobeItemRecord,
} from '../../src/worker/lib/outfit-engine';
import { analyzeWardrobeGaps } from '../../src/worker/lib/gap-engine';

const SAMPLE_ITEMS: WardrobeItemRecord[] = [
  {
    id: 'itm_top_1',
    userId: 'user_a',
    name: 'Ivory Linen Shirt',
    category: 'tops',
    subcategory: 'Shirt',
    primaryColour: 'Ivory',
    secondaryColours: [],
    pattern: 'solid',
    fit: 'relaxed',
    style: 'minimal',
    seasons: ['summer', 'spring'],
    occasions: ['everyday', 'work'],
    formality: 'smart_casual',
    warmth: 'light',
    status: 'active',
  },
  {
    id: 'itm_top_2',
    userId: 'user_a',
    name: 'Olive Oxford Shirt',
    category: 'tops',
    subcategory: 'Shirt',
    primaryColour: 'Olive',
    secondaryColours: [],
    pattern: 'solid',
    fit: 'regular',
    style: 'smart_casual',
    seasons: ['all_season'],
    occasions: ['work', 'date'],
    formality: 'smart_casual',
    warmth: 'medium',
    status: 'favourite',
  },
  {
    id: 'itm_bottom_1',
    userId: 'user_a',
    name: 'Charcoal Wool Trousers',
    category: 'bottoms',
    subcategory: 'Trousers',
    primaryColour: 'Charcoal',
    secondaryColours: [],
    pattern: 'solid',
    fit: 'tailored',
    style: 'minimal',
    seasons: ['all_season'],
    occasions: ['work', 'formal'],
    formality: 'business_casual',
    warmth: 'medium',
    status: 'active',
  },
  {
    id: 'itm_shoe_1',
    userId: 'user_a',
    name: 'Black Leather Loafers',
    category: 'footwear',
    subcategory: 'Formal Shoes',
    primaryColour: 'Obsidian',
    secondaryColours: [],
    pattern: 'solid',
    fit: 'regular',
    style: 'classic',
    seasons: ['all_season'],
    occasions: ['work', 'formal', 'date'],
    formality: 'business_casual',
    warmth: 'medium',
    status: 'active',
  },
  {
    id: 'itm_laundry',
    userId: 'user_a',
    name: 'White Tee',
    category: 'tops',
    subcategory: 'T-shirt',
    primaryColour: 'White',
    secondaryColours: [],
    pattern: 'solid',
    fit: 'regular',
    style: 'minimal',
    seasons: ['all_season'],
    occasions: ['everyday'],
    formality: 'casual',
    warmth: 'light',
    status: 'laundry',
  },
];

describe('deterministic outfit engine', () => {
  it('generates outfits strictly using owned active/favourite items', () => {
    const ownedIds = new Set(SAMPLE_ITEMS.map((i) => i.id));
    const outfits = generateDeterministicOutfits({
      items: SAMPLE_ITEMS,
      mode: 'wardrobe_only',
      occasion: 'work',
      style: 'minimal',
      count: 3,
      excludedColours: [],
      excludedCategories: [],
      excludedItemIds: [],
    });

    expect(outfits.length).toBeGreaterThan(0);
    for (const outfit of outfits) {
      expect(validateOwnedItemIds(outfit.itemIds, ownedIds).valid).toBe(true);
      // Laundry item must never be picked
      expect(outfit.itemIds).not.toContain('itm_laundry');
    }
  });

  it('respects colour exclusions', () => {
    const outfits = generateDeterministicOutfits({
      items: SAMPLE_ITEMS,
      mode: 'wardrobe_only',
      occasion: 'work',
      style: 'minimal',
      count: 3,
      excludedColours: ['olive'],
      excludedCategories: [],
      excludedItemIds: [],
    });
    for (const outfit of outfits) {
      expect(outfit.itemIds).not.toContain('itm_top_2');
    }
  });

  it('separates missing pieces clearly in trend_inspired mode', () => {
    const outfits = generateDeterministicOutfits({
      items: SAMPLE_ITEMS,
      mode: 'trend_inspired',
      occasion: 'work',
      style: 'minimal',
      count: 1,
      excludedColours: [],
      excludedCategories: [],
      excludedItemIds: [],
    });
    expect(outfits[0]?.missingSuggestions.some((m) => m.category === 'outerwear')).toBe(
      true,
    );
  });

  it('rejects foreign or fabricated item IDs', () => {
    const owned = new Set(['itm_1', 'itm_2']);
    const check = validateOwnedItemIds(['itm_1', 'itm_foreign_user_b'], owned);
    expect(check.valid).toBe(false);
    expect(check.invalidIds).toEqual(['itm_foreign_user_b']);
  });
});

describe('wardrobe gap analysis engine', () => {
  it('identifies missing outerwear and near-duplicates deterministically', () => {
    const dupItems: WardrobeItemRecord[] = [
      ...SAMPLE_ITEMS,
      { ...SAMPLE_ITEMS[0]!, id: 'itm_top_dup' },
    ];
    const report = analyzeWardrobeGaps(dupItems, ['everyday', 'work', 'formal']);

    expect(report.totalActiveItems).toBe(6);
    expect(
      report.gaps.some(
        (g) => g.kind === 'missing_essential' && g.category === 'outerwear',
      ),
    ).toBe(true);
    expect(report.gaps.some((g) => g.kind === 'near_duplicate')).toBe(true);
  });
});
