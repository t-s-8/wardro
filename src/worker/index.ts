import type { ScheduledController } from '@cloudflare/workers-types';
import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { z } from 'zod';
import { OnboardingPreferencesSchema, type ProviderStatus } from '@shared/schemas';
import { buildClearAuthCookieHeaders, createAuth } from './lib/auth';
import { isPasswordResetEnabled } from './lib/email';
import type { Env, WorkerContext } from './lib/env';
import {
  checkRateLimit,
  createId,
  getClientIp,
  isUploadedFile,
  safeJsonParse,
  validateImageUpload,
} from './lib/security';
import {
  checkUserStorageQuota,
  D1ChunkedStorageProvider,
  generateSafeMediaKey,
  getUserStorageUsage,
  pruneExpiredRateLimitBuckets,
  type MediaPurpose,
} from './lib/storage';
import { wardrobeRoutes } from './routes/wardrobe';
import { featureRoutes } from './routes/features';

export const app = new Hono<WorkerContext>();

app.use(
  '/api/*',
  secureHeaders({
    xContentTypeOptions: 'nosniff',
    xFrameOptions: 'DENY',
    referrerPolicy: 'strict-origin-when-cross-origin',
    crossOriginResourcePolicy: 'same-origin',
  }),
);

// Mount Better Auth routes (/api/auth/*)
app.all('/api/auth/*', async (c) => {
  if (!c.env.DB) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'db_unavailable',
          message: 'D1 database binding is not configured.',
        },
      },
      503,
    );
  }
  const ip = getClientIp(c.req.raw.headers);
  const path = new URL(c.req.url).pathname;
  if (path.includes('sign-in') || path.includes('sign-up')) {
    const rl = await checkRateLimit(c.env.DB, `auth:${ip}`, 20, 60);
    if (!rl.allowed) {
      return c.json(
        {
          ok: false,
          error: {
            code: 'rate_limited',
            message: 'Too many authentication attempts. Please wait a minute.',
          },
        },
        429,
      );
    }
  }

  const auth = createAuth(c.env, c.req.url);
  return auth.handler(c.req.raw);
});

// Resolve session user for /api/v1/* endpoints
app.use('/api/v1/*', async (c, next) => {
  c.set('user', null);
  if (c.env.DB) {
    try {
      const auth = createAuth(c.env, c.req.url);
      const session = await auth.api.getSession({ headers: c.req.raw.headers });
      if (session?.user) {
        c.set('user', {
          id: session.user.id,
          email: session.user.email,
          name: session.user.name,
        });
      }
    } catch {
      c.set('user', null);
    }
  }
  await next();
});

