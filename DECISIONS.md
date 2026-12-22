# WARDRO — Architecture & Product Decisions Log

## ADR-001: Deployment & API Architecture — Cloudflare Workers with Static Assets + Hono

- **Date:** 2026-12-22
- **Status:** Accepted
- **Context:** The spec prefers Cloudflare's free tier to avoid inactivity pausing (e.g., Supabase Free pausing). Current official Cloudflare documentation (2025/2026) recommends **Workers with Static Assets** over legacy Pages for new full-stack Vite + React + Hono projects.
- **Decision:** Use React + Vite + TypeScript (strict) + `@cloudflare/vite-plugin` + Hono Worker entry (`src/worker/index.ts`) with `assets.not_found_handling: "single-page-application"`.
- **Verified Free-Tier Limits (2025/2026):**
  - Workers Free: 100,000 requests/day, 10 ms CPU/invocation, unlimited static asset serving. **No credit card required.**
  - D1 Free: 5M rows read/day, 100k rows written/day, 5 GB total storage (500 MB/DB max). Fails gracefully on quota rather than billing. **No credit card required.**

## ADR-002: Object Storage — Cloudflare R2 Caveat (Card Required)

- **Date:** 2026-12-22
- **Status:** Open — Checkpoint at Milestone 3
- **Context:** Spec specifies Cloudflare R2 as the target object storage.
- **Verified Fact:** As of 2025/2026, Cloudflare R2 includes 10 GB/month storage, 1M Class A ops, 10M Class B ops, and $0 egress free — **HOWEVER, Cloudflare requires a payment card on file to enable R2** for fraud/KYC verification.
- **Decision:** Build a clean `StorageProvider` abstraction. Use local Wrangler R2 emulation during local development without requiring any card. At Milestone 3 remote deployment, pause and ask the user whether they want to enable R2 (with card on file) or select an alternative no-card storage option. Never enable R2 billing silently.

## ADR-003: Authentication — Better Auth with Cloudflare Workers + D1

- **Date:** 2026-12-22
- **Status:** Accepted (to be wired in Milestone 2)
- **Context:** Better Auth supports Cloudflare Workers + D1 using `nodejs_compat` compatibility flag (or native Node compat on recent compatibility dates), `process.env` bindings, `cf-connecting-ip` for rate-limit IP extraction, `waitUntil` for background tasks, and Drizzle ORM (`drizzle-orm/d1`) or Kysely (`kysely-d1`).
- **Decision:** Use Better Auth + Drizzle ORM (`sqlite` / D1 dialect) with secure HTTP-only cookies, CSRF/origin validation, and explicit `userId` ownership checks in every Hono handler.
- **Email Limitation:** Email verification and password reset delivery require an external email provider. Until the user configures one, UI will truthfully explain that email delivery is not configured rather than faking sent emails.

## ADR-004: AI Provider Abstraction & Gemini Free-Tier Privacy Caveat

- **Date:** 2026-12-22
- **Status:** Accepted
- **Verified Fact:** Google Gemini API offers a **no-card free tier** via Google AI Studio for select Flash/Flash-Lite text/vision models (strict RPM/TPM/RPD caps; returns 429 on quota). However, **on the free tier, Google may use prompts/responses to improve models** (non-training privacy guarantees apply only to paid tiers).
- **Decision:**
  - Never hardcode Gemini calls inside UI components. Use provider interfaces (`VisionProvider`, `TextGenerationProvider`, `ImageEnhancementProvider`, `TryOnProvider`, `FashionInspirationProvider`, `ShoppingProvider`, `WeatherProvider`).
  - **Never** send personal face/body photos from Virtual Try-On to a free-tier training-eligible API.
  - Clearly disclose privacy implications when Gemini free tier is configured for garment attribute estimation (text/garment photos only, opt-in).
  - Keep the entire core app (auth, wardrobe CRUD, image uploads, deterministic outfit engine, gap analysis, planner, wishlist) 100% functional with zero AI keys.

## ADR-005: Package Manager — npm

- **Date:** 2026-12-22
- **Context:** Environment audit shows `node v26.8.1`, `npm 11.19.0`; `pnpm` is not installed.
- **Decision:** Use `npm` with `package-lock.json` for reproducible installs without forcing global tool installations.

## ADR-006: Milestone 1 Client Architecture Before Backend Activation

- **Date:** 2026-12-22
- **Context:** The user requested immediate start on Milestone 1 without waiting for optional credentials or Cloudflare/GitHub authentication.
- **Decision:** Build the complete, interactive Milestone 1 frontend foundation with honest empty states (zero fake user data disguised as real database data), editorial design system, all 15 routed screens, responsive app shell, form validation, and the Hono Worker API skeleton (including `/api/v1/health` and `/api/v1/providers/status`). Backend persistence, authentication sessions, and R2 storage will be wired in Milestones 2–3.

## ADR-007: Virtual Try-On Truthfulness

- **Date:** 2026-12-22
- **Decision:** Build the complete consent, upload, selection, job state, retention, and delete UX around a typed `TryOnProvider` contract. Until a real GPU/API provider is chosen and configured by the user, submitting a try-on job will truthfully report `provider_not_configured` and never display a fabricated preview image.

## ADR-008: No-Card Image Storage Strategy — Chunked D1 `StorageProvider`

- **Date:** 2026-12-22
- **Status:** Accepted (User requested zero card details)
- **Context:** Cloudflare R2 requires a payment card on file even for its free tier. The user explicitly chose options that require no card details.
- **Verified Limits:** Cloudflare D1 Free requires **no card**, provides **500 MB per database** (5 GB total), and enforces a **2 MB max row/BLOB size**.
- **Decision:** Implement `D1ChunkedStorageProvider` behind our `StorageProvider` abstraction:
  - Client resizes garment/try-on images via Canvas (max 1280px, WebP/JPEG) while preserving separate `original` and `enhanced` object keys.
  - Server validates MIME type, extension, magic bytes, and size (max 1.5 MB per stored object).
  - Binary data is split into `≤ 256 KB` chunks inside `media_chunks` linked to `media_objects` (carrying `owner_user_id`, `content_type`, `byte_size`, `created_at`). Listing queries never touch `media_chunks`.
  - Authenticated `GET /api/v1/media/:key` enforces strict `user_id` ownership and returns `Cache-Control: private, max-age=3600` + `X-Content-Type-Options: nosniff`.
  - `R2StorageProvider` remains a documented drop-in adapter if the user ever enables R2 later.
