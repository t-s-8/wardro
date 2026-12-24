import { z } from 'zod';

export const WARDROBE_CATEGORIES = {
  tops: ['T-shirt', 'Shirt', 'Polo', 'Vest / Tank', 'Sweater', 'Hoodie', 'Sweatshirt'],
  outerwear: ['Jacket', 'Blazer', 'Coat', 'Overshirt'],
  bottoms: ['Jeans', 'Trousers', 'Chinos', 'Shorts', 'Joggers'],
  footwear: ['Sneakers', 'Formal Shoes', 'Boots', 'Sandals'],
  accessories: ['Watch', 'Belt', 'Bag', 'Cap', 'Jewellery', 'Scarf'],
  traditional: ['Kurta', 'Ethnic Set', 'Formalwear', 'Other'],
  custom: ['Custom'],
} as const;

export const CategorySchema = z.enum([
  'tops',
  'outerwear',
  'bottoms',
  'footwear',
  'accessories',
  'traditional',
  'custom',
]);
export type WardrobeCategory = z.infer<typeof CategorySchema>;

export const ItemStatusSchema = z.enum(['active', 'archived', 'favourite', 'laundry']);
export type ItemStatus = z.infer<typeof ItemStatusSchema>;

export const SeasonSchema = z.enum([
  'spring',
  'summer',
  'autumn',
  'winter',
  'all_season',
]);
export type Season = z.infer<typeof SeasonSchema>;

export const OccasionSchema = z.enum([
  'everyday',
  'college',
  'work',
  'formal',
  'party',
  'date',
  'travel',
  'festive',
  'workout',
  'custom',
]);
export type Occasion = z.infer<typeof OccasionSchema>;

export const StyleDirectionSchema = z.enum([
  'minimal',
  'smart_casual',
  'streetwear',
  'classic',
  'formal',
  'relaxed',
  'sporty',
  'experimental',
  'custom',
]);
export type StyleDirection = z.infer<typeof StyleDirectionSchema>;

export const FormalitySchema = z.enum([
  'very_casual',
  'casual',
  'smart_casual',
  'business_casual',
  'formal',
]);
export type Formality = z.infer<typeof FormalitySchema>;

export const WarmthSchema = z.enum(['light', 'medium', 'warm', 'heavy']);
export type Warmth = z.infer<typeof WarmthSchema>;

export const FitSchema = z.enum([
  'slim',
  'tailored',
  'regular',
  'relaxed',
  'oversized',
  'unknown',
]);

export const PatternSchema = z.enum([
  'solid',
  'striped',
  'checked',
  'printed',
  'textured',
  'floral',
  'other',
]);

export const WardrobeItemInputSchema = z.object({
  name: z.string().trim().min(2, 'Item name must be at least 2 characters').max(100),
  category: CategorySchema,
  subcategory: z.string().trim().min(1, 'Subcategory is required').max(60),
  primaryColour: z.string().trim().min(2, 'Primary colour is required').max(40),
  secondaryColours: z.array(z.string().trim().max(40)).max(5).default([]),
  pattern: PatternSchema.default('solid'),
  fit: FitSchema.default('regular'),
  style: StyleDirectionSchema.default('minimal'),
  material: z.string().trim().max(80).optional(),
  seasons: z
    .array(SeasonSchema)
    .min(1, 'Select at least one season')
    .default(['all_season']),
  occasions: z
    .array(OccasionSchema)
    .min(1, 'Select at least one occasion')
    .default(['everyday']),
  formality: FormalitySchema.default('casual'),
  warmth: WarmthSchema.default('medium'),
  brand: z.string().trim().max(60).optional(),
  purchaseDate: z.string().trim().max(20).optional(),
  purchasePrice: z.coerce.number().min(0).max(1_000_000).optional(),
  status: ItemStatusSchema.default('active'),
  notes: z.string().trim().max(500).optional(),
  tags: z.array(z.string().trim().max(30)).max(15).default([]),
});
export type WardrobeItemInput = z.infer<typeof WardrobeItemInputSchema>;

export const AuthSignInSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});
export type AuthSignInInput = z.infer<typeof AuthSignInSchema>;

export const AuthSignUpSchema = AuthSignInSchema.extend({
  displayName: z
    .string()
    .trim()
    .min(2, 'Display name must be at least 2 characters')
    .max(60),
});
export type AuthSignUpInput = z.infer<typeof AuthSignUpSchema>;

