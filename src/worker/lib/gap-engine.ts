import type { Occasion, Season, WardrobeCategory } from '@shared/schemas';
import type { WardrobeItemRecord } from './outfit-engine';

export interface WardrobeGap {
  id: string;
  kind:
    | 'missing_essential'
    | 'overrepresented_colour'
    | 'underrepresented_occasion'
    | 'underrepresented_season'
    | 'near_duplicate';
  title: string;
  category?: WardrobeCategory;
  reason: string;
  estimatedNewCombinations: number;
  compatibleItemIds: string[];
  priority: 'high' | 'medium' | 'low';
}

export interface WardrobeInsightsReport {
  totalActiveItems: number;
  categoryCounts: Record<string, number>;
  colourCounts: Record<string, number>;
  occasionCounts: Record<string, number>;
  gaps: WardrobeGap[];
}

export function analyzeWardrobeGaps(
  items: WardrobeItemRecord[],
  preferredOccasions: Occasion[] = ['everyday', 'work', 'formal'],
): WardrobeInsightsReport {
  const active = items.filter((i) => i.status !== 'archived');
  const categoryCounts: Record<string, number> = {};
  const colourCounts: Record<string, number> = {};
  const occasionCounts: Record<string, number> = {};
  const seasonCounts: Record<string, number> = {};

  for (const item of active) {
    categoryCounts[item.category] = (categoryCounts[item.category] ?? 0) + 1;
    const col = item.primaryColour.trim().toLowerCase();
    colourCounts[col] = (colourCounts[col] ?? 0) + 1;
    for (const occ of item.occasions) {
      occasionCounts[occ] = (occasionCounts[occ] ?? 0) + 1;
    }
    for (const season of item.seasons) {
      seasonCounts[season] = (seasonCounts[season] ?? 0) + 1;
    }
  }

  const gaps: WardrobeGap[] = [];
  if (active.length === 0) {
    return { totalActiveItems: 0, categoryCounts, colourCounts, occasionCounts, gaps };
  }

  const tops = active.filter((i) => i.category === 'tops');
  const bottoms = active.filter((i) => i.category === 'bottoms');
  const shoes = active.filter((i) => i.category === 'footwear');
  const outerwear = active.filter((i) => i.category === 'outerwear');

  // 1. Missing core building blocks
  if (tops.length === 0) {
    gaps.push({
      id: 'gap-tops',
      kind: 'missing_essential',
      title: 'Versatile neutral top (shirt or tee)',
      category: 'tops',
      reason: 'You currently have no active tops logged in your wardrobe.',
      estimatedNewCombinations: bottoms.length,
      compatibleItemIds: bottoms.slice(0, 4).map((i) => i.id),
      priority: 'high',
    });
  }
  if (bottoms.length === 0) {
    gaps.push({
      id: 'gap-bottoms',
      kind: 'missing_essential',
      title: 'Neutral tailored trousers or dark denim',
      category: 'bottoms',
      reason: 'Adding one versatile bottom pairs across your existing tops.',
      estimatedNewCombinations: tops.length,
      compatibleItemIds: tops.slice(0, 4).map((i) => i.id),
      priority: 'high',
    });
  }
  if (shoes.length === 0) {
    gaps.push({
      id: 'gap-footwear',
      kind: 'missing_essential',
      title: 'Minimal neutral sneakers or loafers',
      category: 'footwear',
      reason: 'Footwear is missing from your closet, limiting complete outfits.',
      estimatedNewCombinations: Math.min(tops.length * Math.max(1, bottoms.length), 12),
      compatibleItemIds: active.slice(0, 4).map((i) => i.id),
      priority: 'high',
    });
  }
  if (outerwear.length === 0 && active.length >= 4) {
    gaps.push({
      id: 'gap-outerwear',
      kind: 'missing_essential',
      title: 'Unstructured overshirt, blazer, or jacket',
      category: 'outerwear',
      reason:
        'A single outer layer creates depth across existing top and bottom pairings.',
      estimatedNewCombinations: Math.min(tops.length * Math.max(1, bottoms.length), 8),
      compatibleItemIds: [...tops.slice(0, 2), ...bottoms.slice(0, 2)].map((i) => i.id),
      priority: 'medium',
    });
  }

  // 2. Overrepresented colours
  for (const [colour, count] of Object.entries(colourCounts)) {
    if (active.length >= 5 && count / active.length >= 0.45) {
      gaps.push({
        id: `gap-col-${colour}`,
        kind: 'overrepresented_colour',
        title: `Heavy concentration in ${colour}`,
        reason: `${count} of ${active.length} active pieces share ${colour} as the primary colour.`,
        estimatedNewCombinations: 0,
        compatibleItemIds: active
          .filter((i) => i.primaryColour.trim().toLowerCase() === colour)
          .slice(0, 4)
          .map((i) => i.id),
        priority: 'low',
      });
    }
  }

  // 3. Underrepresented occasions
  for (const occ of preferredOccasions) {
    const count = occasionCounts[occ] ?? 0;
    if (active.length >= 4 && count < 2) {
      gaps.push({
        id: `gap-occ-${occ}`,
        kind: 'underrepresented_occasion',
        title: `Limited coverage for ${occ} wear`,
        reason: `Only ${count} active piece${count === 1 ? '' : 's'} tagged for ${occ} occasions.`,
        estimatedNewCombinations: 2,
        compatibleItemIds: [],
        priority: 'medium',
      });
    }
  }

  // 4. Underrepresented seasons (if not using all_season)
  const trackedSeasons: Season[] = ['summer', 'winter'];
  for (const season of trackedSeasons) {
    const count = (seasonCounts[season] ?? 0) + (seasonCounts.all_season ?? 0);
    if (active.length >= 5 && count === 0) {
      gaps.push({
        id: `gap-season-${season}`,
        kind: 'underrepresented_season',
        title: `No pieces tagged for ${season}`,
        reason: `Tag existing items or consider breathable/warm layers for ${season}.`,
        estimatedNewCombinations: 2,
        compatibleItemIds: [],
        priority: 'low',
      });
    }
  }

  // 5. Near-duplicate detection (same category + subcategory + primaryColour)
  const buckets = new Map<string, WardrobeItemRecord[]>();
  for (const item of active) {
    const key = `${item.category}|${item.subcategory.toLowerCase()}|${item.primaryColour.toLowerCase()}`;
    const list = buckets.get(key) ?? [];
    list.push(item);
    buckets.set(key, list);
  }
  for (const [key, group] of buckets.entries()) {
    if (group.length >= 2) {
      const [, sub, col] = key.split('|');
      gaps.push({
        id: `gap-dup-${key}`,
        kind: 'near_duplicate',
        title: `Possible duplicates: ${col} ${sub}`,
        category: group[0]!.category,
        reason: `You own ${group.length} active items with the same category, subcategory, and colour.`,
        estimatedNewCombinations: 0,
        compatibleItemIds: group.map((g) => g.id),
        priority: 'low',
      });
    }
  }

  return {
    totalActiveItems: active.length,
    categoryCounts,
    colourCounts,
    occasionCounts,
    gaps,
  };
}
