import type {
  Occasion,
  OutfitGenerateRequest,
  ProviderStatus,
  StyleDirection,
  WardrobeCategory,
  WardrobeItemInput,
  WishlistItemInput,
} from '@shared/schemas';

export class ApiRequestError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiRequestError';
    this.code = code;
    this.status = status;
  }
}

async function fetchJson<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    credentials: 'include',
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body && !(init.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...init?.headers,
    },
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    throw new ApiRequestError(
      'invalid_response',
      'Received an unexpected response from the server.',
      response.status,
    );
  }

  if (
    !response.ok ||
    typeof payload !== 'object' ||
    payload === null ||
    !('ok' in payload) ||
    payload.ok !== true ||
    !('data' in payload)
  ) {
    const errObj = (payload as { error?: { code?: string; message?: string } })?.error;
    throw new ApiRequestError(
      errObj?.code ?? 'request_failed',
      errObj?.message ?? 'Unable to complete the request right now.',
      response.status,
    );
  }

  return payload.data as T;
}

export interface StorageUsageDto {
  usedBytes: number;
  quotaBytes: number;
  objectCount: number;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

export interface UserProfile {
  displayName: string;
  preferredStyles: string[];
  favouriteColours: string[];
  commonOccasions: string[];
  stylePresentation: string | null;
  locationCity: string | null;
  weatherEnabled: boolean;
  budgetPreference: number | null;
  wearTrackingEnabled: boolean;
  aiAnalysisOptIn: boolean;
  onboardingCompleted: boolean;
}

export interface WardrobeItemDto {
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
  material: string | null;
  seasons: string[];
  occasions: string[];
  formality: string;
  warmth: string;
  brand: string | null;
  purchasePrice: number | null;
  purchaseDate: string | null;
  status: string;
  notes: string | null;
  tags: string[];
  originalObjectKey: string | null;
  enhancedObjectKey: string | null;
  originalImageUrl: string | null;
  enhancedImageUrl: string | null;
  enhancementAccepted: boolean;
  enhancementIsIllustrative: boolean;
  aiAttributes: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface GeneratedOutfitDto {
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

export interface SavedOutfitDto {
  id: string;
  title: string;
  occasion: string;
  style: string;
  explanation: string;
  source: string;
  isFavourite: boolean;
  rating: number | null;
  disliked: boolean;
  missingSuggestions: Array<{ category: string; suggestion: string; reason: string }>;
  createdAt: string;
  items: Array<{
    id: string;
    name: string;
    category: string;
    primaryColour: string;
    imageUrl: string | null;
  }>;
}

export interface TryOnJobDto {
  id: string;
  provider: string;
  status: string;
  personImageObjectKey: string | null;
  resultImageUrl: string | null;
  selectedItemIds: string[];
  safeErrorCode: string | null;
  safeErrorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface InsightsReportDto {
  totalActiveItems: number;
  categoryCounts: Record<string, number>;
  colourCounts: Record<string, number>;
  occasionCounts: Record<string, number>;
  gaps: Array<{
    id: string;
    kind: string;
    title: string;
    category?: string;
    reason: string;
    estimatedNewCombinations: number;
    compatibleItemIds: string[];
    priority: 'high' | 'medium' | 'low';
  }>;
}

export interface InspirationItemDto {
  id: string;
  title: string;
  sourceName: string;
  sourceUrl: string;
  attribution: string;
  attributes: Record<string, unknown>;
  isSaved: boolean;
  createdAt: string;
}

export interface WishlistItemDto {
  id: string;
  title: string;
  category: string;
  suggestedColours: string[];
  reason: string;
  budget: number | null;
  preferredShops: string | null;
  status: 'saved' | 'dismissed' | 'purchased';
  sourceUrl: string | null;
  createdAt: string;
}

export interface PlannerEntryDto {
  id: string;
  plannedDate: string;
  occasion: string;
  notes: string | null;
  worn: boolean;
  outfitId: string | null;
  outfitTitle: string | null;
}

export interface WearHistoryDto {
  id: string;
  outfitId: string | null;
  wornOn: string;
  notes: string | null;
  createdAt: string;
}

export interface HealthData {
  service: string;
  version: string;
  milestone: number;
  status: string;
  databaseBound: boolean;
  storageMode: string;
  timestamp: string;
}

export interface ProvidersStatusData {
  providers: ProviderStatus[];
}

export const api = {
  health: () => fetchJson<HealthData>('/api/v1/health'),
  providersStatus: () => fetchJson<ProvidersStatusData>('/api/v1/providers/status'),

  // Better Auth endpoints
  async signUp(input: { name: string; email: string; password: string }) {
    const res = await fetch('/api/auth/sign-up/email', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = (await res.json().catch(() => ({}))) as {
      message?: string;
      user?: SessionUser;
    };
    if (!res.ok) {
      throw new ApiRequestError(
        'auth_error',
        data.message ?? 'Unable to create account. Try a different email.',
        res.status,
      );
    }
    return data;
  },

  async signIn(input: { email: string; password: string }) {
    const res = await fetch('/api/auth/sign-in/email', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = (await res.json().catch(() => ({}))) as {
      message?: string;
      user?: SessionUser;
    };
    if (!res.ok) {
      throw new ApiRequestError(
        'auth_error',
        data.message ?? 'Invalid email or password.',
        res.status,
      );
    }
    return data;
  },

  async signOut() {
    await fetch('/api/auth/sign-out', {
      method: 'POST',
      credentials: 'include',
    });
  },

  async requestPasswordReset(email: string) {
    const res = await fetch('/api/auth/request-password-reset', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        redirectTo: `${window.location.origin}/auth?mode=signin`,
      }),
    });
    if (!res.ok) {
      throw new ApiRequestError(
        'reset_unavailable',
        'Password recovery is not enabled on this server.',
        res.status,
      );
    }
  },

  // Profile & account controls
  me: () =>
    fetchJson<{
      user: SessionUser | null;
      profile: UserProfile | null;
      storageUsage: StorageUsageDto | null;
    }>('/api/v1/me'),
  updateProfile: (patch: Partial<UserProfile> & { imageProcessingConsent?: boolean }) =>
    fetchJson<{ updated: boolean }>('/api/v1/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  exportData: () => fetchJson<Record<string, unknown>>('/api/v1/me/export'),
  deleteAccount: () =>
    fetchJson<{ deleted: boolean }>('/api/v1/me', { method: 'DELETE' }),

  // Media upload (D1 chunked private storage, no card required)
  async uploadMedia(
    file: Blob,
    filename: string,
    purpose: 'garment_original' | 'garment_enhanced' | 'try_on_person' | 'inspiration',
  ) {
    const form = new FormData();
    form.append('file', file, filename);
    form.append('purpose', purpose);
    return fetchJson<{
      objectKey: string;
      url: string;
      contentType: string;
      byteSize: number;
    }>('/api/v1/media', {
      method: 'POST',
      body: form,
    });
  },

  // Wardrobe CRUD
  listWardrobe: (params?: {
    q?: string;
    category?: string;
    status?: string;
    sort?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.category && params.category !== 'all')
      qs.set('category', params.category);
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.sort) qs.set('sort', params.sort);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return fetchJson<{ items: WardrobeItemDto[] }>(`/api/v1/wardrobe${suffix}`);
  },
  getWardrobeItem: (id: string) =>
    fetchJson<{ item: WardrobeItemDto }>(`/api/v1/wardrobe/${encodeURIComponent(id)}`),
  createWardrobeItem: (
    payload: WardrobeItemInput & {
      originalObjectKey?: string | null;
      enhancedObjectKey?: string | null;
      enhancementAccepted?: boolean;
    },
  ) =>
    fetchJson<{ item: WardrobeItemDto }>('/api/v1/wardrobe', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateWardrobeItem: (
    id: string,
    patch: Partial<WardrobeItemInput> & {
      enhancedObjectKey?: string | null;
      enhancementAccepted?: boolean;
    },
  ) =>
    fetchJson<{ item: WardrobeItemDto }>(`/api/v1/wardrobe/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteWardrobeItem: (id: string) =>
    fetchJson<{ deletedId: string }>(`/api/v1/wardrobe/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  analyseWardrobeItem: (id: string) =>
    fetchJson<{ suggestions: Record<string, unknown> }>(
      `/api/v1/wardrobe/${encodeURIComponent(id)}/analyse`,
      { method: 'POST' },
    ),

  // Outfits
  generateOutfits: (req: OutfitGenerateRequest) =>
    fetchJson<{
      engine: 'deterministic' | 'gemini_ranked';
      outfits: GeneratedOutfitDto[];
      totalWardrobeItems: number;
    }>('/api/v1/outfits/generate', {
      method: 'POST',
      body: JSON.stringify(req),
    }),
  listOutfits: () => fetchJson<{ outfits: SavedOutfitDto[] }>('/api/v1/outfits'),
  getOutfit: (id: string) =>
    fetchJson<{ outfit: SavedOutfitDto }>(`/api/v1/outfits/${encodeURIComponent(id)}`),
  saveOutfit: (payload: {
    title: string;
    occasion: string;
    style: string;
    explanation: string;
    source: 'wardrobe_only' | 'trend_inspired' | 'manual';
    itemIds: string[];
    missingSuggestions?: Array<{ category: string; suggestion: string; reason: string }>;
  }) =>
    fetchJson<{ id: string; title: string }>('/api/v1/outfits', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateOutfit: (
    id: string,
    patch: { isFavourite?: boolean; rating?: number | null; disliked?: boolean },
  ) =>
    fetchJson<{ id: string }>(`/api/v1/outfits/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteOutfit: (id: string) =>
    fetchJson<{ deletedId: string }>(`/api/v1/outfits/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Virtual Try-On
  listTryOnJobs: () => fetchJson<{ jobs: TryOnJobDto[] }>('/api/v1/try-on'),
  createTryOnJob: (payload: {
    personImageObjectKey: string;
    selectedItemIds: string[];
    consentGranted: true;
  }) =>
    fetchJson<{ jobId: string; status: string }>('/api/v1/try-on', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteTryOnJob: (jobId: string) =>
    fetchJson<{ deletedId: string }>(`/api/v1/try-on/${encodeURIComponent(jobId)}`, {
      method: 'DELETE',
    }),

  // Insights
  insightsGaps: () => fetchJson<{ report: InsightsReportDto }>('/api/v1/insights/gaps'),

  // Inspiration
  listInspiration: () =>
    fetchJson<{ items: InspirationItemDto[] }>('/api/v1/inspiration'),
  createInspiration: (payload: {
    title: string;
    sourceName?: string;
    sourceUrl: string;
    attribution: string;
    tags?: string[];
  }) =>
    fetchJson<{ id: string }>('/api/v1/inspiration', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteInspiration: (id: string) =>
    fetchJson<{ deletedId: string }>(`/api/v1/inspiration/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Wishlist
  listWishlist: () => fetchJson<{ items: WishlistItemDto[] }>('/api/v1/wishlist'),
  createWishlist: (payload: WishlistItemInput) =>
    fetchJson<{ id: string }>('/api/v1/wishlist', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateWishlistStatus: (id: string, status: 'saved' | 'dismissed' | 'purchased') =>
    fetchJson<{ id: string; status: string }>(
      `/api/v1/wishlist/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
    ),
  deleteWishlist: (id: string) =>
    fetchJson<{ deletedId: string }>(`/api/v1/wishlist/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Planner & Wear history
  getPlanner: () =>
    fetchJson<{ entries: PlannerEntryDto[]; history: WearHistoryDto[] }>(
      '/api/v1/planner',
    ),
  createPlannerEntry: (payload: {
    plannedDate: string;
    outfitId?: string | null;
    occasion?: string;
    notes?: string;
  }) =>
    fetchJson<{ id: string }>('/api/v1/planner', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  markPlannerWorn: (id: string) =>
    fetchJson<{ id: string; worn: boolean }>(
      `/api/v1/planner/${encodeURIComponent(id)}/worn`,
      { method: 'PATCH' },
    ),
  deletePlannerEntry: (id: string) =>
    fetchJson<{ deletedId: string }>(`/api/v1/planner/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
