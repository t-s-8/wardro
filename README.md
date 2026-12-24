# WARDRO

> **Your wardrobe. Reimagined.**  
> **Live Demo:** [https://wardro.wardrot-s-8.workers.dev/](https://wardro.wardrot-s-8.workers.dev/)  
> _Note: Everything currently runs on free-tier infrastructure (no paid plans, no card on file), so initial page loads, sign-in, and first-time garment cutout generation may take a moment to wake up and finish._

![WARDRO editorial flatlay](./public/images/feature-flatlay.jpg)

WARDRO is a private, multi-user editorial digital wardrobe and personal styling web application. It lets you photograph the clothes you actually own, catalogue them with a 9-family colour palette (plus custom hex shades), remove garment backgrounds into transparent cutouts, compose outfit cards (`1080×1350` export), generate grounded outfits, run wardrobe gap analysis, maintain an intentional wishlist, and plan weekly rotations — without fake AI results, scraping, or hidden paid services.

---

## The Problem & The Gap

Most people already own plenty of clothes, yet still struggle with the same everyday loop:

- **Morning decision fatigue:** Good pieces sit buried at the back of a closet, so the same small rotation gets worn repeatedly while the rest goes forgotten.
- **Blind shopping & duplicates:** Without a clear view of what you own across colours, categories, and occasions, it is easy to buy another near-identical shirt instead of the one versatile layer that unlocks new outfits.
- **A gap in existing styling apps:** Many wardrobe and styling apps push affiliate shopping feeds, lock basic features behind subscriptions, scrape unpermitted imagery, or rely on generative AI that invents garments you do not own and fakes previews that do not resemble your real clothes.
- **Privacy & honesty gaps:** Users are often forced to hand over personal body photos or send closet images to third-party AI APIs silently without clear opt-in controls or realistic limits.

---

## How WARDRO Solves It

WARDRO starts from a simple rule: **your real closet is the sole source of truth.**

1. **Private Real-Closet Archive:** Upload flat-lay photos of your own garments. Images are resized and compressed in the browser (using iOS-Safari-safe pixel adjustments for brightness and contrast), stored privately per user, and paired with a plain shooting guide. Your untouched original photo is always kept one tap away.
2. **Expressive Colour Catalogue:** A 55-shade palette grouped across **9 families** (`reds`, `pinks`, `oranges`, `yellows`, `greens`, `blues`, `purples`, `browns`, and `neutrals`), plus a collapsible **Custom** native colour picker and hex field for both primary and secondary colours. Legacy colour names map smoothly onto the nearest swatch so saved items never break.
3. **Free Background Removal & Outfit Composition:** Uses Cloudflare Workers Images (`env.IMAGES`) foreground segmentation to produce transparent WebP cutouts on demand (`GET /api/v1/media/cutout/:itemId`) without consuming D1 storage quota. Outfits render on a warm `#F7F5F1` HTML/CSS card with alpha-trimmed bounds and category-proportionate layout — and export cleanly at `1080×1350` (rendered at 2x and downscaled once with canvas shadows).
4. **Grounded Outfit Generation & Gap Insights:** A deterministic outfit engine pairs owned pieces using colour harmony, formality balance, occasion fit, and wear history — working immediately with zero AI keys required. Optional server-side AI ranking validates every returned item ID against your actual wardrobe so it can never hallucinate garments.
5. **Intentional Planning & Lawful Inspiration:** Save attributed inspiration links (no scraping), track gap-driven wishlist items with your own budgets and links, schedule upcoming looks on the planner, and log wear history to reduce repetition.
6. **Privacy-First & Honest UI:** Every account is isolated via HTTP-only session cookies, optional AI photo analysis requires explicit per-user opt-in (`403` otherwise), and full JSON data export + permanent cascading account deletion live in Settings. Developer diagnostics are stripped from the user interface; `/api/v1/health` remains strictly for monitoring, and `/api/v1/capabilities` exposes plain feature-availability booleans only.

---

## Potential of the Application

WARDRO is built on clean, modular adapters (`StorageProvider`, `EmailProvider`, `VisionProvider`, `TextGenerationProvider`) so it can grow naturally without losing its honesty or privacy model:

- **Cost-per-wear & sustainability analytics:** Combining wear history with optional purchase prices to highlight best-value garments and underused pieces before buying anything new.
- **Capsule & travel packing lists:** Generating minimal packing lists from owned items for multi-day trips, weather ranges, and occasions.
- **Weather-aware daily styling:** Connecting optional live forecast data to suggest appropriate layers and fabrics automatically for the user's city.
- **Scalable media storage:** Swapping `D1ChunkedStorageProvider` for `R2StorageProvider` (or equivalent object storage) to support larger closets and faster global cutout caching as user volume grows.
- **Richer colour & fabric matching:** Expanding harmony scoring from named colour families into true perceptual hex-distance palettes (complementary, analogous, and tonal matching) using the custom hex data already captured.
- **Optional email verification & shared lookbooks:** Turning on verified-sender email flows and opt-in read-only share links for outfits without compromising private-by-default closets.

---

## Stack

- **Frontend:** React 19, Vite 6, TypeScript (strict), Tailwind CSS v4, React Router 7, TanStack Query, React Hook Form + Zod, Lucide icons
- **Backend API:** Hono on Cloudflare Workers (`@cloudflare/vite-plugin`)
- **Images & Composition:** Cloudflare Workers Images binding (`env.IMAGES`) for foreground segmentation cutouts + HTML/CSS outfit card + 2x Canvas export (`1080×1350`)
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

| Variable                    | Required             | Purpose                                                                                                                                                                    |
| --------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`        | **Yes** (≥ 16 chars) | Signs Better Auth session tokens. The Worker throws if missing — no fallback secret exists.                                                                                |
| `BETTER_AUTH_URL`           | Optional             | Canonical origin for auth cookies and redirects (defaults to request origin).                                                                                              |
| `GEMINI_API_KEY`            | Optional             | Server-side opt-in garment attribute recognition (`POST /api/v1/wardrobe/:id/analyse`) and outfit ranking. Requires explicit `ai_analysis_opt_in` per user.                |
| `GEMINI_MODEL`              | Optional             | Gemini model override (defaults to `gemini-2.5-flash`).                                                                                                                    |
| `EMAIL_PROVIDER`            | Optional             | Set to `resend` or `brevo` to enable password-reset email delivery.                                                                                                        |
| `EMAIL_API_KEY`             | Optional             | API key for the configured email provider (for Brevo, use a **v3 API key**, not an SMTP key).                                                                              |
| `EMAIL_FROM`                | Optional             | Verified sender address for password-reset emails (e.g. `WARDRO <address@gmail.com>`). For Brevo, this exact sender address must be verified in the Brevo dashboard first. |
| `IMAGE_ENHANCEMENT_API_KEY` | Optional             | Reserved for optional external studio enhancement.                                                                                                                         |
| `WEATHER_API_KEY`           | Optional             | Reserved for optional weather context lookup.                                                                                                                              |

---

## Honest Limits & Constraints

1. **Free-Tier Performance & Load Times:** Every service currently runs on free tiers (Cloudflare Workers, D1, and Images binding). Cold starts, database queries, and on-demand foreground cutouts may take a moment to load — especially the first time a garment cutout is generated.
2. **Cloudflare D1 500 MB Free-Tier Ceiling:** Remote images are stored privately as `<= 256 KB` chunked BLOB rows in D1 so **no payment card is required** (Cloudflare R2 requires a card on file even on its free tier).
   - Client compresses uploads to WebP capped at **~250 KB** before leaving the browser.
   - Server enforces a **1.5 MB max per file** and a **20 MB per-user storage quota** (`413 storage_quota_exceeded`), showing live usage in **Settings** with an **80% warning**.
   - At ~250 KB per photo, 20 MB holds roughly **80 garments per user**; the 500 MB free D1 database covers ~25 heavy users or several hundred light accounts. Cutouts are served on demand and never stored in D1.
3. **Cutout Quality Depends on Photos:** Best results come from one item laid flat on a plain contrasting surface filling the frame. Hangers, mannequins, or busy backgrounds can survive segmentation, which is why original photos stay one tap away. Local dev falls back to the original image because `segment: "foreground"` requires a deployed Worker.
4. **No Virtual Try-On:** Virtual try-on is not part of this product.
5. **Password Reset Requires an Email Provider:** Without `EMAIL_PROVIDER` (`resend` or `brevo`), `EMAIL_API_KEY`, and `EMAIL_FROM`, the `"Forgot?"` link is hidden and `/auth?mode=reset` plainly states recovery is not available yet. When using Brevo, the sender address in `EMAIL_FROM` must be verified in the Brevo dashboard first or Brevo will reject sends.
6. **Rate-Limit Pruning:** A daily Cloudflare Workers cron trigger (`0 3 * * *`) prunes expired `rate_limit_buckets` rows older than 24 hours.
7. **AI Privacy:** Google Gemini's free tier may use prompts/responses to improve models. WARDRO enforces `ai_analysis_opt_in` server-side (`403 ai_opt_in_required`).
8. **Monitoring Endpoint Only:** `GET /api/v1/health` remains available for uptime checks, while all developer-facing status pages (`/providers`, `/api/v1/providers/status`) have been removed from the app. The client queries `GET /api/v1/capabilities` for plain feature-availability booleans only.

---

## Deployment Checklist (No Card Required)

```bash
npx wrangler login
npx wrangler d1 create wardro-db
# Paste the returned database_id into wrangler.jsonc → d1_databases[0].database_id
npx wrangler d1 migrations apply wardro-db --remote
npx wrangler secret put BETTER_AUTH_SECRET
npm run build && npx wrangler deploy
```

See [DECISIONS.md](./DECISIONS.md) for architecture decisions and [BUGLOG.md](./BUGLOG.md) for resolved bugs.
