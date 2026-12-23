import type { D1Database, D1PreparedStatement } from '@cloudflare/workers-types';
import type { Context } from 'hono';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  OutfitGenerateRequestSchema,
  WishlistItemInputSchema,
  type Occasion,
  type StyleDirection,
} from '@shared/schemas';
import type { WorkerContext } from '../lib/env';
import { checkRateLimit, createId, isSafeHttpUrl, safeJsonParse } from '../lib/security';
import {
  generateDeterministicOutfits,
  validateOwnedItemIds,
  type WardrobeItemRecord,
} from '../lib/outfit-engine';
import { analyzeWardrobeGaps } from '../lib/gap-engine';
import { GeminiTextProvider } from '../lib/gemini';
import {
  checkUserStorageQuota,
  D1ChunkedStorageProvider,
  generateSafeMediaKey,
} from '../lib/storage';
import { dispatchTryOnRequest, isTryOnProviderConfigured } from '../lib/try-on';

function requireUserAndDb(c: Context<WorkerContext>) {
  const user = c.get('user');
  if (!user) {
    return {
      error: c.json(
        {
          ok: false,
          error: { code: 'unauthorized', message: 'Please sign in to continue.' },
        },
        401,
      ),
    };
  }
  if (!c.env.DB) {
    return {
      error: c.json(
        {
          ok: false,
          error: {
            code: 'db_unavailable',
            message: 'Database binding is not configured.',
          },
        },
        503,
      ),
    };
  }
  return { user, db: c.env.DB };
}

async function fetchUserWardrobeRecords(
  db: D1Database,
  userId: string,
): Promise<WardrobeItemRecord[]> {
  const rows = await db
    .prepare(
      `SELECT id, user_id, name, category, subcategory, primary_colour, secondary_colours_json,
              pattern, fit, style, material, seasons_json, occasions_json, formality, warmth,
              status, original_object_key, enhanced_object_key
       FROM wardrobe_items WHERE user_id = ?`,
    )
    .bind(userId)
    .all<{
      id: string;
      user_id: string;
      name: string;
      category: string;
      subcategory: string;
      primary_colour: string;
      secondary_colours_json: string;
      pattern: string;
      fit: string;
      style: string;
      material: string | null;
      seasons_json: string;
      occasions_json: string;
      formality: string;
      warmth: string;
      status: string;
      original_object_key: string | null;
      enhanced_object_key: string | null;
    }>();

  return rows.results.map((r) => ({
    id: r.id,
    userId: r.user_id,
    name: r.name,
    category: r.category as WardrobeItemRecord['category'],
    subcategory: r.subcategory,
    primaryColour: r.primary_colour,
    secondaryColours: safeJsonParse<string[]>(r.secondary_colours_json, []),
    pattern: r.pattern,
    fit: r.fit,
    style: r.style as StyleDirection,
    material: r.material,
    seasons: safeJsonParse<WardrobeItemRecord['seasons']>(r.seasons_json, ['all_season']),
    occasions: safeJsonParse<Occasion[]>(r.occasions_json, ['everyday']),
    formality: r.formality as WardrobeItemRecord['formality'],
    warmth: r.warmth,
    status: r.status,
    originalObjectKey: r.original_object_key,
    enhancedObjectKey: r.enhanced_object_key,
  }));
}

export const featureRoutes = new Hono<WorkerContext>();