function buildProviderStatuses(env: Env): ProviderStatus[] {
  const hasDb = Boolean(env.DB);
  const hasGemini = Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 0);
  const hasEnhancement = Boolean(
    env.IMAGE_ENHANCEMENT_API_KEY && env.IMAGE_ENHANCEMENT_API_KEY.trim().length > 0,
  );
  const hasEmail = isPasswordResetEnabled(env);
  const hasWeather = Boolean(
    env.WEATHER_API_KEY && env.WEATHER_API_KEY.trim().length > 0,
  );

  return [
    {
      id: 'database',
      label: 'Cloudflare D1 Database',
      configured: hasDb,
      required: true,
      mode: hasDb ? 'active' : 'not_configured',
      summary: hasDb
        ? 'Active SQLite serverless database with versioned migrations and per-user ownership checks.'
        : 'D1 binding (DB) is not attached in this environment.',
      cardRequired: 'no',
    },
    {
      id: 'auth',
      label: 'Better Auth (Accounts & Sessions)',
      configured: hasDb,
      required: true,
      mode: hasDb ? 'active' : 'not_configured',
      summary: hasDb
        ? 'Email/password accounts with secure HTTP-only cookies, CSRF origin validation, and rate limits.'
        : 'Requires D1 database binding.',
      cardRequired: 'no',
    },
    {
      id: 'storage',
      label: 'Private Media Storage (No-Card D1 Chunked)',
      configured: hasDb,
      required: true,
      mode: hasDb ? 'active' : 'not_configured',
      summary: hasDb
        ? 'No credit card required. Stores validated images (<=1.5 MB/file, 20 MB/user quota, chunked <=256 KB rows) privately in D1 behind authenticated ownership checks. R2 remains an optional drop-in later.'
        : 'Requires D1 database binding.',
      cardRequired: 'no',
    },
    {
      id: 'vision',
      label: 'Garment Vision Recognition',
      configured: hasGemini,
      required: false,
      mode: hasGemini ? 'active' : 'fallback',
      summary: hasGemini
        ? 'Server-side Gemini vision key detected. Suggestions remain editable and require confirmation.'
        : 'Not configured. Manual garment entry works completely without an API key.',
      privacyNote:
        'Free-tier Gemini API data may be used by Google to improve models. Only opt-in garment photos should be sent.',
      cardRequired: 'no',
    },
    {
      id: 'textGeneration',
      label: 'AI Outfit Ranking & Styling Notes',
      configured: hasGemini,
      required: false,
      mode: hasGemini ? 'active' : 'fallback',
      summary: hasGemini
        ? 'Optional server-side Gemini ranking active. Output item IDs are strictly validated against your wardrobe.'
        : 'Deterministic colour/formality/occasion outfit engine runs automatically with zero API key.',
      cardRequired: 'no',
    },
    {
      id: 'imageEnhancement',
      label: 'Studio Image Enhancement',
      configured: hasEnhancement,
      required: false,
      mode: hasEnhancement ? 'active' : 'fallback',
      summary: hasEnhancement
        ? 'Optional generative enhancement provider configured. Originals are always preserved separately.'
        : 'Non-destructive browser crop, rotate, resize, brightness, and contrast tools work locally with zero keys.',
      cardRequired: 'no',
    },
    {
      id: 'inspiration',
      label: 'Fashion Inspiration Sources',
      configured: true,
      required: false,
      mode: 'active',
      summary:
        'User-submitted attributed references persist in D1. Third-party scraping is never used.',
      cardRequired: 'no',
    },
    {
      id: 'shopping',
      label: 'Smart Shopping Feed',
      configured: false,
      required: false,
      mode: 'fallback',
      summary:
        'Deterministic gap analysis and manual wishlist work with zero fabricated prices or links.',
      cardRequired: 'no',
    },
    {
      id: 'weather',
      label: 'Local Weather Context',
      configured: hasWeather,
      required: false,
      mode: hasWeather ? 'active' : 'not_configured',
      summary: hasWeather
        ? 'Optional weather lookup configured.'
        : 'Not configured. Season-based filtering remains available manually.',
      cardRequired: 'no',
    },
    {
      id: 'email',
      label: 'Transactional Email Delivery',
      configured: hasEmail,
      required: false,
      mode: hasEmail ? 'active' : 'not_configured',
      summary: hasEmail
        ? 'Email delivery configured for verification and password resets.'
        : 'Not configured. Password reset emails cannot be sent yet and will not be faked.',
      cardRequired: 'varies',
    },
  ];
}

app.get('/api/v1/health', (c) => {
  return c.json({
    ok: true,
    data: {
      service: 'wardro-api',
      version: '1.0.0',
      milestone: 8,
      status: 'healthy',
      databaseBound: Boolean(c.env.DB),
      storageMode: 'd1-chunked-no-card',
      timestamp: new Date().toISOString(),
    },
  });
});

app.get('/api/v1/providers/status', (c) => {
  return c.json({
    ok: true,
    data: {
      providers: buildProviderStatuses(c.env),
    },
  });
});

