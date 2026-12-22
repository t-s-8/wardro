# WARDRO — Setup & Credential Handoff Checklist

> Never paste real API keys, tokens, or passwords into source code or commit them to Git.
> Local development secrets belong in `.dev.vars` (for Wrangler/Worker) or `.env.local` (never committed).
> Production secrets must be stored via `npx wrangler secret put <NAME>`.

## Local Development Prerequisites

- [x] Node.js (`v26.8.1` detected)
- [x] npm (`11.19.0` detected)
- [x] Git (`2.39.5` detected)
- [ ] Run `npm install` after scaffolding (Milestone 1)

## External Setup Checklist (Required only at corresponding milestones)

### 1. GitHub CLI & Repository Connection (Required before remote push)

- **Status:** `gh` CLI is **not currently installed** and this folder is **not yet a Git repository**.
- **Unlocks:** Automated CI via GitHub Actions and pushing tested milestone commits to a feature branch.
- **Card required?** No (GitHub Free).
- **Steps when ready:**
  1. Install GitHub CLI (e.g., `brew install gh`)
  2. Authenticate via browser/device flow: `gh auth login`
  3. Verify: `gh auth status`
  4. Provide your target repository URL or approve creating a new repo and branch workflow (e.g. `feat/milestone-1-foundation`).

### 2. Cloudflare Account & Wrangler Auth (Required at Milestone 2 for remote deploy)

- **Status:** Not yet connected. Local dev works offline with Wrangler local emulation.
- **Unlocks:** Remote Workers deployment and Cloudflare D1 database hosting.
- **Card required?** **No** for Workers Free (100k req/day) and D1 Free (5M reads/day, 100k writes/day, 500 MB/DB).
- **Steps when ready:**
  1. Sign up/in at https://dash.cloudflare.com
  2. Run `npx wrangler login` in terminal to authenticate in your browser.
  3. Create D1 database: `npx wrangler d1 create wardro-db` and add binding to `wrangler.jsonc`.
  4. Generate and set auth secret: `npx wrangler secret put BETTER_AUTH_SECRET`

### 3. Cloudflare R2 Object Storage (Required at Milestone 3 for remote image storage)

- **Status:** Local R2 emulation works without a card.
- **Unlocks:** Private, zero-egress cloud object storage for garment photos and try-on assets.
- **Card required?** **YES** — Cloudflare requires a payment card on file to activate R2 (even though 10 GB/mo, 1M Class A ops, 10M Class B ops, and egress are free).
- **Steps when ready:** Decide whether to activate R2 in Cloudflare Dashboard → R2, or choose an alternative storage provider via `StorageProvider`.

### 4. Google Gemini API Key (Optional — Milestone 4/5)

- **Status:** Not configured. App remains fully usable without it (manual entry + deterministic outfit engine).
- **Unlocks:** Optional AI garment attribute suggestions and outfit ranking/explanations.
- **Card required?** **No** for Flash/Flash-Lite free tier via Google AI Studio (strict rate limits; **free tier data may be used by Google to improve models — do not send personal try-on photos**).
- **Steps when ready:**
  1. Open https://aistudio.google.com/apikey
  2. Create an API key.
  3. Add locally to `.dev.vars`: `GEMINI_API_KEY="your-key"`
  4. In production: `npx wrangler secret put GEMINI_API_KEY`

### 5. Virtual Try-On Provider (Optional — Milestone 6)

- **Status:** Not configured. UI clearly reports configuration required and never generates fake results.
- **Unlocks:** Real virtual try-on preview generation.
- **Card required?** Typically **yes** (GPU inference services are generally paid/usage-billed). Provider comparison will be presented before selecting one.

### 6. Google OAuth Credentials (Optional — Milestone 2+)

- **Status:** Not configured (email/password auth is primary).
- **Unlocks:** Sign in with Google.
- **Variables:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (set in `.dev.vars` / Wrangler secrets).

### 7. Email Delivery Provider (Optional — Milestone 2+)

- **Status:** Not configured. Password reset & verification flows truthfully indicate email delivery is awaiting configuration.
- **Unlocks:** Sending verification and password reset emails.