// ---------------------------------------------------------------------------
// Outfits
// ---------------------------------------------------------------------------
featureRoutes.post('/outfits/generate', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  const rawBody = await c.req.json().catch(() => null);
  const parsed = OutfitGenerateRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'validation_error',
          message: parsed.error.issues[0]?.message ?? 'Invalid outfit request.',
        },
      },
      400,
    );
  }

  const items = await fetchUserWardrobeRecords(db, user.id);
  const ownedIds = new Set(items.map((i) => i.id));

  // Fetch recent wear history to reduce repetitive outfits
  const recentWear = await db
    .prepare(
      'SELECT item_ids_json FROM wear_history WHERE user_id = ? ORDER BY worn_on DESC LIMIT 10',
    )
    .bind(user.id)
    .all<{ item_ids_json: string }>();
  const recentlyWornItemIds = recentWear.results.flatMap((r) =>
    safeJsonParse<string[]>(r.item_ids_json, []),
  );

  const baseline = generateDeterministicOutfits({
    items,
    mode: parsed.data.mode,
    occasion: parsed.data.occasion,
    style: parsed.data.style,
    count: parsed.data.count,
    excludedColours: parsed.data.excludedColours,
    excludedCategories: parsed.data.excludedCategories,
    excludedItemIds: parsed.data.excludedItemIds,
    recentlyWornItemIds,
  });

  let engineUsed: 'deterministic' | 'gemini_ranked' = 'deterministic';
  let finalSuggestions = baseline;

  const textProvider = new GeminiTextProvider(c.env.GEMINI_API_KEY, c.env.GEMINI_MODEL);
  if (textProvider.isConfigured && baseline.length > 0) {
    const rl = await checkRateLimit(db, `ai:${user.id}`, 10, 60);
    if (rl.allowed) {
      try {
        const ranked = await textProvider.rankAndExplainOutfits({
          occasion: parsed.data.occasion,
          style: parsed.data.style,
          candidates: baseline.map((b) => ({
            itemIds: b.itemIds,
            title: b.title,
            explanation: b.explanation,
            score: b.score,
          })),
          wardrobeSummary: items.map((i) => ({
            id: i.id,
            name: i.name,
            category: i.category,
            primaryColour: i.primaryColour,
          })),
        });

        // Strict ownership check: reject any AI output containing unknown/foreign IDs
        const validated = ranked.filter(
          (r) => validateOwnedItemIds(r.itemIds, ownedIds).valid,
        );
        if (validated.length > 0) {
          finalSuggestions = validated.map((r) => {
            const matchedItems = r.itemIds
              .map((id) => items.find((i) => i.id === id))
              .filter((x): x is WardrobeItemRecord => Boolean(x));
            return {
              title: r.title,
              occasion: parsed.data.occasion,
              style: parsed.data.style,
              source: parsed.data.mode,
              itemIds: matchedItems.map((i) => i.id),
              items: matchedItems.map((i) => ({
                id: i.id,
                name: i.name,
                category: i.category,
                role: i.category,
                primaryColour: i.primaryColour,
                originalObjectKey: i.originalObjectKey,
                enhancedObjectKey: i.enhancedObjectKey,
              })),
              missingSuggestions: [],
              explanation: r.explanation,
              score: Math.max(1, Math.min(100, Math.round(r.score))),
            };
          });
          engineUsed = 'gemini_ranked';
        }
      } catch {
        // Gracefully fall back to deterministic engine on AI error/quota exhaustion
        engineUsed = 'deterministic';
      }
    }
  }

  return c.json({
    ok: true,
    data: {
      engine: engineUsed,
      outfits: finalSuggestions,
      totalWardrobeItems: items.length,
    },
  });
});

const SaveOutfitSchema = z.object({
  title: z.string().trim().min(2).max(100),
  occasion: z.string().trim().min(1).max(40),
  style: z.string().trim().min(1).max(40),
  explanation: z.string().trim().max(600).default(''),
  source: z.enum(['wardrobe_only', 'trend_inspired', 'manual']).default('wardrobe_only'),
  itemIds: z.array(z.string().trim().min(1)).min(1).max(12),
  missingSuggestions: z
    .array(
      z.object({
        category: z.string(),
        suggestion: z.string(),
        reason: z.string(),
      }),
    )
    .default([]),
});

featureRoutes.post('/outfits', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  const rawBody = await c.req.json().catch(() => null);
  const parsed = SaveOutfitSchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      {
        ok: false,
        error: { code: 'validation_error', message: 'Invalid outfit payload.' },
      },
      400,
    );
  }

  const ownedRows = await db
    .prepare('SELECT id FROM wardrobe_items WHERE user_id = ?')
    .bind(user.id)
    .all<{ id: string }>();
  const ownedIds = new Set(ownedRows.results.map((r) => r.id));
  const check = validateOwnedItemIds(parsed.data.itemIds, ownedIds);
  if (!check.valid) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'invalid_item_ownership',
          message: 'One or more garments do not belong to your wardrobe.',
        },
      },
      403,
    );
  }

  const id = createId('out');
  const now = new Date().toISOString();
  const stmts: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO outfits (id, user_id, title, occasion, style, explanation, source, missing_items_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        user.id,
        parsed.data.title,
        parsed.data.occasion,
        parsed.data.style,
        parsed.data.explanation,
        parsed.data.source,
        JSON.stringify(parsed.data.missingSuggestions),
        now,
        now,
      ),
  ];

  parsed.data.itemIds.forEach((itemId, idx) => {
    stmts.push(
      db
        .prepare(
          'INSERT INTO outfit_items (outfit_id, wardrobe_item_id, position, role) VALUES (?, ?, ?, ?)',
        )
        .bind(id, itemId, idx, 'piece'),
    );
  });

  await db.batch(stmts);
  return c.json({ ok: true, data: { id, title: parsed.data.title } }, 201);
});