// ---------------------------------------------------------------------------
// Authenticated Profile, Export & Deletion (/api/v1/me)
// ---------------------------------------------------------------------------
app.get('/api/v1/me', async (c) => {
  const user = c.get('user');
  if (!user) {
    return c.json(
      { ok: false, error: { code: 'unauthorized', message: 'Not signed in.' } },
      401,
    );
  }
  if (!c.env.DB) {
    return c.json({ ok: true, data: { user, profile: null, storageUsage: null } });
  }

  const [profile, storageUsage] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM user_profiles WHERE user_id = ?')
      .bind(user.id)
      .first<{
        user_id: string;
        display_name: string | null;
        style_preferences_json: string;
        favourite_colours_json: string;
        preferred_occasions_json: string;
        style_presentation: string | null;
        location_city: string | null;
        weather_enabled: number;
        budget_preference: number | null;
        wear_tracking_enabled: number;
        ai_analysis_opt_in: number;
        onboarding_completed: number;
      }>(),
    getUserStorageUsage(c.env.DB, user.id),
  ]);

  return c.json({
    ok: true,
    data: {
      user,
      storageUsage,
      profile: profile
        ? {
            displayName: profile.display_name ?? user.name,
            preferredStyles: safeJsonParse<string[]>(profile.style_preferences_json, []),
            favouriteColours: safeJsonParse<string[]>(profile.favourite_colours_json, []),
            commonOccasions: safeJsonParse<string[]>(
              profile.preferred_occasions_json,
              [],
            ),
            stylePresentation: profile.style_presentation,
            locationCity: profile.location_city,
            weatherEnabled: Boolean(profile.weather_enabled),
            budgetPreference: profile.budget_preference,
            wearTrackingEnabled: Boolean(profile.wear_tracking_enabled),
            aiAnalysisOptIn: Boolean(profile.ai_analysis_opt_in),
            onboardingCompleted: Boolean(profile.onboarding_completed),
          }
        : {
            displayName: user.name,
            preferredStyles: [],
            favouriteColours: [],
            commonOccasions: [],
            stylePresentation: null,
            locationCity: null,
            weatherEnabled: false,
            budgetPreference: null,
            wearTrackingEnabled: true,
            aiAnalysisOptIn: false,
            onboardingCompleted: false,
          },
    },
  });
});

const ProfilePatchSchema = OnboardingPreferencesSchema.partial().extend({
  displayName: z.string().trim().min(2).max(60).optional(),
  favouriteColours: z.array(z.string().trim().max(40)).max(15).optional(),
  budgetPreference: z.coerce.number().min(0).max(1_000_000).nullable().optional(),
  wearTrackingEnabled: z.boolean().optional(),
  aiAnalysisOptIn: z.boolean().optional(),
  onboardingCompleted: z.boolean().optional(),
});

