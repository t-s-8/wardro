import type { Context } from 'hono';
import { Hono } from 'hono';
import { z } from 'zod';
import { WardrobeItemInputSchema } from '@shared/schemas';
import type { WorkerContext } from '../lib/env';
import {
  checkRateLimit,
  createId,
  isUploadedFile,
  safeJsonParse,
  validateImageUpload,
} from '../lib/security';
import {
  checkUserStorageQuota,
  D1ChunkedStorageProvider,
  generateSafeMediaKey,
} from '../lib/storage';
import { GeminiVisionProvider } from '../lib/gemini';
import type { WardrobeItemRecord } from '../lib/outfit-engine';

interface WardrobeDbRow {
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
  brand: string | null;
  purchase_price: number | null;
  purchase_date: string | null;
  status: string;
  notes: string | null;
  tags_json: string;
  original_object_key: string | null;
  enhanced_object_key: string | null;
  enhancement_accepted: number;
  enhancement_is_illustrative: number;
  ai_attributes_json: string | null;
  user_confirmed_fields_json: string;
  created_at: string;
  updated_at: string;
}

export function mapWardrobeRow(row: WardrobeDbRow) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    category: row.category as WardrobeItemRecord['category'],
    subcategory: row.subcategory,
    primaryColour: row.primary_colour,
    secondaryColours: safeJsonParse<string[]>(row.secondary_colours_json, []),
    pattern: row.pattern,
    fit: row.fit,
    style: row.style as WardrobeItemRecord['style'],
    material: row.material,
    seasons: safeJsonParse<WardrobeItemRecord['seasons']>(row.seasons_json, [
      'all_season',
    ]),
    occasions: safeJsonParse<WardrobeItemRecord['occasions']>(row.occasions_json, [
      'everyday',
    ]),
    formality: row.formality as WardrobeItemRecord['formality'],
    warmth: row.warmth,
    brand: row.brand,
    purchasePrice: row.purchase_price,
    purchaseDate: row.purchase_date,
    status: row.status,
    notes: row.notes,
    tags: safeJsonParse<string[]>(row.tags_json, []),
    originalObjectKey: row.original_object_key,
    enhancedObjectKey: row.enhanced_object_key,
    originalImageUrl: row.original_object_key
      ? `/api/v1/media/${encodeURIComponent(row.original_object_key)}`
      : null,
    enhancedImageUrl: row.enhanced_object_key
      ? `/api/v1/media/${encodeURIComponent(row.enhanced_object_key)}`
      : null,
    enhancementAccepted: Boolean(row.enhancement_accepted),
    enhancementIsIllustrative: Boolean(row.enhancement_is_illustrative),
    aiAttributes: safeJsonParse<Record<string, unknown> | null>(
      row.ai_attributes_json,
      null,
    ),
    userConfirmedFields: safeJsonParse<string[]>(row.user_confirmed_fields_json, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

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

export const wardrobeRoutes = new Hono<WorkerContext>();

wardrobeRoutes.get('/', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  const q = (c.req.query('q') ?? '').trim().toLowerCase();
  const category = c.req.query('category') ?? 'all';
  const status = c.req.query('status') ?? 'all';
  const sort = c.req.query('sort') ?? 'newest';
  const limit = Math.min(200, Math.max(1, Number(c.req.query('limit') ?? '100') || 100));

  const conditions = ['user_id = ?'];
  const binds: unknown[] = [user.id];

  if (category !== 'all') {
    conditions.push('category = ?');
    binds.push(category);
  }
  if (status !== 'all') {
    conditions.push('status = ?');
    binds.push(status);
  }
  if (q.length > 0) {
    conditions.push(
      '(LOWER(name) LIKE ? OR LOWER(primary_colour) LIKE ? OR LOWER(COALESCE(brand, "")) LIKE ? OR LOWER(tags_json) LIKE ?)',
    );
    const like = `%${q}%`;
    binds.push(like, like, like, like);
  }

  const orderBy =
    sort === 'name'
      ? 'LOWER(name) ASC'
      : sort === 'category'
        ? 'category ASC, LOWER(name) ASC'
        : 'created_at DESC';

  const result = await db
    .prepare(
      `SELECT * FROM wardrobe_items WHERE ${conditions.join(' AND ')} ORDER BY ${orderBy} LIMIT ?`,
    )
    .bind(...binds, limit)
    .all<WardrobeDbRow>();

  return c.json({
    ok: true,
    data: {
      items: result.results.map(mapWardrobeRow),
    },
  });
});