featureRoutes.get('/outfits', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  const outfits = await db
    .prepare('SELECT * FROM outfits WHERE user_id = ? ORDER BY created_at DESC LIMIT 100')
    .bind(user.id)
    .all<{
      id: string;
      title: string;
      occasion: string;
      style: string;
      explanation: string;
      source: string;
      is_favourite: number;
      rating: number | null;
      disliked: number;
      missing_items_json: string;
      created_at: string;
    }>();

  const itemLinks = await db
    .prepare(
      `SELECT oi.outfit_id, wi.id, wi.name, wi.category, wi.primary_colour, wi.original_object_key, wi.enhanced_object_key
       FROM outfit_items oi
       JOIN outfits o ON o.id = oi.outfit_id
       JOIN wardrobe_items wi ON wi.id = oi.wardrobe_item_id
       WHERE o.user_id = ? AND wi.user_id = ?
       ORDER BY oi.position ASC`,
    )
    .bind(user.id, user.id)
    .all<{
      outfit_id: string;
      id: string;
      name: string;
      category: string;
      primary_colour: string;
      original_object_key: string | null;
      enhanced_object_key: string | null;
    }>();

  return c.json({
    ok: true,
    data: {
      outfits: outfits.results.map((o) => ({
        id: o.id,
        title: o.title,
        occasion: o.occasion,
        style: o.style,
        explanation: o.explanation,
        source: o.source,
        isFavourite: Boolean(o.is_favourite),
        rating: o.rating,
        disliked: Boolean(o.disliked),
        missingSuggestions: safeJsonParse(o.missing_items_json, []),
        createdAt: o.created_at,
        items: itemLinks.results
          .filter((li) => li.outfit_id === o.id)
          .map((li) => ({
            id: li.id,
            name: li.name,
            category: li.category,
            primaryColour: li.primary_colour,
            imageUrl: li.enhanced_object_key
              ? `/api/v1/media/${encodeURIComponent(li.enhanced_object_key)}`
              : li.original_object_key
                ? `/api/v1/media/${encodeURIComponent(li.original_object_key)}`
                : null,
          })),
      })),
    },
  });
});

featureRoutes.get('/outfits/:id', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;
  const id = c.req.param('id');

  const o = await db
    .prepare('SELECT * FROM outfits WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .first<{
      id: string;
      title: string;
      occasion: string;
      style: string;
      explanation: string;
      source: string;
      is_favourite: number;
      rating: number | null;
      disliked: number;
      missing_items_json: string;
      created_at: string;
    }>();
  if (!o) {
    return c.json(
      { ok: false, error: { code: 'not_found', message: 'Outfit not found.' } },
      404,
    );
  }

  const itemLinks = await db
    .prepare(
      `SELECT wi.id, wi.name, wi.category, wi.primary_colour, wi.original_object_key, wi.enhanced_object_key
       FROM outfit_items oi
       JOIN wardrobe_items wi ON wi.id = oi.wardrobe_item_id
       WHERE oi.outfit_id = ? AND wi.user_id = ?
       ORDER BY oi.position ASC`,
    )
    .bind(id, user.id)
    .all<{
      id: string;
      name: string;
      category: string;
      primary_colour: string;
      original_object_key: string | null;
      enhanced_object_key: string | null;
    }>();

  return c.json({
    ok: true,
    data: {
      outfit: {
        id: o.id,
        title: o.title,
        occasion: o.occasion,
        style: o.style,
        explanation: o.explanation,
        source: o.source,
        isFavourite: Boolean(o.is_favourite),
        rating: o.rating,
        disliked: Boolean(o.disliked),
        missingSuggestions: safeJsonParse(o.missing_items_json, []),
        createdAt: o.created_at,
        items: itemLinks.results.map((li) => ({
          id: li.id,
          name: li.name,
          category: li.category,
          primaryColour: li.primary_colour,
          imageUrl: li.enhanced_object_key
            ? `/api/v1/media/${encodeURIComponent(li.enhanced_object_key)}`
            : li.original_object_key
              ? `/api/v1/media/${encodeURIComponent(li.original_object_key)}`
              : null,
        })),
      },
    },
  });
});

featureRoutes.patch('/outfits/:id', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;
  const id = c.req.param('id');

  const body = (await c.req.json().catch(() => ({}))) as {
    isFavourite?: boolean;
    rating?: number | null;
    disliked?: boolean;
  };
  const existing = await db
    .prepare(
      'SELECT id, is_favourite, rating, disliked FROM outfits WHERE id = ? AND user_id = ?',
    )
    .bind(id, user.id)
    .first<{
      id: string;
      is_favourite: number;
      rating: number | null;
      disliked: number;
    }>();

  if (!existing) {
    return c.json(
      { ok: false, error: { code: 'not_found', message: 'Outfit not found.' } },
      404,
    );
  }

  const nextRating =
    body.rating === undefined
      ? existing.rating
      : body.rating === null
        ? null
        : Math.max(1, Math.min(5, Math.round(body.rating)));

  await db
    .prepare(
      'UPDATE outfits SET is_favourite = ?, rating = ?, disliked = ?, updated_at = ? WHERE id = ? AND user_id = ?',
    )
    .bind(
      body.isFavourite !== undefined ? (body.isFavourite ? 1 : 0) : existing.is_favourite,
      nextRating,
      body.disliked !== undefined ? (body.disliked ? 1 : 0) : existing.disliked,
      new Date().toISOString(),
      id,
      user.id,
    )
    .run();

  return c.json({ ok: true, data: { id } });
});