app.patch('/api/v1/me', async (c) => {
  const user = c.get('user');
  if (!user || !c.env.DB) {
    return c.json(
      { ok: false, error: { code: 'unauthorized', message: 'Please sign in first.' } },
      401,
    );
  }

  const rawBody = await c.req.json().catch(() => null);
  const parsed = ProfilePatchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      {
        ok: false,
        error: { code: 'validation_error', message: 'Invalid profile update.' },
      },
      400,
    );
  }

  const now = new Date().toISOString();
  const existing = await c.env.DB.prepare('SELECT * FROM user_profiles WHERE user_id = ?')
    .bind(user.id)
    .first<Record<string, unknown>>();
  const p = parsed.data;

  await c.env.DB.prepare(
    `INSERT INTO user_profiles (
      user_id, display_name, style_preferences_json, favourite_colours_json,
      preferred_occasions_json, style_presentation, location_city, weather_enabled,
      budget_preference, wear_tracking_enabled, ai_analysis_opt_in,
      onboarding_completed, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      display_name = excluded.display_name,
      style_preferences_json = excluded.style_preferences_json,
      favourite_colours_json = excluded.favourite_colours_json,
      preferred_occasions_json = excluded.preferred_occasions_json,
      style_presentation = excluded.style_presentation,
      location_city = excluded.location_city,
      weather_enabled = excluded.weather_enabled,
      budget_preference = excluded.budget_preference,
      wear_tracking_enabled = excluded.wear_tracking_enabled,
      ai_analysis_opt_in = excluded.ai_analysis_opt_in,
      onboarding_completed = excluded.onboarding_completed,
      updated_at = excluded.updated_at`,
  )
    .bind(
      user.id,
      p.displayName ?? (existing?.display_name as string | null) ?? user.name,
      p.preferredStyles
        ? JSON.stringify(p.preferredStyles)
        : ((existing?.style_preferences_json as string) ?? '[]'),
      p.favouriteColours
        ? JSON.stringify(p.favouriteColours)
        : ((existing?.favourite_colours_json as string) ?? '[]'),
      p.commonOccasions
        ? JSON.stringify(p.commonOccasions)
        : ((existing?.preferred_occasions_json as string) ?? '[]'),
      p.stylePresentation !== undefined
        ? (p.stylePresentation ?? null)
        : ((existing?.style_presentation as string | null) ?? null),
      p.locationCity !== undefined
        ? (p.locationCity ?? null)
        : ((existing?.location_city as string | null) ?? null),
      p.weatherEnabled !== undefined
        ? p.weatherEnabled
          ? 1
          : 0
        : ((existing?.weather_enabled as number) ?? 0),
      p.budgetPreference !== undefined
        ? p.budgetPreference
        : ((existing?.budget_preference as number | null) ?? null),
      p.wearTrackingEnabled !== undefined
        ? p.wearTrackingEnabled
          ? 1
          : 0
        : ((existing?.wear_tracking_enabled as number) ?? 1),
      p.aiAnalysisOptIn !== undefined
        ? p.aiAnalysisOptIn
          ? 1
          : 0
        : ((existing?.ai_analysis_opt_in as number) ?? 0),
      p.onboardingCompleted !== undefined
        ? p.onboardingCompleted
          ? 1
          : 0
        : ((existing?.onboarding_completed as number) ?? 0),
      (existing?.created_at as string) ?? now,
      now,
    )
    .run();

  if (p.imageProcessingConsent) {
    await c.env.DB.prepare(
      'INSERT INTO user_consents (id, user_id, consent_type, version, granted_at) VALUES (?, ?, ?, ?, ?)',
    )
      .bind(createId('cns'), user.id, 'image_processing', '1.0', now)
      .run();
  }

  return c.json({ ok: true, data: { updated: true } });
});

app.get('/api/v1/me/export', async (c) => {
  const user = c.get('user');
  if (!user || !c.env.DB) {
    return c.json(
      { ok: false, error: { code: 'unauthorized', message: 'Please sign in first.' } },
      401,
    );
  }
  const db = c.env.DB;
  const [profile, wardrobe, outfits, inspiration, wishlist, planner, wearHistory] =
    await Promise.all([
      db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').bind(user.id).first(),
      db.prepare('SELECT * FROM wardrobe_items WHERE user_id = ?').bind(user.id).all(),
      db.prepare('SELECT * FROM outfits WHERE user_id = ?').bind(user.id).all(),
      db.prepare('SELECT * FROM inspiration_items WHERE user_id = ?').bind(user.id).all(),
      db.prepare('SELECT * FROM shopping_wishlist WHERE user_id = ?').bind(user.id).all(),
      db.prepare('SELECT * FROM planner_entries WHERE user_id = ?').bind(user.id).all(),
      db.prepare('SELECT * FROM wear_history WHERE user_id = ?').bind(user.id).all(),
    ]);

  return c.json({
    ok: true,
    data: {
      exportedAt: new Date().toISOString(),
      account: user,
      profile,
      wardrobe: wardrobe.results,
      outfits: outfits.results,
      inspiration: inspiration.results,
      wishlist: wishlist.results,
      planner: planner.results,
      wearHistory: wearHistory.results,
    },
  });
});