const WardrobeCreateSchema = WardrobeItemInputSchema.extend({
  originalObjectKey: z.string().trim().max(120).optional().nullable(),
  enhancedObjectKey: z.string().trim().max(120).optional().nullable(),
  enhancementAccepted: z.boolean().optional(),
});

wardrobeRoutes.post('/', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  const rawBody = await c.req.json().catch(() => null);
  const parsed = WardrobeCreateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'validation_error',
          message: parsed.error.issues[0]?.message ?? 'Invalid wardrobe item fields.',
        },
      },
      400,
    );
  }

  const data = parsed.data;
  // Verify referenced media keys belong to the current user (prevents cross-user key hijacking)
  for (const key of [data.originalObjectKey, data.enhancedObjectKey]) {
    if (key) {
      const owned = await db
        .prepare(
          'SELECT object_key FROM media_objects WHERE object_key = ? AND user_id = ?',
        )
        .bind(key, user.id)
        .first();
      if (!owned) {
        return c.json(
          {
            ok: false,
            error: {
              code: 'invalid_media_key',
              message: 'Referenced image does not belong to your account.',
            },
          },
          403,
        );
      }
    }
  }

  const id = createId('itm');
  const now = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO wardrobe_items (
        id, user_id, name, category, subcategory, primary_colour, secondary_colours_json,
        pattern, fit, style, material, seasons_json, occasions_json, formality, warmth,
        brand, purchase_price, purchase_date, status, notes, tags_json,
        original_object_key, enhanced_object_key, enhancement_accepted,
        user_confirmed_fields_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      user.id,
      data.name,
      data.category,
      data.subcategory,
      data.primaryColour,
      JSON.stringify(data.secondaryColours),
      data.pattern,
      data.fit,
      data.style,
      data.material ?? null,
      JSON.stringify(data.seasons),
      JSON.stringify(data.occasions),
      data.formality,
      data.warmth,
      data.brand ?? null,
      data.purchasePrice ?? null,
      data.purchaseDate ?? null,
      data.status,
      data.notes ?? null,
      JSON.stringify(data.tags),
      data.originalObjectKey ?? null,
      data.enhancedObjectKey ?? null,
      data.enhancementAccepted ? 1 : 0,
      JSON.stringify(Object.keys(data)),
      now,
      now,
    )
    .run();

  const created = await db
    .prepare('SELECT * FROM wardrobe_items WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .first<WardrobeDbRow>();

  return c.json(
    { ok: true, data: { item: created ? mapWardrobeRow(created) : null } },
    201,
  );
});

wardrobeRoutes.get('/:id', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  const row = await db
    .prepare('SELECT * FROM wardrobe_items WHERE id = ? AND user_id = ?')
    .bind(c.req.param('id'), user.id)
    .first<WardrobeDbRow>();

  if (!row) {
    return c.json(
      { ok: false, error: { code: 'not_found', message: 'Garment not found.' } },
      404,
    );
  }
  return c.json({ ok: true, data: { item: mapWardrobeRow(row) } });
});