featureRoutes.delete('/outfits/:id', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;
  const res = await db
    .prepare('DELETE FROM outfits WHERE id = ? AND user_id = ?')
    .bind(c.req.param('id'), user.id)
    .run();
  if ((res.meta?.changes ?? 0) === 0) {
    return c.json(
      { ok: false, error: { code: 'not_found', message: 'Outfit not found.' } },
      404,
    );
  }
  return c.json({ ok: true, data: { deletedId: c.req.param('id') } });
});

// ---------------------------------------------------------------------------
// Virtual Try-On (Consent-first, truthful provider_not_configured)
// ---------------------------------------------------------------------------
const TryOnRequestSchema = z.object({
  personImageObjectKey: z.string().trim().min(1).max(120),
  selectedItemIds: z.array(z.string().trim().min(1)).min(1).max(6),
  consentGranted: z.literal(true),
});

featureRoutes.get('/try-on', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  const jobs = await db
    .prepare(
      'SELECT id, provider, status, person_image_object_key, result_object_key, selected_item_ids_json, safe_error_code, safe_error_message, created_at, completed_at FROM try_on_jobs WHERE user_id = ? ORDER BY created_at DESC LIMIT 30',
    )
    .bind(user.id)
    .all<{
      id: string;
      provider: string;
      status: string;
      person_image_object_key: string | null;
      result_object_key: string | null;
      selected_item_ids_json: string;
      safe_error_code: string | null;
      safe_error_message: string | null;
      created_at: string;
      completed_at: string | null;
    }>();

  return c.json({
    ok: true,
    data: {
      jobs: jobs.results.map((j) => ({
        id: j.id,
        provider: j.provider,
        status: j.status,
        personImageObjectKey: j.person_image_object_key,
        resultImageUrl: j.result_object_key
          ? `/api/v1/media/${encodeURIComponent(j.result_object_key)}`
          : null,
        selectedItemIds: safeJsonParse<string[]>(j.selected_item_ids_json, []),
        safeErrorCode: j.safe_error_code,
        safeErrorMessage: j.safe_error_message,
        createdAt: j.created_at,
        completedAt: j.completed_at,
      })),
    },
  });
});