app.delete('/api/v1/me', async (c) => {
  const user = c.get('user');
  if (!user || !c.env.DB) {
    return c.json(
      { ok: false, error: { code: 'unauthorized', message: 'Please sign in first.' } },
      401,
    );
  }

  // ON DELETE CASCADE removes profile, sessions, media_objects + media_chunks,
  // wardrobe_items, outfits, inspiration, wishlist, planner, consents.
  await c.env.DB.prepare('DELETE FROM user WHERE id = ?').bind(user.id).run();

  const isHttps = new URL(c.req.url).protocol === 'https:';
  for (const cookieHeader of buildClearAuthCookieHeaders(isHttps)) {
    c.header('Set-Cookie', cookieHeader, { append: true });
  }

  return c.json({ ok: true, data: { deleted: true } });
});

// ---------------------------------------------------------------------------
// Private Media Upload / Retrieval / Deletion (D1 Chunked, No Card)
// ---------------------------------------------------------------------------
const VALID_PURPOSES = new Set<MediaPurpose>([
  'garment_original',
  'garment_enhanced',
  'inspiration',
]);

app.post('/api/v1/media', async (c) => {
  const user = c.get('user');
  if (!user || !c.env.DB) {
    return c.json(
      {
        ok: false,
        error: { code: 'unauthorized', message: 'Please sign in to upload.' },
      },
      401,
    );
  }

  const rl = await checkRateLimit(c.env.DB, `upload:${user.id}`, 30, 60);
  if (!rl.allowed) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'rate_limited',
          message: 'Upload rate limit reached. Try again soon.',
        },
      },
      429,
    );
  }

  const formData = await c.req.formData().catch(() => null);
  const file = formData?.get('file');
  const rawPurpose = String(
    formData?.get('purpose') ?? 'garment_original',
  ) as MediaPurpose;
  if (!isUploadedFile(file)) {
    return c.json(
      { ok: false, error: { code: 'missing_file', message: 'Attach an image file.' } },
      400,
    );
  }
  const purpose: MediaPurpose = VALID_PURPOSES.has(rawPurpose)
    ? rawPurpose
    : 'garment_original';

  const bytes = new Uint8Array(await file.arrayBuffer());
  const validation = validateImageUpload(bytes, file.type);
  if (!validation.ok) {
    return c.json(
      { ok: false, error: { code: validation.code, message: validation.message } },
      400,
    );
  }

  const quota = await checkUserStorageQuota(c.env.DB, user.id, bytes.byteLength);
  if (!quota.allowed) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'storage_quota_exceeded',
          message: quota.message,
        },
      },
      413,
    );
  }

  const key = generateSafeMediaKey(purpose, validation.mimeType);
  const storage = new D1ChunkedStorageProvider(c.env.DB, user.id, purpose);
  await storage.putObject(key, bytes.buffer, validation.mimeType);

  return c.json(
    {
      ok: true,
      data: {
        objectKey: key,
        url: `/api/v1/media/${encodeURIComponent(key)}`,
        contentType: validation.mimeType,
        byteSize: bytes.byteLength,
      },
    },
    201,
  );
});