export const PasswordResetRequestSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export const PasswordResetConfirmSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must be 128 characters or fewer'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });
export type PasswordResetConfirmInput = z.infer<typeof PasswordResetConfirmSchema>;

export const OnboardingPreferencesSchema = z.object({
  preferredStyles: z.array(StyleDirectionSchema).default([]),
  commonOccasions: z.array(OccasionSchema).default([]),
  stylePresentation: z.string().trim().max(40).optional(),
  locationCity: z.string().trim().max(80).optional(),
  weatherEnabled: z.boolean().default(false),
  imageProcessingConsent: z.boolean().default(false),
});
export type OnboardingPreferences = z.infer<typeof OnboardingPreferencesSchema>;

export const OutfitGenerateRequestSchema = z.object({
  mode: z.enum(['wardrobe_only', 'trend_inspired']).default('wardrobe_only'),
  occasion: OccasionSchema.default('everyday'),
  style: StyleDirectionSchema.default('minimal'),
  count: z.coerce.number().int().min(1).max(6).default(3),
  excludedColours: z.array(z.string().trim().max(40)).default([]),
  excludedCategories: z.array(CategorySchema).default([]),
  excludedItemIds: z.array(z.string().trim()).default([]),
  useWeatherContext: z.boolean().default(false),
});
export type OutfitGenerateRequest = z.infer<typeof OutfitGenerateRequestSchema>;

export const WishlistItemInputSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(100),
  category: CategorySchema,
  suggestedColours: z.array(z.string().trim().max(40)).default([]),
  reason: z.string().trim().min(4, 'Explain why this piece fills a gap').max(400),
  budget: z.coerce.number().min(0).max(1_000_000).optional(),
  preferredShops: z.string().trim().max(150).optional(),
  sourceUrl: z
    .string()
    .trim()
    .url('Enter a valid URL')
    .refine((val) => val.startsWith('https://') || val.startsWith('http://'), {
      message: 'URL must use http or https',
    })
    .optional()
    .or(z.literal('')),
});
export type WishlistItemInput = z.infer<typeof WishlistItemInputSchema>;

export const ProviderIdSchema = z.enum([
  'database',
  'auth',
  'storage',
  'vision',
  'textGeneration',
  'imageEnhancement',
  'inspiration',
  'shopping',
  'weather',
  'email',
]);
export type ProviderId = z.infer<typeof ProviderIdSchema>;

export const ProviderStatusSchema = z.object({
  id: ProviderIdSchema,
  label: z.string(),
  configured: z.boolean(),
  required: z.boolean(),
  mode: z.enum(['active', 'fallback', 'not_configured', 'pending_milestone']),
  summary: z.string(),
  privacyNote: z.string().optional(),
  cardRequired: z.enum(['no', 'yes', 'varies', 'unknown']).optional(),
});
export type ProviderStatus = z.infer<typeof ProviderStatusSchema>;

export const ApiResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    ok: z.literal(true),
    data: dataSchema,
  });