featureRoutes.post('/try-on', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  const rawBody = await c.req.json().catch(() => null);
  const parsed = TryOnRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'validation_error',
          message:
            'Explicit consent, a reference photo, and at least one wardrobe garment are required.',
        },
      },
      400,
    );
  }

  const rl = await checkRateLimit(db, `tryon:${user.id}`, 5, 60);
  if (!rl.allowed) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'rate_limited',
          message: 'Too many try-on attempts. Please wait a minute.',
        },
      },
      429,
    );
  }

  // Verify person photo belongs to user
  const ownedPhoto = await db
    .prepare('SELECT object_key FROM media_objects WHERE object_key = ? AND user_id = ?')
    .bind(parsed.data.personImageObjectKey, user.id)
    .first();
  if (!ownedPhoto) {
    return c.json(
      {
        ok: false,
        error: { code: 'invalid_media_key', message: 'Reference photo not found.' },
      },
      403,
    );
  }

  // Verify selected garments belong to user
  const ownedItems = await db
    .prepare('SELECT id FROM wardrobe_items WHERE user_id = ?')
    .bind(user.id)
    .all<{ id: string }>();
  const ownership = validateOwnedItemIds(
    parsed.data.selectedItemIds,
    new Set(ownedItems.results.map((r) => r.id)),
  );
  if (!ownership.valid) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'invalid_item_ownership',
          message: 'Selected garments must belong to your wardrobe.',
        },
      },
      403,
    );
  }

  const consentId = createId('cns');
  const jobId = createId('try');
  const now = new Date().toISOString();
  const hasProvider = isTryOnProviderConfigured(c.env);

  await db
    .prepare(
      'INSERT INTO user_consents (id, user_id, consent_type, version, granted_at) VALUES (?, ?, ?, ?, ?)',
    )
    .bind(consentId, user.id, 'virtual_try_on_processing', '1.0', now)
    .run();

  if (!hasProvider) {
    // Truthfully record failed status with provider_not_configured — NEVER fake a preview!
    await db
      .prepare(
        `INSERT INTO try_on_jobs (
          id, user_id, provider, status, person_image_object_key,
          selected_item_ids_json, consent_id, safe_error_code, safe_error_message,
          created_at, completed_at
        ) VALUES (?, ?, ?, 'failed', ?, ?, ?, 'provider_not_configured', ?, ?, ?)`,
      )
      .bind(
        jobId,
        user.id,
        'none',
        parsed.data.personImageObjectKey,
        JSON.stringify(parsed.data.selectedItemIds),
        consentId,
        'No virtual try-on provider is currently configured. WARDRO never displays fabricated try-on images.',
        now,
        now,
      )
      .run();

    return c.json(
      {
        ok: false,
        error: {
          code: 'provider_not_configured',
          message:
            'Consent and inputs verified, but no real virtual try-on provider is configured yet. No fake result was generated.',
        },
      },
      503,
    );
  }

  const providerName = c.env.TRY_ON_PROVIDER?.trim() || 'custom-http';
  await db
    .prepare(
      `INSERT INTO try_on_jobs (
        id, user_id, provider, status, person_image_object_key,
        selected_item_ids_json, consent_id, created_at
      ) VALUES (?, ?, ?, 'processing', ?, ?, ?, ?)`,
    )
    .bind(
      jobId,
      user.id,
      providerName,
      parsed.data.personImageObjectKey,
      JSON.stringify(parsed.data.selectedItemIds),
      consentId,
      now,
    )
    .run();

  const personStorage = new D1ChunkedStorageProvider(db, user.id, 'try_on_person');
  const personObj = await personStorage.getObject(parsed.data.personImageObjectKey);
  if (!personObj) {
    const failedAt = new Date().toISOString();
    await db
      .prepare(
        'UPDATE try_on_jobs SET status = ?, safe_error_code = ?, safe_error_message = ?, completed_at = ? WHERE id = ? AND user_id = ?',
      )
      .bind(
        'failed',
        'person_image_missing',
        'Uploaded reference photograph could not be read.',
        failedAt,
        jobId,
        user.id,
      )
      .run();
    return c.json(
      {
        ok: false,
        error: {
          code: 'person_image_missing',
          message: 'Uploaded reference photograph could not be read.',
        },
      },
      404,
    );
  }

  const garmentStorage = new D1ChunkedStorageProvider(db, user.id, 'garment_original');
  const garmentImages: Array<{
    itemId: string;
    name: string;
    bytes: Uint8Array;
    mimeType: string;
  }> = [];

  for (const itemId of parsed.data.selectedItemIds) {
    const row = await db
      .prepare(
        'SELECT id, name, original_object_key, enhanced_object_key FROM wardrobe_items WHERE id = ? AND user_id = ?',
      )
      .bind(itemId, user.id)
      .first<{
        id: string;
        name: string;
        original_object_key: string | null;
        enhanced_object_key: string | null;
      }>();
    const key = row?.enhanced_object_key ?? row?.original_object_key;
    if (row && key) {
      const obj = await garmentStorage.getObject(key);
      if (obj) {
        garmentImages.push({
          itemId: row.id,
          name: row.name,
          bytes: new Uint8Array(obj.body),
          mimeType: obj.contentType,
        });
      }
    }
  }

  const dispatch = await dispatchTryOnRequest(c.env, {
    personImage: {
      bytes: new Uint8Array(personObj.body),
      mimeType: personObj.contentType,
    },
    garmentImages,
  });

  const finishedAt = new Date().toISOString();
  if (!dispatch.ok) {
    await db
      .prepare(
        'UPDATE try_on_jobs SET status = ?, safe_error_code = ?, safe_error_message = ?, completed_at = ? WHERE id = ? AND user_id = ?',
      )
      .bind('failed', dispatch.code, dispatch.message, finishedAt, jobId, user.id)
      .run();
    return c.json(
      { ok: false, error: { code: dispatch.code, message: dispatch.message } },
      502,
    );
  }

  const quota = await checkUserStorageQuota(db, user.id, dispatch.imageBytes.byteLength);
  if (!quota.allowed) {
    await db
      .prepare(
        'UPDATE try_on_jobs SET status = ?, safe_error_code = ?, safe_error_message = ?, completed_at = ? WHERE id = ? AND user_id = ?',
      )
      .bind('failed', 'storage_quota_exceeded', quota.message, finishedAt, jobId, user.id)
      .run();
    return c.json(
      { ok: false, error: { code: 'storage_quota_exceeded', message: quota.message } },
      413,
    );
  }

  const resultKey = generateSafeMediaKey('try_on_result', dispatch.mimeType);
  const resultStorage = new D1ChunkedStorageProvider(db, user.id, 'try_on_result');
  await resultStorage.putObject(
    resultKey,
    dispatch.imageBytes.buffer.slice(
      dispatch.imageBytes.byteOffset,
      dispatch.imageBytes.byteOffset + dispatch.imageBytes.byteLength,
    ) as ArrayBuffer,
    dispatch.mimeType,
  );

  await db
    .prepare(
      'UPDATE try_on_jobs SET status = ?, provider_job_id = ?, result_object_key = ?, completed_at = ? WHERE id = ? AND user_id = ?',
    )
    .bind('succeeded', dispatch.providerJobId, resultKey, finishedAt, jobId, user.id)
    .run();

  return c.json(
    {
      ok: true,
      data: {
        jobId,
        status: 'succeeded',
        resultObjectKey: resultKey,
        resultImageUrl: `/api/v1/media/${encodeURIComponent(resultKey)}`,
      },
    },
    201,
  );
});

