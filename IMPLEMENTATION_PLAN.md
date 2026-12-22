# WARDRO — Implementation Plan

> Last updated: 2026-12-22
> Authoritative spec: [WARDRO-ANTIGRAVITY-MASTER-BUILD-SPEC.md](./WARDRO-ANTIGRAVITY-MASTER-BUILD-SPEC.md)

## Status Legend

- `[ ]` Not started
- `[~]` In progress
- `[x]` Completed and verified
- `[!]` Blocked on user action / external credentials

---

## Milestone 0 — Repository and Architecture Audit `[x]`

- [x] Inspect workspace contents (only `WARDRO-ANTIGRAVITY-MASTER-BUILD-SPEC.md` present)
- [x] Check Git status (not yet initialized), runtime (`node v26.8.1`, `npm 11.19.0`, `git 2.39.5`)
- [x] Check optional CLI tools (`pnpm`: absent, `gh`: absent, `wrangler`: absent locally)
- [x] Verify official docs for Cloudflare Workers Static Assets + Vite + React + Hono
- [x] Verify free-tier & card requirements for Cloudflare Workers, D1, R2, and Gemini API
- [x] Verify Better Auth compatibility with Cloudflare Workers + D1 (`nodejs_compat`, `cf-connecting-ip`, Drizzle/Kysely adapter)
- [x] Create `IMPLEMENTATION_PLAN.md`, `DECISIONS.md`, `SETUP.md`, `BUGLOG.md`

## Milestone 1 — Application Foundation `[x]`

- [x] Initialize project structure (React 19, Vite, TypeScript strict, Tailwind CSS, React Router, TanStack Query, React Hook Form + Zod, Lucide icons)
- [x] Configure Cloudflare Workers + Hono skeleton (`src/worker/index.ts`, `wrangler.jsonc`, `@cloudflare/vite-plugin`)
- [x] Configure luxury editorial design tokens (CSS variables + Tailwind theme: warm ivory, charcoal ink, stone, taupe, sand, serif/sans editorial hierarchy)
- [x] Build public editorial landing page with responsive navigation, feature sections, privacy/truthfulness commitments, and CTAs
- [x] Build Auth screens (sign up, sign in, password reset UI with truthful email-provider notice)
- [x] Build Onboarding flow (skippable preferences, optional weather/location, image processing consent)
- [x] Build authenticated App Shell (responsive sidebar/drawer + mobile nav) and all 15 required screen routes with proper empty, loading, error, and success states
- [x] Configure ESLint, Prettier, Vitest, Playwright config, and GitHub Actions CI workflow (`.github/workflows/ci.yml`)
- [x] Run format check, lint, typecheck, unit tests, production build, and headless Chrome visual inspection (desktop, tablet, mobile)
- [!] GitHub commit/push deferred until user installs/authenticates `gh` CLI and approves target repository and branch workflow (see `SETUP.md`)

## Milestone 2 — Backend and Accounts `[~]`

- [ ] Wire Cloudflare D1 schema & versioned SQL migrations (`users`/auth tables, `user_profiles`, `wardrobe_items`, `outfits`, `outfit_items`, `inspiration_items`, `try_on_jobs`, `shopping_wishlist`, `wear_history`, `user_consents`)
- [ ] Integrate Better Auth with D1 (secure HTTP-only cookies, CSRF/origin checks, `cf-connecting-ip` rate limits, session revocation)
- [ ] Implement `/api/v1/me` (GET, PATCH, DELETE with full data export & cleanup)
- [ ] Enforce server-side ownership on every protected route
- [ ] Add API tests including cross-user access denial (User A vs User B)
- [ ] Setup checkpoint: Ask user to authenticate Wrangler (`npx wrangler login`) & create D1 database if deploying remotely

## Milestone 3 — Wardrobe CRUD and Image Storage `[ ]`

- [ ] Implement storage provider abstraction (`StorageProvider`) with local dev/R2 adapter
- [ ] Implement server-side upload validation (MIME type, extension, magic bytes, file size, dimensions, random object keys)
- [ ] Separate `original_object_key` and `enhanced_object_key`
- [ ] Build Wardrobe Grid, search/sort/filter/group, Item Detail, Add/Edit/Delete clothing item
- [ ] Support custom categories, status (`active`, `archived`, `favourite`, `laundry`), tags, notes, brand, purchase metadata, user-confirmed vs AI-estimated fields
- [ ] Setup checkpoint: Confirm R2 activation (note: Cloudflare R2 requires a payment card on file even on free tier) or alternate storage provider before remote R2 deployment

## Milestone 4 — AI Clothing Recognition and Studio Enhancement `[ ]`

- [ ] Add provider interfaces (`VisionProvider`, `ImageEnhancementProvider`, `TextGenerationProvider`)
- [ ] Build safe client-side Canvas image pipeline (crop, rotate, resize, restrained lighting/contrast adjustments)
- [ ] Add lazy-loaded open-source background removal option (after license & bundle size check)
- [ ] Add before/after comparison UI with accept/reject (never overwrite original)
- [ ] Add optional server-side Gemini vision provider (only active when `GEMINI_API_KEY` secret is configured)
- [ ] Ensure manual entry works seamlessly with zero AI keys

## Milestone 5 — Outfit Generator `[ ]`

- [ ] Implement deterministic compatibility rule engine (colour harmony, season, formality, occasion, category balance, exclusions, wear-history diversity)
- [ ] Add optional AI ranking & explanation layer (`TextGenerationProvider`)
- [ ] Strictly validate returned item IDs against authenticated user's wardrobe records
- [ ] Support `wardrobe_only` and `trend_inspired` modes (missing pieces clearly labelled as shopping suggestions)
- [ ] Save, favourite, rate, dislike, regenerate, and share outfits
- [ ] Verify outfit generation works with zero AI API key

## Milestone 6 — Virtual Try-On `[ ]`

- [ ] Complete dedicated Try-On UI, privacy notice, limitations disclaimer, photo upload/crop, consent flow, garment/outfit picker, job status lifecycle (`queued`, `processing`, `succeeded`, `failed`, `cancelled`), delete/download controls
- [ ] Add `TryOnProvider` interface with strict server-side privacy/retention controls
- [ ] Research and compare current hosted try-on APIs & self-hosted open-source options (pricing, card requirements, privacy/no-training guarantees)
- [ ] Present options to user; integrate real provider ONLY after user selects and configures credentials
- [ ] Never display fake generated try-on images

## Milestone 7 — Inspiration, Gap Analysis, Wishlist, Planner `[ ]`

- [ ] Add `FashionInspirationProvider` interface + user-submitted/licensed curated references with source attribution & link
- [ ] Analyse look attributes and map to owned vs missing items (zero Pinterest scraping)
- [ ] Implement deterministic Wardrobe Gap Analysis engine (missing versatile essentials, overrepresented categories/colours, underrepresented occasions/seasons, duplicates)
- [ ] Implement Shopping Wishlist (budget, preferred shops, status, never fabricate live prices/links)
- [ ] Implement Weekly Outfit Planner & Wear History (with wear tracking opt-out)

## Milestone 8 — Hardening and Release `[ ]`

- [ ] Full responsive audit (mobile 390px, tablet 768px, desktop 1440px)
- [ ] Full accessibility audit (keyboard navigation, focus rings, ARIA labels, contrast)
- [ ] Security headers, restrictive CSP, rate limiting, dependency audit
- [ ] Performance review (code splitting, lazy loading heavy image libs)
- [ ] Full Playwright E2E suite for all 14 minimum user journeys
- [ ] Production build & deployment dry run (ask user before production deploy or any cost-incurring action)