wardrobeRoutes.patch('/:id', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;
  const itemId = c.req.param('id');

  const existing = await db
    .prepare('SELECT * FROM wardrobe_items WHERE id = ? AND user_id = ?')
    .bind(itemId, user.id)
    .first<WardrobeDbRow>();

  if (!existing) {
    return c.json(
      { ok: false, error: { code: 'not_found', message: 'Garment not found.' } },
      404,
    );
  }

  const rawBody = await c.req.json().catch(() => null);
  const parsed = WardrobeCreateSchema.partial().safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'validation_error',
          message: parsed.error.issues[0]?.message ?? 'Invalid update payload.',
        },
      },
      400,
    );
  }

  const patch = parsed.data;
  if (patch.enhancedObjectKey) {
    const owned = await db
      .prepare(
        'SELECT object_key FROM media_objects WHERE object_key = ? AND user_id = ?',
      )
      .bind(patch.enhancedObjectKey, user.id)
      .first();
    if (!owned) {
      return c.json(
        {
          ok: false,
          error: {
            code: 'invalid_media_key',
            message: 'Referenced image does not belong to your account.',
          },
        },
        403,
      );
    }
  }

  const now = new Date().toISOString();
  await db
    .prepare(
      `UPDATE wardrobe_items SET
        name = ?, category = ?, subcategory = ?, primary_colour = ?, secondary_colours_json = ?,
        pattern = ?, fit = ?, style = ?, material = ?, seasons_json = ?, occasions_json = ?,
        formality = ?, warmth = ?, brand = ?, purchase_price = ?, purchase_date = ?,
        status = ?, notes = ?, tags_json = ?, enhanced_object_key = ?,
        enhancement_accepted = ?, updated_at = ?
      WHERE id = ? AND user_id = ?`,
    )
    .bind(
      patch.name ?? existing.name,
      patch.category ?? existing.category,
      patch.subcategory ?? existing.subcategory,
      patch.primaryColour ?? existing.primary_colour,
      patch.secondaryColours
        ? JSON.stringify(patch.secondaryColours)
        : existing.secondary_colours_json,
      patch.pattern ?? existing.pattern,
      patch.fit ?? existing.fit,
      patch.style ?? existing.style,
      patch.material !== undefined ? (patch.material ?? null) : existing.material,
      patch.seasons ? JSON.stringify(patch.seasons) : existing.seasons_json,
      patch.occasions ? JSON.stringify(patch.occasions) : existing.occasions_json,
      patch.formality ?? existing.formality,
      patch.warmth ?? existing.warmth,
      patch.brand !== undefined ? (patch.brand ?? null) : existing.brand,
      patch.purchasePrice !== undefined
        ? (patch.purchasePrice ?? null)
        : existing.purchase_price,
      patch.purchaseDate !== undefined
        ? (patch.purchaseDate ?? null)
        : existing.purchase_date,
      patch.status ?? existing.status,
      patch.notes !== undefined ? (patch.notes ?? null) : existing.notes,
      patch.tags ? JSON.stringify(patch.tags) : existing.tags_json,
      patch.enhancedObjectKey !== undefined
        ? (patch.enhancedObjectKey ?? null)
        : existing.enhanced_object_key,
      patch.enhancementAccepted !== undefined
        ? patch.enhancementAccepted
          ? 1
          : 0
        : existing.enhancement_accepted,
      now,
      itemId,
      user.id,
    )
    .run();

  const updated = await db
    .prepare('SELECT * FROM wardrobe_items WHERE id = ? AND user_id = ?')
    .bind(itemId, user.id)
    .first<WardrobeDbRow>();

  return c.json({ ok: true, data: { item: updated ? mapWardrobeRow(updated) : null } });
});

wardrobeRoutes.delete('/:id', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;
  const itemId = c.req.param('id');

  const existing = await db
    .prepare(
      'SELECT id, original_object_key, enhanced_object_key FROM wardrobe_items WHERE id = ? AND user_id = ?',
    )
    .bind(itemId, user.id)
    .first<{
      id: string;
      original_object_key: string | null;
      enhanced_object_key: string | null;
    }>();

  if (!existing) {
    return c.json(
      { ok: false, error: { code: 'not_found', message: 'Garment not found.' } },
      404,
    );
  }

  await db
    .prepare('DELETE FROM wardrobe_items WHERE id = ? AND user_id = ?')
    .bind(itemId, user.id)
    .run();

  const storage = new D1ChunkedStorageProvider(db, user.id, 'garment_original');
  if (existing.original_object_key)
    await storage.deleteObject(existing.original_object_key);
  if (existing.enhanced_object_key)
    await storage.deleteObject(existing.enhanced_object_key);

  return c.json({ ok: true, data: { deletedId: itemId } });
});

