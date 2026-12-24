import type {
  Formality,
  Occasion,
  Season,
  StyleDirection,
  WardrobeCategory,
} from '@shared/schemas';

export interface WardrobeItemRecord {
  id: string;
  userId: string;
  name: string;
  category: WardrobeCategory;
  subcategory: string;
  primaryColour: string;
  secondaryColours: string[];
  pattern: string;
  fit: string;
  style: StyleDirection;
  material?: string | null;
  seasons: Season[];
  occasions: Occasion[];
  formality: Formality;
  warmth: string;
  status: string;
  originalObjectKey?: string | null;
  enhancedObjectKey?: string | null;
}

export interface GeneratedOutfitCandidate {
  title: string;
  occasion: Occasion;
  style: StyleDirection;
  source: 'wardrobe_only' | 'trend_inspired';
  itemIds: string[];
  items: Array<{
    id: string;
    name: string;
    category: WardrobeCategory;
    role: string;
    primaryColour: string;
    originalObjectKey?: string | null;
    enhancedObjectKey?: string | null;
  }>;
  missingSuggestions: Array<{
    category: WardrobeCategory;
    suggestion: string;
    reason: string;
  }>;
  explanation: string;
  score: number;
}

const NEUTRALS = new Set([
  'ivory',
  'white',
  'cream',
  'ecru',
  'off-white',
  'stone',
  'sand',
  'beige',
  'taupe',
  'grey',
  'gray',
  'charcoal',
  'black',
  'obsidian',
  'navy',
  'camel',
  'brown',
  'tan',
  'espresso',
]);

const FORMALITY_RANK: Record<Formality, number> = {
  very_casual: 1,
  casual: 2,
  smart_casual: 3,
  business_casual: 4,
  formal: 5,
};

function colourHarmonyScore(colours: string[]): { score: number; note: string } {
  const normalized = colours.map((c) => c.trim().toLowerCase());
  const neutralCount = normalized.filter((c) => NEUTRALS.has(c)).length;
  const distinct = new Set(normalized);

  if (distinct.size === 1) {
    return { score: 20, note: 'cohesive monochrome palette' };
  }
  if (neutralCount >= normalized.length - 1) {
    return { score: 24, note: 'balanced neutral base with subtle tonal contrast' };
  }
  if (neutralCount >= 1 && distinct.size <= 3) {
    return { score: 18, note: 'anchored accent palette kept restrained' };
  }
  return { score: 9, note: 'expressive multi-tone pairing' };
}

function formalityHarmonyScore(items: WardrobeItemRecord[]): {
  score: number;
  note: string;
} {
  const ranks = items.map((i) => FORMALITY_RANK[i.formality] ?? 2);
  const spread = Math.max(...ranks) - Math.min(...ranks);
  if (spread === 0) return { score: 20, note: 'uniform formality across layers' };
  if (spread === 1) return { score: 17, note: 'aligned high-low formality balance' };
  if (spread === 2) return { score: 10, note: 'relaxed contrast in formality' };
  return { score: 4, note: 'broad formality contrast — best styled intentionally' };
}

function titleFromParts(
  occasion: Occasion,
  style: StyleDirection,
  anchorColour: string,
  index: number,
): string {
  const styleLabel = style.replace('_', ' ');
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const variants = [
    `${cap(anchorColour)} ${cap(occasion)} Edit`,
    `${cap(styleLabel)} ${cap(anchorColour)} Pairing`,
    `Curated ${cap(occasion)} Look ${index + 1}`,
  ];
  return variants[index % variants.length] ?? `Look ${index + 1}`;
}

