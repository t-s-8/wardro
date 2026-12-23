# WARDRO

> **Your wardrobe. Reimagined.**  
> A private, multi-user editorial digital wardrobe and personal styling web application built on Cloudflare's free, no-card stack.

![WARDRO editorial flatlay](./public/images/feature-flatlay.jpg)

WARDRO lets you photograph the clothes you actually own, build a private digital closet, generate grounded outfits using deterministic rules (or optional AI ranking), run wardrobe gap analysis, maintain an intentional shopping wishlist, plan weekly rotations, and walk through a consent-first virtual try-on flow — without fake AI results, scraping, or hidden paid services.

---

## Stack

- **Frontend:** React 19, Vite 6, TypeScript (strict), Tailwind CSS v4, React Router 7, TanStack Query, React Hook Form + Zod, Lucide icons
- **Backend API:** Hono on Cloudflare Workers (`@cloudflare/vite-plugin`)
- **Database & Storage:** Cloudflare D1 (SQLite) + Drizzle ORM + chunked private D1 media storage (`<= 256 KB` rows, **no credit card required** — `R2StorageProvider` remains an optional future swap)
- **Authentication:** Better Auth (email/password, HTTP-only cookies, CSRF origin validation, session revocation, `cf-connecting-ip` rate limits)
- **Quality & Testing:** ESLint, Prettier, Vitest, Playwright, GitHub Actions CI (Node pinned via `.nvmrc` to `22`)

---

## Run Locally (4 Commands)

```bash
# 1. Install dependencies (use Node 22 from .nvmrc)
npm install

# 2. Configure local Worker secret and apply D1 migrations
printf 'BETTER_AUTH_SECRET="%s"\n' "$(openssl rand -base64 32)" > .dev.vars
npm run db:migrate:local

# 3. Start the unified Vite + Cloudflare Worker dev server
npm run dev

# 4. Run full verification (format, lint, typecheck, tests, build)
npm run check
```

Open `http://localhost:5173`. See [SETUP.md](./SETUP.md) for optional remote deployment and provider setup steps.

---

## Environment Variables

Copy [.env.example](./.env.example) to `.dev.vars` (local, gitignored) or set production secrets with `npx wrangler secret put <NAME>`. **Never commit secrets.**

| Variable                    | Required             | Purpose                                                                                                                                                     |
| --------------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`        | **Yes** (≥ 16 chars) | Signs Better Auth session tokens. The Worker throws if missing — no fallback secret exists.                                                                 |
| `BETTER_AUTH_URL`           | Optional             | Canonical origin for auth cookies and redirects (defaults to request origin).                                                                               |
| `GEMINI_API_KEY`            | Optional             | Server-side opt-in garment attribute recognition (`POST /api/v1/wardrobe/:id/analyse`) and outfit ranking. Requires explicit `ai_analysis_opt_in` per user. |
| `GEMINI_MODEL`              | Optional             | Gemini model override (defaults to `gemini-2.5-flash`).                                                                                                     |
| `TRY_ON_API_URL`            | Optional             | HTTPS endpoint for a real virtual try-on provider. Expects JSON with base64 images and returns raw image bytes or `{ imageBase64 }`.                        |
| `TRY_ON_API_KEY`            | Optional             | Bearer token for `TRY_ON_API_URL`.                                                                                                                          |
| `EMAIL_PROVIDER`            | Optional             | Set to `resend` to enable password-reset email delivery.                                                                                                    |
| `EMAIL_API_KEY`             | Optional             | API key for the configured email provider.                                                                                                                  |
| `EMAIL_FROM`                | Optional             | Verified sender address for password-reset emails.                                                                                                          |
| `IMAGE_ENHANCEMENT_API_KEY` | Optional             | Reserved for optional external studio enhancement.                                                                                                          |
| `WEATHER_API_KEY`           | Optional             | Reserved for optional weather context lookup.                                                                                                               |

---

## Honest Limits & Constraints

1. **Cloudflare D1 500 MB Free-Tier Ceiling:** Remote images are stored privately as `<= 256 KB` chunked BLOB rows in D1 so **no payment card is required** (Cloudflare R2 requires a card on file even on its free tier).
   - Client compresses uploads to WebP capped at **~250 KB** before leaving the browser.
   - Server enforces a **1.5 MB max per file** and a **20 MB per-user storage quota** (`413 storage_quota_exceeded`), showing live usage in **Settings** with an **80% warning**.
   - At ~250 KB per photo, 20 MB holds roughly **80 garments per user**; the 500 MB free D1 database covers ~25 heavy users or several hundred light accounts.
2. **Virtual Try-On Requires a Real Provider:** High-quality try-on needs dedicated GPU inference (typically paid). Without `TRY_ON_API_URL` + `TRY_ON_API_KEY`, `POST /api/v1/try-on` records a `failed` row with `provider_not_configured` and returns HTTP `503` — **never a fake preview or fake `202 queued`**.
3. **Password Reset Requires an Email Provider:** Without `EMAIL_PROVIDER` (`resend`), `EMAIL_API_KEY`, and `EMAIL_FROM`, the `"Forgot?"` link is hidden and `/auth?mode=reset` plainly states recovery is disabled.
4. **Rate-Limit Pruning:** A daily Cloudflare Workers cron trigger (`0 3 * * *`) prunes expired `rate_limit_buckets` rows older than 24 hours.
5. **AI Privacy:** Google Gemini's free tier may use prompts/responses to improve models. WARDRO enforces `ai_analysis_opt_in` server-side (`403 ai_opt_in_required`) and never sends personal try-on photographs to Gemini.

---

## Deployment Checklist (No Card Required)

```bash
npx wrangler login
npx wrangler d1 create wardro-db
# Paste the returned database_id into wrangler.jsonc → d1_databases[0].database_id
npx wrangler d1 migrations apply wardro-db --remote
npx wrangler secret put BETTER_AUTH_SECRET
npx wrangler deploy
```

See [DECISIONS.md](./DECISIONS.md) for architecture decisions and [BUGLOG.md](./BUGLOG.md) for resolved bugs.