// Private garment cutout endpoint (Cloudflare Images foreground segmentation; never stored in D1)
app.get('/api/v1/media/cutout/:itemId', async (c) => {
  const user = c.get('user');
  if (!user || !c.env.DB) {
    return c.json(
      { ok: false, error: { code: 'unauthorized', message: 'Please sign in.' } },
      401,
    );
  }
  const itemId = c.req.param('itemId');
  const row = await c.env.DB.prepare(
    'SELECT id, original_object_key, enhanced_object_key FROM wardrobe_items WHERE id = ? AND user_id = ?',
  )
    .bind(itemId, user.id)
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

  const key = row.enhanced_object_key ?? row.original_object_key;
  if (!key) {
    return c.json(
      { ok: false, error: { code: 'media_missing', message: 'Garment has no photo.' } },
      404,
    );
  }

  const storage = new D1ChunkedStorageProvider(c.env.DB, user.id, 'garment_original');
  const file = await storage.getObject(key);
  if (!file) {
    return c.json(
      { ok: false, error: { code: 'media_missing', message: 'Image not found.' } },
      404,
    );
  }

  if (c.env.IMAGES) {
    try {
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new Uint8Array(file.body));
          controller.close();
        },
      });
      const result = await c.env.IMAGES.input(
        stream as unknown as Parameters<typeof c.env.IMAGES.input>[0],
      )
        .transform({
          segment: 'foreground',
          width: 640,
          height: 640,
          fit: 'contain',
          background: 'rgba(0,0,0,0)',
        })
        .output({ format: 'image/webp', quality: 82 });

      const transformed = result.response();
      const outputBytes = await transformed.arrayBuffer();
      return new Response(outputBytes, {
        status: transformed.status,
        headers: {
          'Content-Type': transformed.headers.get('content-type') ?? 'image/webp',
          'Cache-Control': 'private, max-age=604800',
          Vary: 'Cookie',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    } catch {
      // segment: 'foreground' is unsupported in local dev — fall back honestly to original
    }
  }

  return new Response(file.body, {
    status: 200,
    headers: {
      'Content-Type': file.contentType,
      'Cache-Control': 'private, max-age=60',
      Vary: 'Cookie',
      'X-Content-Type-Options': 'nosniff',
      'X-Cutout-Fallback': 'true',
    },
  });
});

app.get('/api/v1/media/:key', async (c) => {
  const user = c.get('user');
  if (!user || !c.env.DB) {
    return c.json(
      { ok: false, error: { code: 'unauthorized', message: 'Please sign in.' } },
      401,
    );
  }
  const key = c.req.param('key');
  if (key.includes('..') || key.includes('/') || key.includes('\\')) {
    return c.json(
      { ok: false, error: { code: 'invalid_key', message: 'Invalid media identifier.' } },
      400,
    );
  }

  const storage = new D1ChunkedStorageProvider(c.env.DB, user.id, 'garment_original');
  const file = await storage.getObject(key);
  if (!file) {
    return c.json(
      { ok: false, error: { code: 'not_found', message: 'Image not found.' } },
      404,
    );
  }

  return new Response(file.body, {
    status: 200,
    headers: {
      'Content-Type': file.contentType,
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
});

app.delete('/api/v1/media/:key', async (c) => {
  const user = c.get('user');
  if (!user || !c.env.DB) {
    return c.json(
      { ok: false, error: { code: 'unauthorized', message: 'Please sign in.' } },
      401,
    );
  }
  const storage = new D1ChunkedStorageProvider(c.env.DB, user.id, 'garment_original');
  await storage.deleteObject(c.req.param('key'));
  return c.json({ ok: true, data: { deletedKey: c.req.param('key') } });
});

// Mount domain route groups
app.route('/api/v1/wardrobe', wardrobeRoutes);
app.route('/api/v1', featureRoutes);

app.all('/api/*', (c) => {
  return c.json(
    {
      ok: false,
      error: {
        code: 'not_found',
        message: 'API endpoint not found.',
      },
    },
    404,
  );
});

app.onError((err, c) => {
  console.error('Unhandled API error:', err.message);
  return c.json(
    {
      ok: false,
      error: {
        code: 'internal_error',
        message: 'Something went wrong while processing your request.',
      },
    },
    500,
  );
});

export default {
  fetch: app.fetch,
  async scheduled(_controller: ScheduledController, env: Env) {
    if (env.DB) {
      await pruneExpiredRateLimitBuckets(env.DB);
    }
  },
};
