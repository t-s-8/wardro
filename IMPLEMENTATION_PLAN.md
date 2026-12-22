# WARDRO — Implementation Plan

> Last updated: 2026-12-22
> Authoritative spec: [WARDRO-ANTIGRAVITY-MASTER-BUILD-SPEC.md](./WARDRO-ANTIGRAVITY-MASTER-BUILD-SPEC.md)
> Storage policy: **No-card default** (`D1ChunkedStorageProvider` on Cloudflare D1 Free; R2 remains an optional drop-in adapter)

## Status Legend

- `[x]` Completed and verified
- `[!]` Optional external setup / user decision required for production or paid features

---

## Milestone 0 — Repository and Architecture Audit `[x]`

- [x] Workspace audit, runtime checks, Cloudflare/Better Auth/Gemini/R2 docs verification
- [x] Created `IMPLEMENTATION_PLAN.md`, `DECISIONS.md`, `SETUP.md`, `BUGLOG.md`

## Milestone 1 — Application Foundation `[x]`

- [x] React 19, Vite 6, TypeScript strict, Tailwind CSS v4, React Router, TanStack Query, React Hook Form + Zod, Lucide icons
- [x] Editorial luxury design system, bespoke illustrative brand photography, all 15 screen routes
- [x] ESLint, Prettier, Vitest, Playwright config, GitHub Actions CI
- [x] Committed & pushed to `t-s-8/wardro` on branch `feat/milestone-1-foundation`

## Milestone 2 — Backend and Accounts `[x]`

- [x] Versioned SQL migration ([0001_initial_schema.sql](./migrations/0001_initial_schema.sql)) applied to local D1 (`35 commands executed`)
- [x] Better Auth + Drizzle ORM (`drizzle-orm/d1`) with HTTP-only cookies, CSRF/origin validation, `cf-connecting-ip` rate limits
- [x] `/api/v1/me` (GET, PATCH, JSON export, cascading DELETE)
- [x] Live multi-user E2E verification confirming User B cannot access User A's records or images

## Milestone 3 — Wardrobe CRUD and No-Card Private Image Storage `[x]`

- [x] `D1ChunkedStorageProvider` (no credit card required; `≤ 256 KB` chunks, max `1.5 MB`/image, magic-byte validation)
- [x] Private `POST /api/v1/media`, `GET /api/v1/media/:key`, `DELETE /api/v1/media/:key` with strict `user_id` ownership
- [x] Full Wardrobe CRUD (`GET/POST/PATCH/DELETE /api/v1/wardrobe`) with search, filter, sort, status toggles, and separate `original_object_key` / `enhanced_object_key`

## Milestone 4 — AI Clothing Recognition and Studio Enhancement `[x]`

- [x] Typed provider interfaces + optional server-side `GeminiVisionProvider` (`POST /api/v1/wardrobe/:id/analyse`)
- [x] Safe client-side Canvas image processor (`processImageWithCanvas`: resize, rotate, brightness, contrast saved separately)
- [x] Manual entry works seamlessly with zero AI keys

## Milestone 5 — Outfit Generator `[x]`

- [x] Deterministic rule engine (colour harmony, formality balance, occasion match, exclusions, recent wear-history penalty)
- [x] Optional `GeminiTextProvider` ranking & explanations with strict owned-ID validation
- [x] `wardrobe_only` and `trend_inspired` modes (missing pieces clearly labelled as shopping suggestions)
- [x] Save, list, view detail, favourite, rate, delete outfits

## Milestone 6 — Virtual Try-On `[x]`

- [x] Full consent-first UI, garment selector, job history, delete action, and backend job routes (`/api/v1/try-on`)
- [x] Truthful `provider_not_configured` (HTTP `503`) status when no GPU/API provider is connected — **zero fake previews**
- [!] Real try-on inference requires selecting & configuring a dedicated (typically paid/card) provider in Milestone 6+

## Milestone 7 — Inspiration, Gap Analysis, Wishlist, Planner `[x]`

- [x] Lawful user-submitted attributed inspiration board (`/api/v1/inspiration`, zero scraping)
- [x] Deterministic Wardrobe Gap Analysis engine (`/api/v1/insights/gaps`)
- [x] Shopping Wishlist CRUD with status tracking (`/api/v1/wishlist`, zero fabricated prices/links)
- [x] Weekly Outfit Planner & Wear History with opt-out respected (`/api/v1/planner`, `PATCH /api/v1/planner/:id/worn`)

## Milestone 8 — Hardening and Release Readiness `[x]`

- [x] Strict magic-byte image validation, dangerous URL rejection, rate limits, security headers, zero secret leakage
- [x] 20 / 20 unit & security tests passing (`schemas`, `security`, `engines`, `worker`)
- [x] Live multi-user E2E verification passing across all core journeys (including cascading account deletion)
- [x] 11-route headless Chrome overflow & console error check
- [!] Production remote deploy requires `npx wrangler login` (no card needed for Workers Free + D1 Free), creating remote D1 DB, and setting `BETTER_AUTH_SECRET`
