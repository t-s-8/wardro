import type { Occasion, Season, StyleDirection, WardrobeCategory } from './schemas';

export interface EstimatedGarmentAttributes {
  category?: WardrobeCategory;
  subcategory?: string;
  primaryColour?: string;
  secondaryColours?: string[];
  pattern?: string;
  fit?: string;
  style?: StyleDirection;
  materialEstimate?: string;
  seasons?: Season[];
  occasions?: Occasion[];
  confidenceNote: string;
}

export interface VisionProvider {
  readonly name: string;
  readonly isConfigured: boolean;
  analyseGarment(input: {
    imageBytes: ArrayBuffer;
    mimeType: string;
  }): Promise<EstimatedGarmentAttributes>;
}

export interface OutfitRankingCandidate {
  itemIds: string[];
  title: string;
  explanation: string;
  score: number;
}

export interface TextGenerationProvider {
  readonly name: string;
  readonly isConfigured: boolean;
  rankAndExplainOutfits(input: {
    occasion: Occasion;
    style: StyleDirection;
    candidates: OutfitRankingCandidate[];
    wardrobeSummary: Array<{
      id: string;
      name: string;
      category: WardrobeCategory;
      primaryColour: string;
    }>;
  }): Promise<OutfitRankingCandidate[]>;
}

export interface ImageEnhancementProvider {
  readonly name: string;
  readonly isConfigured: boolean;
  readonly preservesExactGarmentDetails: boolean;
  enhanceGarmentImage(input: { imageBytes: ArrayBuffer; mimeType: string }): Promise<{
    imageBytes: ArrayBuffer;
    mimeType: string;
    illustrativeOnly: boolean;
  }>;
}

export type TryOnJobStatus =
  'queued' | 'processing' | 'succeeded' | 'failed' | 'cancelled';

export interface TryOnJobResult {
  jobId: string;
  providerJobId: string;
  status: TryOnJobStatus;
  resultUrl?: string;
  safeErrorCode?: string;
  safeMessage?: string;
}

export interface TryOnProvider {
  readonly name: string;
  readonly isConfigured: boolean;
  readonly supportsCancellation: boolean;
  createTryOnJob(input: {
    personImage: ArrayBuffer;
    personMimeType: string;
    garmentImages: Array<{ bytes: ArrayBuffer; mimeType: string; itemId: string }>;
    garmentMetadata: Array<{ itemId: string; category: WardrobeCategory; name: string }>;
    userId: string;
  }): Promise<TryOnJobResult>;
  getTryOnJob(jobId: string): Promise<TryOnJobResult>;
  cancelTryOnJob?(jobId: string): Promise<TryOnJobResult>;
}

export interface InspirationSourceItem {
  externalId: string;
  sourceName: string;
  sourceUrl: string;
  imageUrl: string;
  attribution: string;
  tags: string[];
}

export interface FashionInspirationProvider {
  readonly name: string;
  readonly isConfigured: boolean;
  searchLooks(query: string, limit: number): Promise<InspirationSourceItem[]>;
}

export interface ShoppingOffer {
  title: string;
  merchant: string;
  price: number;
  currency: string;
  url: string;
}

export interface ShoppingProvider {
  readonly name: string;
  readonly isConfigured: boolean;
  searchProducts(query: string, maxPrice?: number): Promise<ShoppingOffer[]>;
}

export interface WeatherContext {
  city: string;
  temperatureC: number;
  condition: string;
  suggestedSeason: Season;
}

export interface WeatherProvider {
  readonly name: string;
  readonly isConfigured: boolean;
  getCurrentWeather(city: string): Promise<WeatherContext>;
}

export interface StorageProvider {
  readonly name: string;
  putObject(key: string, body: ArrayBuffer, contentType: string): Promise<void>;
  getObject(key: string): Promise<{ body: ArrayBuffer; contentType: string } | null>;
  deleteObject(key: string): Promise<void>;
}