featureRoutes.delete('/try-on/:jobId', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;
  const jobId = c.req.param('jobId');

  const existing = await db
    .prepare(
      'SELECT id, person_image_object_key, result_object_key FROM try_on_jobs WHERE id = ? AND user_id = ?',
    )
    .bind(jobId, user.id)
    .first<{
      id: string;
      person_image_object_key: string | null;
      result_object_key: string | null;
    }>();

  if (!existing) {
    return c.json(
      { ok: false, error: { code: 'not_found', message: 'Try-on job not found.' } },
      404,
    );
  }

  await db
    .prepare('DELETE FROM try_on_jobs WHERE id = ? AND user_id = ?')
    .bind(jobId, user.id)
    .run();

  const storage = new D1ChunkedStorageProvider(db, user.id, 'try_on_person');
  if (existing.person_image_object_key) {
    await storage.deleteObject(existing.person_image_object_key);
  }
  if (existing.result_object_key) {
    await storage.deleteObject(existing.result_object_key);
  }

  return c.json({ ok: true, data: { deletedId: jobId } });
});

// ---------------------------------------------------------------------------
// Wardrobe Gap Insights
// ---------------------------------------------------------------------------
featureRoutes.get('/insights/gaps', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  const items = await fetchUserWardrobeRecords(db, user.id);
  const profile = await db
    .prepare('SELECT preferred_occasions_json FROM user_profiles WHERE user_id = ?')
    .bind(user.id)
    .first<{ preferred_occasions_json: string }>();

  const preferred = safeJsonParse<Occasion[]>(profile?.preferred_occasions_json, [
    'everyday',
    'work',
    'formal',
  ]);
  const report = analyzeWardrobeGaps(items, preferred.length > 0 ? preferred : undefined);

  return c.json({ ok: true, data: { report } });
});

// ---------------------------------------------------------------------------
// Inspiration (user-submitted, attributed, lawful sources only)
// ---------------------------------------------------------------------------
const InspirationCreateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  sourceName: z.string().trim().min(1).max(80).default('User Submitted'),
  sourceUrl: z.string().trim().url(),
  attribution: z.string().trim().min(2).max(150),
  tags: z.array(z.string().trim().max(30)).max(12).default([]),
});

featureRoutes.get('/inspiration', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  const rows = await db
    .prepare(
      'SELECT id, title, source_name, source_url, attribution, extracted_attributes_json, is_saved, created_at FROM inspiration_items WHERE user_id = ? ORDER BY created_at DESC LIMIT 100',
    )
    .bind(user.id)
    .all<{
      id: string;
      title: string;
      source_name: string;
      source_url: string;
      attribution: string;
      extracted_attributes_json: string;
      is_saved: number;
      created_at: string;
    }>();

  return c.json({
    ok: true,
    data: {
      items: rows.results.map((r) => ({
        id: r.id,
        title: r.title,
        sourceName: r.source_name,
        sourceUrl: r.source_url,
        attribution: r.attribution,
        attributes: safeJsonParse<Record<string, unknown>>(
          r.extracted_attributes_json,
          {},
        ),
        isSaved: Boolean(r.is_saved),
        createdAt: r.created_at,
      })),
    },
  });
});

featureRoutes.post('/inspiration', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  const rawBody = await c.req.json().catch(() => null);
  const parsed = InspirationCreateSchema.safeParse(rawBody);
  if (!parsed.success || !isSafeHttpUrl(parsed.data.sourceUrl)) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'validation_error',
          message: 'Provide a valid http/https source URL, title, and attribution.',
        },
      },
      400,
    );
  }

  const id = createId('ins');
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO inspiration_items (id, user_id, title, source_name, source_url, attribution, extracted_attributes_json, is_saved, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    )
    .bind(
      id,
      user.id,
      parsed.data.title,
      parsed.data.sourceName,
      parsed.data.sourceUrl,
      parsed.data.attribution,
      JSON.stringify({ tags: parsed.data.tags }),
      now,
    )
    .run();

  return c.json({ ok: true, data: { id } }, 201);
});