export function generateDeterministicOutfits(input: {
  items: WardrobeItemRecord[];
  mode: 'wardrobe_only' | 'trend_inspired';
  occasion: Occasion;
  style: StyleDirection;
  count: number;
  excludedColours: string[];
  excludedCategories: WardrobeCategory[];
  excludedItemIds: string[];
  recentlyWornItemIds?: string[];
}): GeneratedOutfitCandidate[] {
  const excludedCols = new Set(input.excludedColours.map((c) => c.trim().toLowerCase()));
  const excludedCats = new Set(input.excludedCategories);
  const excludedIds = new Set(input.excludedItemIds);
  const recentIds = new Set(input.recentlyWornItemIds ?? []);

  const usable = input.items.filter(
    (item) =>
      (item.status === 'active' || item.status === 'favourite') &&
      !excludedIds.has(item.id) &&
      !excludedCats.has(item.category) &&
      !excludedCols.has(item.primaryColour.trim().toLowerCase()),
  );

  const tops = usable.filter((i) => i.category === 'tops');
  const bottoms = usable.filter((i) => i.category === 'bottoms');
  const footwear = usable.filter((i) => i.category === 'footwear');
  const outerwear = usable.filter((i) => i.category === 'outerwear');
  const traditional = usable.filter((i) => i.category === 'traditional');
  const accessories = usable.filter((i) => i.category === 'accessories');

  const candidates: GeneratedOutfitCandidate[] = [];
  const seenKeys = new Set<string>();

  // Traditional occasion shortcut
  if (input.occasion === 'festive' && traditional.length > 0) {
    for (const trad of traditional.slice(0, 3)) {
      const shoe = footwear[0];
      const chosen = shoe ? [trad, shoe] : [trad];
      const key = chosen
        .map((c) => c.id)
        .sort()
        .join('|');
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      candidates.push({
        title: titleFromParts(
          input.occasion,
          input.style,
          trad.primaryColour,
          candidates.length,
        ),
        occasion: input.occasion,
        style: input.style,
        source: input.mode,
        itemIds: chosen.map((c) => c.id),
        items: chosen.map((c) => ({
          id: c.id,
          name: c.name,
          category: c.category,
          role: c.category === 'traditional' ? 'statement' : 'footwear',
          primaryColour: c.primaryColour,
          originalObjectKey: c.originalObjectKey,
          enhancedObjectKey: c.enhancedObjectKey,
        })),
        missingSuggestions: shoe
          ? []
          : [
              {
                category: 'footwear',
                suggestion: 'Classic leather loafers or dress footwear',
                reason: 'No footwear item is currently available in your wardrobe.',
              },
            ],
        explanation: `Built around your ${trad.primaryColour.toLowerCase()} ${trad.name} suited for ${input.occasion} wear.`,
        score: 84,
      });
    }
  }

  for (const top of tops) {
    for (const bottom of bottoms) {
      const baseItems: Array<{ item: WardrobeItemRecord; role: string }> = [
        { item: top, role: 'top' },
        { item: bottom, role: 'bottom' },
      ];

      // Pick best matching footwear if available
      const matchedShoe =
        footwear.find((s) => s.occasions.includes(input.occasion)) ?? footwear[0];
      if (matchedShoe) {
        baseItems.push({ item: matchedShoe, role: 'footwear' });
      }

      // Optionally layer outerwear for smart_casual, work, formal, or travel
      if (
        outerwear.length > 0 &&
        ['work', 'formal', 'date', 'travel'].includes(input.occasion)
      ) {
        const layer =
          outerwear.find((o) => o.occasions.includes(input.occasion)) ?? outerwear[0];
        if (layer) baseItems.push({ item: layer, role: 'outerwear' });
      }

      // Optional single accessory
      if (accessories.length > 0) {
        baseItems.push({ item: accessories[0]!, role: 'accessory' });
      }

      const dedupeKey = baseItems
        .map((x) => x.item.id)
        .sort()
        .join('|');
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      const rawItems = baseItems.map((x) => x.item);
      const colour = colourHarmonyScore(rawItems.map((i) => i.primaryColour));
      const formality = formalityHarmonyScore(rawItems);
      const occasionMatches = rawItems.filter((i) =>
        i.occasions.includes(input.occasion),
      ).length;
      const styleMatches = rawItems.filter((i) => i.style === input.style).length;
      const repeatPenalty = rawItems.filter((i) => recentIds.has(i.id)).length * 6;
      const favBonus = rawItems.filter((i) => i.status === 'favourite').length * 3;

      const score = Math.max(
        10,
        Math.min(
          100,
          colour.score +
            formality.score +
            occasionMatches * 10 +
            styleMatches * 8 +
            favBonus -
            repeatPenalty +
            10,
        ),
      );

      const missingSuggestions: GeneratedOutfitCandidate['missingSuggestions'] = [];
      if (!matchedShoe) {
        missingSuggestions.push({
          category: 'footwear',
          suggestion: 'Versatile neutral sneakers or leather loafers',
          reason:
            'Completes the silhouette — currently missing from your active wardrobe.',
        });
      }
      if (input.mode === 'trend_inspired' && outerwear.length === 0) {
        missingSuggestions.push({
          category: 'outerwear',
          suggestion: 'Unstructured neutral overshirt or blazer',
          reason: 'Optional layering suggestion (not currently in your closet).',
        });
      }

      const explanation = [
        `Pairs your ${top.primaryColour.toLowerCase()} ${top.name} with ${bottom.primaryColour.toLowerCase()} ${bottom.name}`,
        matchedShoe ? `grounded by ${matchedShoe.name}` : '',
        `— ${colour.note}, with ${formality.note}.`,
      ]
        .filter(Boolean)
        .join(' ');

      candidates.push({
        title: titleFromParts(
          input.occasion,
          input.style,
          top.primaryColour,
          candidates.length,
        ),
        occasion: input.occasion,
        style: input.style,
        source: input.mode,
        itemIds: rawItems.map((i) => i.id),
        items: baseItems.map(({ item, role }) => ({
          id: item.id,
          name: item.name,
          category: item.category,
          role,
          primaryColour: item.primaryColour,
          originalObjectKey: item.originalObjectKey,
          enhancedObjectKey: item.enhancedObjectKey,
        })),
        missingSuggestions,
        explanation,
        score,
      });
    }
  }

  return candidates.sort((a, b) => b.score - a.score).slice(0, input.count);
}

/**
 * Strictly validates that every item ID returned by an AI or client request
 * actually belongs to the authenticated user's wardrobe.
 */
export function validateOwnedItemIds(
  requestedIds: string[],
  ownedIds: Set<string>,
): { valid: boolean; invalidIds: string[] } {
  const invalidIds = requestedIds.filter((id) => !ownedIds.has(id));
  return { valid: invalidIds.length === 0, invalidIds };
}
