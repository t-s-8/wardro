import type {
  EstimatedGarmentAttributes,
  OutfitRankingCandidate,
  TextGenerationProvider,
  VisionProvider,
} from '@shared/providers';
import type { Occasion, StyleDirection, WardrobeCategory } from '@shared/schemas';
import { arrayBufferToBase64 } from './security';

const DEFAULT_MODEL = 'gemini-2.5-flash';

/**
 * Optional Gemini Vision adapter (server-side only).
 * Used strictly for opt-in garment photos — NEVER personal try-on photos.
 */
export class GeminiVisionProvider implements VisionProvider {
  readonly name = 'google-gemini';
  private readonly apiKey: string;
  private readonly model: string;

  constructor(apiKey?: string, model?: string) {
    this.apiKey = (apiKey ?? '').trim();
    this.model = (model ?? DEFAULT_MODEL).trim() || DEFAULT_MODEL;
  }

  get isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  async analyseGarment(input: {
    imageBytes: ArrayBuffer;
    mimeType: string;
  }): Promise<EstimatedGarmentAttributes> {
    if (!this.isConfigured) {
      throw new Error('GEMINI_API_KEY is not configured.');
    }

    const base64 = arrayBufferToBase64(new Uint8Array(input.imageBytes));
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent?key=${encodeURIComponent(this.apiKey)}`;

    const prompt =
      'Inspect this single clothing garment photo. Return ONLY a JSON object with keys: category (tops|outerwear|bottoms|footwear|accessories|traditional|custom), subcategory (string), primaryColour (string), pattern (solid|striped|checked|printed|textured|floral|other), fit (slim|tailored|regular|relaxed|oversized|unknown), style (minimal|smart_casual|streetwear|classic|formal|relaxed|sporty|experimental), materialEstimate (optional string, only if visibly plausible), seasons (array of spring|summer|autumn|winter|all_season), occasions (array of everyday|college|work|formal|party|date|travel|festive|workout), confidenceNote (short honest caveat). Do not guess brands.';

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: input.mimeType,
                  data: base64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
      const code = res.status === 429 ? 'quota_exceeded' : 'provider_error';
      throw new Error(`gemini_${code}:${res.status}`);
    }

    const payload = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('gemini_empty_response');
    }

    const parsed = JSON.parse(rawText) as Partial<EstimatedGarmentAttributes>;
    return {
      category: parsed.category,
      subcategory: parsed.subcategory,
      primaryColour: parsed.primaryColour,
      pattern: parsed.pattern,
      fit: parsed.fit,
      style: parsed.style,
      materialEstimate: parsed.materialEstimate,
      seasons: parsed.seasons,
      occasions: parsed.occasions,
      confidenceNote:
        parsed.confidenceNote ??
        'AI-estimated suggestion — please review and confirm before saving.',
    };
  }
}

export class GeminiTextProvider implements TextGenerationProvider {
  readonly name = 'google-gemini';
  private readonly apiKey: string;
  private readonly model: string;

  constructor(apiKey?: string, model?: string) {
    this.apiKey = (apiKey ?? '').trim();
    this.model = (model ?? DEFAULT_MODEL).trim() || DEFAULT_MODEL;
  }

  get isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  async rankAndExplainOutfits(input: {
    occasion: Occasion;
    style: StyleDirection;
    candidates: OutfitRankingCandidate[];
    wardrobeSummary: Array<{
      id: string;
      name: string;
      category: WardrobeCategory;
      primaryColour: string;
    }>;
  }): Promise<OutfitRankingCandidate[]> {
    if (!this.isConfigured || input.candidates.length === 0) {
      return input.candidates;
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
    const prompt = `You are a restrained editorial stylist. Re-rank and concisely explain these outfit candidates for occasion="${input.occasion}" and style="${input.style}". STRICT RULE: NEVER invent or alter any itemIds. Return ONLY a JSON array of objects with exact keys: itemIds (copy verbatim), title, explanation, score (1-100).\nCandidates: ${JSON.stringify(input.candidates)}\nWardrobe reference: ${JSON.stringify(input.wardrobeSummary)}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.3,
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
      throw new Error(`gemini_text_error:${res.status}`);
    }

    const payload = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return input.candidates;

    const parsed = JSON.parse(rawText) as OutfitRankingCandidate[];
    if (!Array.isArray(parsed)) return input.candidates;
    return parsed;
  }
}
