import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import type { ProviderStatus } from '@shared/schemas';

export interface Env {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  IMAGE_ENHANCEMENT_API_KEY?: string;
  TRY_ON_PROVIDER?: string;
  TRY_ON_API_URL?: string;
  TRY_ON_API_KEY?: string;
  EMAIL_API_KEY?: string;
  WEATHER_API_KEY?: string;
  BETTER_AUTH_SECRET?: string;
}

export const app = new Hono<{ Bindings: Env }>();

app.use(
  '/api/*',
  secureHeaders({
    xContentTypeOptions: 'nosniff',
    xFrameOptions: 'DENY',
    referrerPolicy: 'strict-origin-when-cross-origin',
    crossOriginResourcePolicy: 'same-origin',
  }),
);

function buildProviderStatuses(env: Env): ProviderStatus[] {
  const hasGemini = Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 0);
  const hasEnhancement = Boolean(
    env.IMAGE_ENHANCEMENT_API_KEY && env.IMAGE_ENHANCEMENT_API_KEY.trim().length > 0,
  );
  const hasTryOn = Boolean(
    env.TRY_ON_API_KEY &&
    env.TRY_ON_API_KEY.trim().length > 0 &&
    env.TRY_ON_API_URL &&
    env.TRY_ON_API_URL.trim().length > 0,
  );
  const hasEmail = Boolean(env.EMAIL_API_KEY && env.EMAIL_API_KEY.trim().length > 0);
  const hasWeather = Boolean(
    env.WEATHER_API_KEY && env.WEATHER_API_KEY.trim().length > 0,
  );

  return [
    {
      id: 'database',
      label: 'Cloudflare D1 Database',
      configured: false,
      required: true,
      mode: 'pending_milestone',
      summary:
        'Scheduled for Milestone 2. Schema and versioned migrations will run on Cloudflare D1 (SQLite).',
      cardRequired: 'no',
    },
    {
      id: 'auth',
      label: 'Better Auth (Accounts & Sessions)',
      configured: Boolean(env.BETTER_AUTH_SECRET),
      required: true,
      mode: 'pending_milestone',
      summary:
        'Scheduled for Milestone 2. Email/password auth with secure HTTP-only cookies and ownership enforcement.',
      cardRequired: 'no',
    },
    {
      id: 'storage',
      label: 'Cloudflare R2 Private Object Storage',
      configured: false,
      required: true,
      mode: 'pending_milestone',
      summary:
        'Scheduled for Milestone 3. Local emulation needs no card; remote R2 activation requires a payment card on file.',
      cardRequired: 'yes',
    },
    {
      id: 'vision',
      label: 'Garment Vision Recognition',
      configured: hasGemini,
      required: false,
      mode: hasGemini ? 'active' : 'fallback',
      summary: hasGemini
        ? 'Server-side Gemini vision key detected. Suggestions remain editable and require user confirmation.'
        : 'Not configured. Manual garment attribute entry works without any API key.',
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
        ? 'Server-side text provider available to rank and explain validated outfit pairings.'
        : 'Not configured. Deterministic rule-based outfit matching will run using only your actual wardrobe items.',
      cardRequired: 'no',
    },
    {
      id: 'imageEnhancement',
      label: 'AI Studio Image Enhancement',
      configured: hasEnhancement,
      required: false,
      mode: hasEnhancement ? 'active' : 'fallback',
      summary: hasEnhancement
        ? 'Optional studio enhancement provider configured. Originals are always preserved separately.'
        : 'Not configured. Safe browser-side crop, rotate, and lighting adjustments remain available.',
      cardRequired: 'varies',
    },
    {
      id: 'tryOn',
      label: 'Virtual Try-On Inference',
      configured: hasTryOn,
      required: false,
      mode: hasTryOn ? 'active' : 'not_configured',
      summary: hasTryOn
        ? `Provider configured (${env.TRY_ON_PROVIDER ?? 'custom'}). Results are visual approximations only.`
        : 'Not configured. A dedicated GPU/API try-on provider must be selected and configured before generating previews. No fake images are ever shown.',
      privacyNote:
        'Personal face/body photos must never be sent to training-eligible free-tier APIs.',
      cardRequired: 'yes',
    },
    {
      id: 'inspiration',
      label: 'Fashion Inspiration Sources',
      configured: true,
      required: false,
      mode: 'fallback',
      summary:
        'Supports user-submitted references with attribution. Third-party APIs (e.g., Pinterest) require explicit developer approval; scraping is never used.',
      cardRequired: 'no',
    },
    {
      id: 'shopping',
      label: 'Smart Shopping Feed',
      configured: false,
      required: false,
      mode: 'not_configured',
      summary:
        'No live merchant feed configured. Gap analysis and manual wishlist tracking work without fabricating prices or links.',
      cardRequired: 'varies',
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
      version: '0.1.0',
      milestone: 1,
      status: 'healthy',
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

// Safe error handler — never leak internal stack traces or secrets
app.all('/api/*', (c) => {
  return c.json(
    {
      ok: false,
      error: {
        code: 'not_found',
        message:
          'This API endpoint is not yet active in Milestone 1. Backend persistence and accounts arrive in Milestones 2–3.',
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

export default app;
