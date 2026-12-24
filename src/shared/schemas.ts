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

export const COLOR_SWATCHES = [
  { name: 'Ivory', hex: '#F4F0E6' },
  { name: 'Stone', hex: '#C8BFB2' },
  { name: 'Sand', hex: '#D6C6B0' },
  { name: 'Camel', hex: '#B5906A' },
  { name: 'Taupe', hex: '#8F8073' },
  { name: 'Olive', hex: '#63684F' },
  { name: 'Forest', hex: '#384D3F' },
  { name: 'Navy', hex: '#283448' },
  { name: 'Charcoal', hex: '#383634' },
  { name: 'Obsidian', hex: '#181615' },
  { name: 'Burgundy', hex: '#693439' },
  { name: 'Indigo', hex: '#3E5170' },
] as const;