export const ApiErrorSchema = z.object({
  ok: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

export const CATEGORY_LABELS: Record<WardrobeCategory, string> = {
  tops: 'Tops',
  outerwear: 'Outerwear',
  bottoms: 'Bottoms',
  footwear: 'Footwear',
  accessories: 'Accessories',
  traditional: 'Traditional & Occasion',
  custom: 'Custom',
};

export const STATUS_LABELS: Record<ItemStatus, string> = {
  active: 'Active',
  favourite: 'Favourite',
  laundry: 'In Laundry',
  archived: 'Archived',
};

export const OCCASION_LABELS: Record<Occasion, string> = {
  everyday: 'Everyday',
  college: 'College',
  work: 'Work',
  formal: 'Formal',
  party: 'Party',
  date: 'Date',
  travel: 'Travel',
  festive: 'Festive',
  workout: 'Workout',
  custom: 'Custom',
};

export const STYLE_LABELS: Record<StyleDirection, string> = {
  minimal: 'Minimal',
  smart_casual: 'Smart Casual',
  streetwear: 'Streetwear',
  classic: 'Classic',
  formal: 'Formal',
  relaxed: 'Relaxed',
  sporty: 'Sporty',
  experimental: 'Experimental',
  custom: 'Custom',
};

export const SEASON_LABELS: Record<Season, string> = {
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter',
  all_season: 'All Season',
};

export interface ColourSwatch {
  name: string;
  hex: string;
  family: ColourFamilyId;
}

export type ColourFamilyId =
  | 'reds'
  | 'pinks'
  | 'oranges'
  | 'yellows'
  | 'greens'
  | 'blues'
  | 'purples'
  | 'browns'
  | 'neutrals';

export interface ColourFamily {
  id: ColourFamilyId;
  label: string;
  swatches: readonly ColourSwatch[];
}

export const COLOUR_PALETTE_GROUPS: readonly ColourFamily[] = [
  {
    id: 'reds',
    label: 'Reds',
    swatches: [
      { name: 'Crimson', hex: '#A61C2B', family: 'reds' },
      { name: 'Scarlet', hex: '#C72C33', family: 'reds' },
      { name: 'Cherry', hex: '#9E1B32', family: 'reds' },
      { name: 'Rust Red', hex: '#9B3B2E', family: 'reds' },
      { name: 'Burgundy', hex: '#69242F', family: 'reds' },
      { name: 'Wine', hex: '#511E28', family: 'reds' },
    ],
  },
  {
    id: 'pinks',
    label: 'Pinks',
    swatches: [
      { name: 'Blush', hex: '#F2C6CE', family: 'pinks' },
      { name: 'Dusty Pink', hex: '#C48A94', family: 'pinks' },
      { name: 'Rose', hex: '#D97B93', family: 'pinks' },
      { name: 'Coral Pink', hex: '#E57A77', family: 'pinks' },
      { name: 'Hot Pink', hex: '#D93B7A', family: 'pinks' },
      { name: 'Magenta', hex: '#A62C6E', family: 'pinks' },
    ],
  },
  {
    id: 'oranges',
    label: 'Oranges',
    swatches: [
      { name: 'Peach', hex: '#F2B89B', family: 'oranges' },
      { name: 'Apricot', hex: '#E89D72', family: 'oranges' },
      { name: 'Tangerine', hex: '#E06D3B', family: 'oranges' },
      { name: 'Terracotta', hex: '#B85D3B', family: 'oranges' },
      { name: 'Burnt Orange', hex: '#B54B22', family: 'oranges' },
      { name: 'Copper', hex: '#9C4F2F', family: 'oranges' },
    ],
  },
  {
    id: 'yellows',
    label: 'Yellows',
    swatches: [
      { name: 'Butter', hex: '#F5E59D', family: 'yellows' },
      { name: 'Lemon', hex: '#EBD158', family: 'yellows' },
      { name: 'Honey', hex: '#D4A442', family: 'yellows' },
      { name: 'Marigold', hex: '#DE9426', family: 'yellows' },
      { name: 'Mustard', hex: '#C99A2E', family: 'yellows' },
      { name: 'Ochre', hex: '#B8862B', family: 'yellows' },
    ],
  },
  {
    id: 'greens',
    label: 'Greens',
    swatches: [
      { name: 'Mint', hex: '#B8D9C6', family: 'greens' },
      { name: 'Sage', hex: '#94A68E', family: 'greens' },
      { name: 'Olive', hex: '#63684F', family: 'greens' },
      { name: 'Moss', hex: '#4C593F', family: 'greens' },
      { name: 'Emerald', hex: '#1F6F54', family: 'greens' },
      { name: 'Forest', hex: '#2F4A3B', family: 'greens' },
    ],
  },
  {
    id: 'blues',
    label: 'Blues',
    swatches: [
      { name: 'Sky', hex: '#9DC3DE', family: 'blues' },
      { name: 'Powder Blue', hex: '#A9BCCF', family: 'blues' },
      { name: 'Cobalt', hex: '#2553A6', family: 'blues' },
      { name: 'Royal Blue', hex: '#1E3F8A', family: 'blues' },
      { name: 'Indigo', hex: '#3A4E73', family: 'blues' },
      { name: 'Navy', hex: '#233047', family: 'blues' },
    ],
  },
  {
    id: 'purples',
    label: 'Purples',
    swatches: [
      { name: 'Lavender', hex: '#C7B8DB', family: 'purples' },
      { name: 'Lilac', hex: '#B39BC8', family: 'purples' },
      { name: 'Mauve', hex: '#967387', family: 'purples' },
      { name: 'Violet', hex: '#6A3FA0', family: 'purples' },
      { name: 'Plum', hex: '#633B59', family: 'purples' },
      { name: 'Aubergine', hex: '#47263D', family: 'purples' },
    ],
  },
  {
    id: 'browns',
    label: 'Browns',
    swatches: [
      { name: 'Sand', hex: '#D6C6B0', family: 'browns' },
      { name: 'Tan', hex: '#B89572', family: 'browns' },
      { name: 'Camel', hex: '#B0885B', family: 'browns' },
      { name: 'Cognac', hex: '#8F5129', family: 'browns' },
      { name: 'Chocolate', hex: '#543524', family: 'browns' },
      { name: 'Espresso', hex: '#382218', family: 'browns' },
    ],
  },
  {
    id: 'neutrals',
    label: 'Neutrals',
    swatches: [
      { name: 'White', hex: '#FAF9F6', family: 'neutrals' },
      { name: 'Ivory', hex: '#F4F0E6', family: 'neutrals' },
      { name: 'Stone', hex: '#C8BFB2', family: 'neutrals' },
      { name: 'Taupe', hex: '#8F8073', family: 'neutrals' },
      { name: 'Grey', hex: '#7C7D80', family: 'neutrals' },
      { name: 'Charcoal', hex: '#383634', family: 'neutrals' },
      { name: 'Black', hex: '#181615', family: 'neutrals' },
    ],
  },
] as const;

export const COLOR_SWATCHES: readonly ColourSwatch[] = COLOUR_PALETTE_GROUPS.flatMap(
  (group) => group.swatches,
);

const SWATCH_BY_LOWER_NAME = new Map<string, ColourSwatch>(
  COLOR_SWATCHES.map((swatch) => [swatch.name.toLowerCase(), swatch]),
);

const LEGACY_COLOUR_ALIASES: Record<string, string> = {
  obsidian: 'Black',
  'off-white': 'Ivory',
  cream: 'Ivory',
  ecru: 'Ivory',
  beige: 'Sand',
  gray: 'Grey',
  silver: 'Grey',
  brown: 'Chocolate',
  red: 'Crimson',
  pink: 'Rose',
  orange: 'Tangerine',
  yellow: 'Mustard',
  green: 'Forest',
  blue: 'Cobalt',
  purple: 'Plum',
  maroon: 'Burgundy',
  teal: 'Emerald',
  khaki: 'Stone',
};

const HEX_PATTERN = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function normalizeHexColour(input: string): string | null {
  const trimmed = input.trim();
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (!HEX_PATTERN.test(withHash)) return null;
  if (withHash.length === 4) {
    const [, r, g, b] = withHash;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return withHash.toUpperCase();
}

export function isHexColour(input: string): boolean {
  return HEX_PATTERN.test(input.trim());
}

/**
 * Maps any saved colour value (new swatch name, old legacy colour name, or custom hex)
 * onto its closest swatch without losing existing stored garments.
 */
export function resolveColourSwatch(value: string): {
  name: string;
  hex: string;
  family: ColourFamilyId | null;
  isCustom: boolean;
} {
  const trimmed = value.trim();
  if (!trimmed) {
    return { name: 'Ivory', hex: '#F4F0E6', family: 'neutrals', isCustom: false };
  }

  const lower = trimmed.toLowerCase();
  const exact = SWATCH_BY_LOWER_NAME.get(lower);
  if (exact) {
    return { name: exact.name, hex: exact.hex, family: exact.family, isCustom: false };
  }

  const aliasTarget = LEGACY_COLOUR_ALIASES[lower];
  if (aliasTarget) {
    const mapped = SWATCH_BY_LOWER_NAME.get(aliasTarget.toLowerCase());
    if (mapped) {
      return {
        name: mapped.name,
        hex: mapped.hex,
        family: mapped.family,
        isCustom: false,
      };
    }
  }

  if (isHexColour(trimmed)) {
    const hex = normalizeHexColour(trimmed) ?? '#8F8073';
    return { name: 'Custom', hex, family: null, isCustom: true };
  }

  // Unknown legacy free-text colour: keep the user's label intact with a neutral swatch
  return { name: trimmed, hex: '#8F8073', family: null, isCustom: true };
}

/**
 * Returns a clean user-facing label for any stored colour value (no hex codes exposed
 * for named swatches).
 */
export function formatColourLabel(value: string): string {
  return resolveColourSwatch(value).name;
}