featureRoutes.delete('/inspiration/:id', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;
  const res = await db
    .prepare('DELETE FROM inspiration_items WHERE id = ? AND user_id = ?')
    .bind(c.req.param('id'), user.id)
    .run();
  if ((res.meta?.changes ?? 0) === 0) {
    return c.json(
      { ok: false, error: { code: 'not_found', message: 'Reference not found.' } },
      404,
    );
  }
  return c.json({ ok: true, data: { deletedId: c.req.param('id') } });
});

// ---------------------------------------------------------------------------
// Shopping Wishlist
// ---------------------------------------------------------------------------
featureRoutes.get('/wishlist', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  const rows = await db
    .prepare(
      'SELECT * FROM shopping_wishlist WHERE user_id = ? ORDER BY created_at DESC LIMIT 100',
    )
    .bind(user.id)
    .all<{
      id: string;
      title: string;
      category: string;
      suggested_colours_json: string;
      reason: string;
      budget: number | null;
      preferred_shops: string | null;
      status: string;
      source_url: string | null;
      created_at: string;
    }>();

  return c.json({
    ok: true,
    data: {
      items: rows.results.map((r) => ({
        id: r.id,
        title: r.title,
        category: r.category,
        suggestedColours: safeJsonParse<string[]>(r.suggested_colours_json, []),
        reason: r.reason,
        budget: r.budget,
        preferredShops: r.preferred_shops,
        status: r.status,
        sourceUrl: r.source_url,
        createdAt: r.created_at,
      })),
    },
  });
});