// Optional AI Garment Recognition (requires explicit user opt-in + GEMINI_API_KEY)
wardrobeRoutes.post('/:id/analyse', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  // Enforce explicit AI analysis opt-in server-side before reading image or calling Gemini
  const profile = await db
    .prepare('SELECT ai_analysis_opt_in FROM user_profiles WHERE user_id = ?')
    .bind(user.id)
    .first<{ ai_analysis_opt_in: number }>();

  if (!profile || profile.ai_analysis_opt_in !== 1) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'ai_opt_in_required',
          message:
            'Enable "Opt-In AI Garment Attribute Estimation" in Profile & Privacy settings before running AI analysis.',
        },
      },
      403,
    );
  }

  const limit = await checkRateLimit(db, `ai:${user.id}`, 10, 60);
  if (!limit.allowed) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'rate_limited',
          message: 'Too many AI analysis requests. Please wait a minute and try again.',
        },
      },
      429,
    );
  }

  const vision = new GeminiVisionProvider(c.env.GEMINI_API_KEY, c.env.GEMINI_MODEL);
  if (!vision.isConfigured) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'provider_not_configured',
          message:
            'AI garment recognition is optional and requires GEMINI_API_KEY in server secrets. You can continue entering attributes manually.',
        },
      },
      503,
    );
  }

  const row = await db
    .prepare(
      'SELECT id, original_object_key FROM wardrobe_items WHERE id = ? AND user_id = ?',
    )
    .bind(c.req.param('id'), user.id)
    .first<{ id: string; original_object_key: string | null }>();

  if (!row || !row.original_object_key) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'not_found',
          message: 'Upload a garment image first before requesting AI analysis.',
        },
      },
      404,
    );
  }

  const storage = new D1ChunkedStorageProvider(db, user.id, 'garment_original');
  const file = await storage.getObject(row.original_object_key);
  if (!file) {
    return c.json(
      {
        ok: false,
        error: { code: 'media_missing', message: 'Stored garment photo not found.' },
      },
      404,
    );
  }

  try {
    const suggestions = await vision.analyseGarment({
      imageBytes: file.body,
      mimeType: file.contentType,
    });
    await db
      .prepare(
        'UPDATE wardrobe_items SET ai_attributes_json = ?, updated_at = ? WHERE id = ? AND user_id = ?',
      )
      .bind(JSON.stringify(suggestions), new Date().toISOString(), row.id, user.id)
      .run();
    return c.json({ ok: true, data: { suggestions } });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('quota_exceeded')) {
      return c.json(
        {
          ok: false,
          error: {
            code: 'quota_exceeded',
            message:
              'Gemini free-tier quota was reached. Manual garment entry remains fully available.',
          },
        },
        429,
      );
    }
    return c.json(
      {
        ok: false,
        error: {
          code: 'ai_provider_error',
          message:
            'Unable to analyse garment right now. Manual editing remains available.',
        },
      },
      502,
    );
  }
});

// Store an enhanced studio version separately (never overwrites original)
wardrobeRoutes.post('/:id/enhance', async (c) => {
  const ctx = requireUserAndDb(c);
  if ('error' in ctx) return ctx.error;
  const { user, db } = ctx;

  const row = await db
    .prepare(
      'SELECT id, original_object_key, enhanced_object_key FROM wardrobe_items WHERE id = ? AND user_id = ?',
    )
    .bind(c.req.param('id'), user.id)
    .first<{
      id: string;
      original_object_key: string | null;
      enhanced_object_key: string | null;
    }>();

  if (!row) {
    return c.json(
      { ok: false, error: { code: 'not_found', message: 'Garment not found.' } },
      404,
    );
  }

  const contentType = c.req.header('content-type') ?? '';
  if (!contentType.includes('multipart/form-data')) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'provider_not_configured',
          message:
            'Generative AI studio enhancement requires an optional configured provider. Use the built-in browser crop/lighting controls to upload an adjusted copy separately.',
        },
      },
      503,
    );
  }

  const formData = await c.req.formData();
  const file = formData.get('file');
  if (!isUploadedFile(file)) {
    return c.json(
      { ok: false, error: { code: 'missing_file', message: 'Attach an image file.' } },
      400,
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const validation = validateImageUpload(bytes, file.type);
  if (!validation.ok) {
    return c.json(
      { ok: false, error: { code: validation.code, message: validation.message } },
      400,
    );
  }

  const existingEnhanced = row.enhanced_object_key
    ? await db
        .prepare(
          'SELECT byte_size FROM media_objects WHERE object_key = ? AND user_id = ?',
        )
        .bind(row.enhanced_object_key, user.id)
        .first<{ byte_size: number }>()
    : null;
  const quota = await checkUserStorageQuota(
    db,
    user.id,
    bytes.byteLength,
    existingEnhanced?.byte_size ?? 0,
  );
  if (!quota.allowed) {
    return c.json(
      { ok: false, error: { code: 'storage_quota_exceeded', message: quota.message } },
      413,
    );
  }

  const newKey = generateSafeMediaKey('garment_enhanced', validation.mimeType);
  const storage = new D1ChunkedStorageProvider(db, user.id, 'garment_enhanced');
  await storage.putObject(newKey, bytes.buffer, validation.mimeType);

  await db
    .prepare(
      'UPDATE wardrobe_items SET enhanced_object_key = ?, enhancement_accepted = 1, updated_at = ? WHERE id = ? AND user_id = ?',
    )
    .bind(newKey, new Date().toISOString(), row.id, user.id)
    .run();

  if (row.enhanced_object_key) {
    await storage.deleteObject(row.enhanced_object_key);
  }

  return c.json({
    ok: true,
    data: {
      enhancedObjectKey: newKey,
      enhancedImageUrl: `/api/v1/media/${encodeURIComponent(newKey)}`,
      originalPreserved: true,
    },
  });
});