featureRoutes.post('/wishlist', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  const rawBody = await c.req.json().catch(() => null);
  const parsed = WishlistItemInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'validation_error',
          message: parsed.error.issues[0]?.message ?? 'Invalid wishlist item.',
        },
      },
      400,
    );
  }

  const id = createId('wsh');
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO shopping_wishlist (id, user_id, title, category, suggested_colours_json, reason, budget, preferred_shops, status, source_url, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'saved', ?, ?, ?)`,
    )
    .bind(
      id,
      user.id,
      parsed.data.title,
      parsed.data.category,
      JSON.stringify(parsed.data.suggestedColours),
      parsed.data.reason,
      parsed.data.budget ?? null,
      parsed.data.preferredShops ?? null,
      parsed.data.sourceUrl || null,
      now,
      now,
    )
    .run();

  return c.json({ ok: true, data: { id } }, 201);
});

featureRoutes.patch('/wishlist/:id', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;
  const body = (await c.req.json().catch(() => ({}))) as { status?: string };
  if (!body.status || !['saved', 'dismissed', 'purchased'].includes(body.status)) {
    return c.json(
      {
        ok: false,
        error: { code: 'validation_error', message: 'Invalid wishlist status.' },
      },
      400,
    );
  }
  const res = await db
    .prepare(
      'UPDATE shopping_wishlist SET status = ?, updated_at = ? WHERE id = ? AND user_id = ?',
    )
    .bind(body.status, new Date().toISOString(), c.req.param('id'), user.id)
    .run();
  if ((res.meta?.changes ?? 0) === 0) {
    return c.json(
      { ok: false, error: { code: 'not_found', message: 'Wishlist item not found.' } },
      404,
    );
  }
  return c.json({ ok: true, data: { id: c.req.param('id'), status: body.status } });
});

featureRoutes.delete('/wishlist/:id', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;
  const res = await db
    .prepare('DELETE FROM shopping_wishlist WHERE id = ? AND user_id = ?')
    .bind(c.req.param('id'), user.id)
    .run();
  if ((res.meta?.changes ?? 0) === 0) {
    return c.json(
      { ok: false, error: { code: 'not_found', message: 'Wishlist item not found.' } },
      404,
    );
  }
  return c.json({ ok: true, data: { deletedId: c.req.param('id') } });
});

// ---------------------------------------------------------------------------
// Planner & Wear History
// ---------------------------------------------------------------------------
const PlannerCreateSchema = z.object({
  plannedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  outfitId: z.string().trim().min(1).optional().nullable(),
  occasion: z.string().trim().min(1).max(40).default('everyday'),
  notes: z.string().trim().max(300).optional(),
});

featureRoutes.get('/planner', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  const entries = await db
    .prepare(
      `SELECT pe.id, pe.planned_date, pe.occasion, pe.notes, pe.worn, pe.outfit_id, o.title AS outfit_title
       FROM planner_entries pe
       LEFT JOIN outfits o ON o.id = pe.outfit_id AND o.user_id = pe.user_id
       WHERE pe.user_id = ?
       ORDER BY pe.planned_date ASC LIMIT 60`,
    )
    .bind(user.id)
    .all<{
      id: string;
      planned_date: string;
      occasion: string;
      notes: string | null;
      worn: number;
      outfit_id: string | null;
      outfit_title: string | null;
    }>();

  const history = await db
    .prepare(
      'SELECT id, outfit_id, worn_on, notes, created_at FROM wear_history WHERE user_id = ? ORDER BY worn_on DESC LIMIT 50',
    )
    .bind(user.id)
    .all<{
      id: string;
      outfit_id: string | null;
      worn_on: string;
      notes: string | null;
      created_at: string;
    }>();

  return c.json({
    ok: true,
    data: {
      entries: entries.results.map((e) => ({
        id: e.id,
        plannedDate: e.planned_date,
        occasion: e.occasion,
        notes: e.notes,
        worn: Boolean(e.worn),
        outfitId: e.outfit_id,
        outfitTitle: e.outfit_title,
      })),
      history: history.results.map((h) => ({
        id: h.id,
        outfitId: h.outfit_id,
        wornOn: h.worn_on,
        notes: h.notes,
        createdAt: h.created_at,
      })),
    },
  });
});

featureRoutes.post('/planner', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  const rawBody = await c.req.json().catch(() => null);
  const parsed = PlannerCreateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      {
        ok: false,
        error: { code: 'validation_error', message: 'Invalid planner entry.' },
      },
      400,
    );
  }

  if (parsed.data.outfitId) {
    const owned = await db
      .prepare('SELECT id FROM outfits WHERE id = ? AND user_id = ?')
      .bind(parsed.data.outfitId, user.id)
      .first();
    if (!owned) {
      return c.json(
        {
          ok: false,
          error: { code: 'not_found', message: 'Selected outfit not found.' },
        },
        404,
      );
    }
  }

  const id = createId('pln');
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO planner_entries (id, user_id, outfit_id, planned_date, occasion, notes, worn, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    )
    .bind(
      id,
      user.id,
      parsed.data.outfitId ?? null,
      parsed.data.plannedDate,
      parsed.data.occasion,
      parsed.data.notes ?? null,
      now,
      now,
    )
    .run();

  return c.json({ ok: true, data: { id } }, 201);
});

featureRoutes.patch('/planner/:id/worn', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;
  const id = c.req.param('id');

  const entry = await db
    .prepare(
      'SELECT id, outfit_id, planned_date FROM planner_entries WHERE id = ? AND user_id = ?',
    )
    .bind(id, user.id)
    .first<{ id: string; outfit_id: string | null; planned_date: string }>();

  if (!entry) {
    return c.json(
      { ok: false, error: { code: 'not_found', message: 'Planner entry not found.' } },
      404,
    );
  }

  const now = new Date().toISOString();
  await db
    .prepare(
      'UPDATE planner_entries SET worn = 1, updated_at = ? WHERE id = ? AND user_id = ?',
    )
    .bind(now, id, user.id)
    .run();

  // Check if user opted into wear tracking
  const profile = await db
    .prepare('SELECT wear_tracking_enabled FROM user_profiles WHERE user_id = ?')
    .bind(user.id)
    .first<{ wear_tracking_enabled: number }>();

  if (!profile || profile.wear_tracking_enabled === 1) {
    let itemIds: string[] = [];
    if (entry.outfit_id) {
      const links = await db
        .prepare('SELECT wardrobe_item_id FROM outfit_items WHERE outfit_id = ?')
        .bind(entry.outfit_id)
        .all<{ wardrobe_item_id: string }>();
      itemIds = links.results.map((l) => l.wardrobe_item_id);
    }

    await db
      .prepare(
        'INSERT INTO wear_history (id, user_id, outfit_id, worn_on, item_ids_json, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .bind(
        createId('wh'),
        user.id,
        entry.outfit_id,
        entry.planned_date,
        JSON.stringify(itemIds),
        now,
      )
      .run();
  }

  return c.json({ ok: true, data: { id, worn: true } });
});

featureRoutes.delete('/planner/:id', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;
  const res = await db
    .prepare('DELETE FROM planner_entries WHERE id = ? AND user_id = ?')
    .bind(c.req.param('id'), user.id)
    .run();
  if ((res.meta?.changes ?? 0) === 0) {
    return c.json(
      { ok: false, error: { code: 'not_found', message: 'Planner entry not found.' } },
      404,
    );
  }
  return c.json({ ok: true, data: { deletedId: c.req.param('id') } });
});
