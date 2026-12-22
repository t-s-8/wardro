# WARDRO — Antigravity Master Build Specification

**Product:** WARDRO  
**Document:** Final product blueprint + autonomous implementation instructions  
**Audience:** Public, multi-user web application  
**Design:** Premium editorial fashion  
**Primary goal:** Build a secure, responsive, usable AI-powered digital wardrobe and personal styling platform.

---

## 0. Instructions to the Antigravity agent

You are the lead product engineer, architect, UI designer, QA engineer, and implementation agent for WARDRO.

Build the application in the currently opened workspace. Do not stop after creating a plan or a static mockup. Inspect the existing repository first, preserve useful existing work, then implement the product in small, verifiable milestones.

### Operating rules

1. Start by inspecting the repository, installed tools, runtime versions, Git status, existing remote, and current branch. Do not overwrite existing user work.
2. Create and maintain `IMPLEMENTATION_PLAN.md`, `DECISIONS.md`, `SETUP.md`, and `BUGLOG.md`.
3. Implement a genuinely working application, not just a landing page or non-functional dashboard.
4. Work incrementally. After each milestone, run formatting, linting, type checking, unit tests, build, and relevant browser tests. Fix failures before moving on.
5. Run the app locally and inspect it at desktop, tablet, and mobile sizes. Fix clipped content, overlapping elements, broken grids, overflow, inaccessible controls, and inconsistent spacing.
6. Use semantic HTML, keyboard-accessible controls, visible focus states, labels, loading states, empty states, error states, and success feedback.
7. Do not leave dead buttons, fake data presented as real user data, TODO-only core features, or placeholder links in completed flows.
8. If credentials, account connections, billing decisions, OAuth setup, or external approvals are required, stop at that integration boundary and ask the user for the exact action needed. Explain where to obtain the value and where to enter it. Never ask the user to paste secrets into source code or commit them.
9. Prefer free, no-card services and open-source packages. Before adopting a service, verify its current free-tier limits and whether a payment card is required. Do not silently activate paid services.
10. If a provider is unavailable or a free quota is exhausted, show a clear, graceful explanation and keep the rest of the app usable.
11. Never claim an AI image edit or virtual try-on succeeded unless a real provider returned a valid result.
12. Keep a provider abstraction around AI, image processing, storage, and authentication so services can be replaced later.
13. Do not add analytics, trackers, advertising SDKs, or third-party scripts without a clear user need and disclosure.
14. Never expose API keys in browser bundles, client-side environment variables, logs, error messages, screenshots, or Git history.
15. Maintain a short `BUGLOG.md` entry for every significant bug: reproduction, root cause, fix, and regression test.
16. If a requirement is ambiguous, choose the safest sensible implementation, record the decision in `DECISIONS.md`, and continue. Ask the user only when a real external decision or credential is required.

### Autonomy and safety

- You may automatically edit files in this project workspace and run safe local development/test commands according to the user's Antigravity permission settings.
- You must ask before destructive database resets, deleting user data, force-pushing, changing Git remotes, publishing secrets, changing account billing, enabling paid plans, or deploying a production release that could incur charges.
- Do not disable security controls to make tests pass.
- Do not run untrusted shell scripts or pipe remote downloads directly into a shell.
- Do not overwrite `.env`, `.env.local`, credential files, SSH files, or GitHub authentication files.
- Use `.env.example` for variable names and safe dummy values only.

---

## 1. Product definition

WARDRO is a public, multi-user AI wardrobe and personal styling web application.

**Core promise:** Photograph what you own, build a beautiful digital closet, discover outfits from your actual clothes, try them on virtually, understand wardrobe gaps, and shop more intentionally.

### Target users

People who want to organise their clothing, improve their personal style, plan outfits, explore fashion inspiration, and make more informed clothing purchases.

### Main product principles

- A user's real wardrobe is the source of truth.
- AI must not silently invent garments or claim that a user owns something they do not own.
- Enhanced garment images must preserve the real garment's identity and details.
- Recommendations should explain why items work together.
- Virtual try-on is a visual approximation, not a guarantee of exact fit, size, fabric behaviour, or appearance.
- Every account's data and photographs must be private to that account by default.

---

## 2. Required product modules

### A. Public website and onboarding

Build:
- Editorial landing page explaining the product.
- Product feature sections and clear calls to action.
- Sign up, sign in, sign out, password reset, and account settings.
- Responsive navigation and protected application routes.
- First-run onboarding: preferred style, common occasions, optional gender/style presentation preference, location/weather preference (optional), and consent for image processing.
- Let users skip optional profile questions.
- A clear privacy explanation for face/body photographs and uploaded wardrobe images.

Do not require a user to upload a personal photograph to use the ordinary digital wardrobe.

### B. Digital wardrobe

Users can:
- Upload one or more photos of individual clothing items.
- Preview, crop, rotate, and remove a background where supported.
- Save the original image separately from any enhanced image.
- Add/edit/delete clothing records.
- Search, sort, filter, and group items.
- Mark an item as active, archived, favourite, or laundry/unavailable.
- Add notes, brand, purchase date, purchase price, and optional tags.

Clothing categories:
- Tops: T-shirt, shirt, polo, vest/tank, sweater, hoodie, sweatshirt.
- Outerwear: jacket, blazer, coat, overshirt.
- Bottoms: jeans, trousers, chinos, shorts, joggers.
- Footwear: sneakers, formal shoes, boots, sandals.
- Accessories: watch, belt, bag, cap, jewellery, scarf.
- Traditional/occasion wear: kurta, ethnic sets, formalwear, other.
- Allow a custom category.

Clothing attributes:
- Category and subcategory.
- Primary and secondary colours.
- Pattern, fit, style, material (only if known/estimated), season, occasion, formality, warmth.
- User-confirmed vs AI-estimated fields.
- Original image URL and enhanced image URL.
- Created/updated timestamps.

AI recognition must produce editable suggestions. Do not present uncertain fabric or brand identification as fact.

### C. Studio image enhancement

Create an upload pipeline:
1. Validate file type, size, and dimensions.
2. Show upload progress and preview.
3. Preserve the untouched original.
4. Apply safe, non-generative improvements first: orientation correction, crop, background removal if a locally available/open-source implementation is reliable, and restrained lighting/contrast adjustments.
5. Offer optional AI studio enhancement only when an actual configured provider supports it.
6. Show before/after comparison and let the user accept or reject the result.
7. Never replace the original.

**Garment fidelity requirements:** Do not intentionally change the garment's colour, silhouette, logo, buttons, stitching, collar, print, pattern, texture, or other identifying details. If the provider cannot preserve them reliably, label the result as an illustrative enhancement and keep the original as the canonical image.

### D. AI outfit generator

Provide:
- Generate outfits using only the user's available wardrobe items.
- Generate trend-inspired outfits that may identify missing pieces separately.
- Occasion selection: everyday, college, work, formal, party, date, travel, festive, workout, custom.
- Weather/season context where the user enables it and a weather source is configured.
- Style direction: minimal, smart casual, streetwear, classic, formal, relaxed, sporty, experimental, user-defined.
- Number of outfit suggestions.
- Exclusions (do not use selected items, colours, categories).
- Save, favourite, rate, dislike, regenerate, and share an outfit.
- Explain the pairing: colour harmony, silhouette balance, formality, season, occasion.
- Show the exact wardrobe item cards used in each generated outfit.
- Never invent a wardrobe item. Missing pieces must be clearly labelled as shopping suggestions.

Implementation:
- Retrieve the user's wardrobe records from the authenticated database.
- Send only necessary structured attributes to the server-side AI provider.
- Validate AI output against actual wardrobe item IDs.
- Reject any item IDs that do not belong to the current user or current wardrobe.
- Apply deterministic compatibility rules as a baseline; use AI to rank and explain, not as the sole source of truth.
- Add a useful fallback when no AI key is configured: basic rule-based outfit combinations using actual wardrobe records.

### E. AI Virtual Try-On — required product feature

Add a dedicated **Try On** flow.

User flow:
1. Explain what the feature does and its limitations.
2. Ask the user to upload a clear, well-lit photograph of themselves. A full-body, front-facing image is recommended for full-body outfit previews.
3. Let the user crop/position the image and confirm consent to process it.
4. Let the user select one or multiple items from their own wardrobe, or select a saved outfit.
5. Submit the user photo and selected garment references to a configured virtual try-on provider.
6. Display the generated preview, provider status, and limitations.
7. Allow save, delete, and download of the result.
8. Let the user delete their personal photo and generated try-on results independently of wardrobe items.

Privacy and safety:
- Personal photographs are private by default and never public.
- Do not use uploaded personal images for model training.
- Do not expose image URLs publicly if private, signed URLs are supported.
- Do not use a user's photo for any purpose other than the requested try-on.
- Do not create sexualised, deceptive, identity-altering, or non-consensual transformations.
- Do not imply that the image predicts exact fit, body measurements, or real-world garment drape.
- Add retention controls and a clear delete action.
- Do not retain temporary provider payloads longer than necessary.

**Provider reality:** High-quality virtual try-on generally needs a dedicated image model and GPU inference. Do not pretend that an unlimited, reliable, free, no-card hosted model exists. Build a `TryOnProvider` interface and a real integration only after a provider has been selected and credentials/endpoint supplied. Until then, build the complete UI, validation, consent, job states, storage model, and provider configuration screen; clearly show that generation needs configuration. Never substitute a fake generated image.

Suggested interface contract:
- `createTryOnJob({ personImage, garmentImages, garmentMetadata, userId })`
- `getTryOnJob(jobId)`
- `cancelTryOnJob(jobId)` when provider supports cancellation.
- Return typed statuses: `queued`, `processing`, `succeeded`, `failed`, `cancelled`.
- Persist provider job ID and safe error codes, not secrets or raw private payloads.

### F. Fashion inspiration

Build an inspiration discovery module with:
- Curated, licensed, public-domain, or user-submitted reference images.
- Source attribution and a link to the original source where permitted.
- Save/unsave inspiration.
- Analyse a reference look into broad attributes: colours, garment categories, silhouette, layering, occasion, aesthetic.
- Map the look to items already in the user's wardrobe.
- Clearly distinguish owned items from missing suggested items.

Do not scrape Pinterest or bypass its access controls. Do not download, copy, rehost, or use Pinterest images without permission. Pinterest API integration is optional and must only be added after checking current developer access, permissions, terms, and approval requirements. Provide a source-provider interface so lawful sources can be added later.

### G. Wardrobe gap analysis and smart shopping

Analyse the user's actual wardrobe and preferences:
- Missing versatile essentials.
- Overrepresented categories/colours.
- Underrepresented occasions or seasons.
- Missing pieces that would combine with many existing items.
- Duplicates or near-duplicates.
- Suggestions prioritised by versatility, budget, and user preferences.

For every suggested purchase:
- Explain the identified gap.
- Show compatible wardrobe items.
- Estimate the number of plausible new combinations, without exaggerating.
- Allow user to set a budget and preferred shops.
- Save to wishlist, dismiss, or mark purchased.
- Do not fabricate live prices, availability, reviews, or merchant links. Shopping integrations must use a real provider.

### H. Outfit planner and wear history

- Weekly outfit calendar.
- Save outfit to a date/occasion.
- Mark an outfit as worn.
- View wear history.
- Avoid repetitive suggestions using recent history.
- Allow the user to opt out of wear tracking.

### I. Profile and settings

- Display name and optional profile details.
- Style preferences and favourite colours.
- Privacy controls.
- Download/export personal data where feasible.
- Delete account and associated personal data.
- Configure AI providers and inspect feature availability.
- Usage indicators and clear messages when a provider quota is unavailable.

---

## 3. Design system

**Direction:** Luxury editorial fashion, not a generic SaaS dashboard.

Visual language:
- Warm ivory/off-white surfaces.
- Ink/charcoal typography.
- Muted stone, taupe, sand, and restrained accent tones.
- Strong editorial typography hierarchy.
- Large, high-quality garment photography.
- Spacious layouts and precise alignment.
- Thin borders, subtle shadows, restrained transitions.
- No excessive gradients, neon effects, glassmorphism, or clutter.
- Avoid oversized rounded cards everywhere; use varied editorial layouts.
- Mobile-first responsive behaviour.

Create reusable design tokens for:
- Colour palette.
- Type scale.
- Spacing.
- Borders and radii.
- Shadows.
- Breakpoints.
- Focus rings.
- Motion durations.

Required screens:
1. Landing page.
2. Sign up / sign in / password reset.
3. Onboarding.
4. Dashboard.
5. Wardrobe grid and item detail.
6. Add/edit clothing item.
7. AI Stylist / outfit generator.
8. Outfit detail.
9. Virtual Try-On.
10. Inspiration discovery and saved references.
11. Wardrobe insights / gap analysis.
12. Shopping wishlist.
13. Weekly planner and wear history.
14. Profile, privacy, and settings.
15. Provider configuration / service status.

Every screen must have loading, empty, error, and success states where relevant.

---

## 4. Technical architecture — free-first, no-card preference

Use the following as the initial target architecture. Verify current terms and free-tier constraints before setup; do not claim that a free tier is unlimited or guaranteed forever.

### Frontend
- React
- Vite
- TypeScript with strict mode
- Tailwind CSS
- shadcn/ui components where appropriate
- React Router
- TanStack Query for server state
- React Hook Form + Zod for forms and validation
- Lucide icons
- Use accessible, maintainable components.

### Hosting and API
- Cloudflare Pages or Workers Static Assets for the frontend.
- Cloudflare Workers for server-side API.
- Hono as the API router.
- Use Cloudflare's supported deployment adapter and current recommended project structure.
- Do not introduce a long-running server process that needs a paid VM.
- Keep all secrets and provider calls server-side.

### Database
- Cloudflare D1 (SQLite-compatible serverless database).
- Use versioned SQL migrations.
- Add indexes for user IDs, category, colour, timestamps, and common filters.
- All user-owned rows must include an owner/user identifier.
- Enforce ownership in every API operation; never rely only on frontend filtering.
- Use transactions for multi-record changes where supported.
- Add pagination and bounded queries.

### Object storage
- Cloudflare R2 for originals, enhanced images, try-on inputs/results, and inspiration assets where lawful.
- Private-by-default storage.
- Use server-mediated upload or short-lived signed upload mechanisms supported by the chosen setup.
- Validate content type and file size server-side.
- Generate random object keys; never trust user-provided paths.
- Add deletion and retention workflows.
- Avoid storing large image blobs in D1.

### Authentication
- Use Better Auth only if its current Cloudflare Workers + D1 integration is compatible and maintained.
- Implement secure email/password authentication with proper password hashing and session cookies.
- OAuth providers are optional; Google OAuth requires the user to create OAuth credentials and configure redirect URLs.
- Email verification and password-reset email delivery require a configured email provider; if no free/no-card email provider is available, clearly explain the limitation and do not fake email delivery.
- Secure cookies, CSRF protections, origin checks, rate limits, and session revocation.
- Never implement custom cryptography.

### AI provider abstraction
Implement interfaces, not direct provider calls scattered throughout components:
- `VisionProvider`
- `TextGenerationProvider`
- `ImageEnhancementProvider`
- `TryOnProvider`
- `FashionInspirationProvider`
- `ShoppingProvider`
- `WeatherProvider`

Gemini may be the first optional AI provider for supported text/vision features, subject to its current free-tier availability, rate limits, supported inputs, region, and terms. The user must provide the API key in a server-side secret configuration flow. Verify current pricing before activating any feature. Never assume image generation, image editing, or virtual try-on is included in a free quota.

If no provider is configured:
- Keep authentication, wardrobe CRUD, image upload/storage, and basic rule-based outfit matching working.
- Display a clear provider-not-configured message for advanced AI features.
- Do not block the entire application.

### Image handling
- Use browser Canvas APIs for safe local crop, resize, orientation, and basic image adjustments where appropriate.
- Use a maintained open-source background removal library only after checking browser compatibility, bundle size, model licence, and device performance.
- Lazy-load heavy image-processing code.
- Do not run expensive processing on every page load.
- Preserve originals and record processing metadata.

### Why not use Supabase as the default?
Supabase Free projects can pause after a period of low activity. It remains a valid optional future alternative, but the initial design should prefer the Cloudflare architecture to better satisfy the no-inactivity-pause requirement. Recheck current service behaviour before making a final deployment decision.

### Free-tier and no-card policy
- Do not enter a card or enable billing on the user's behalf.
- Do not upgrade a service automatically.
- Before asking the user to create an account, state whether a card is currently required based on official documentation checked at setup time.
- If a provider changes its terms, update `DECISIONS.md` and ask before adopting a paid alternative.
- Add usage limits, file-size limits, request throttling, and user-facing quota errors.
- Free-tier limits are for launch/testing, not a promise of production capacity or uptime SLA.

---

## 5. Suggested data model

Design and migrate a relational schema. Adapt table names to the selected auth library, but preserve the security and ownership model.

### Core tables

**users / auth tables**
- id
- email
- display_name
- created_at
- updated_at

**user_profiles**
- user_id (unique FK)
- style_preferences (validated JSON or normalised child table)
- favourite_colours
- preferred_occasions
- budget_preference
- timezone
- privacy_settings
- created_at
- updated_at

**wardrobe_items**
- id
- user_id
- name
- category
- subcategory
- primary_colour
- secondary_colours
- pattern
- fit
- style
- material
- seasons
- occasions
- formality
- brand
- purchase_price
- purchase_date
- status
- original_object_key
- enhanced_object_key
- ai_attributes_json
- user_confirmed_fields_json
- created_at
- updated_at

**outfits**
- id
- user_id
- title
- occasion
- style
- explanation
- source (`wardrobe_only`, `trend_inspired`, `manual`)
- created_at
- updated_at

**outfit_items**
- outfit_id
- wardrobe_item_id
- position
- role

**inspiration_items**
- id
- user_id
- source_name
- source_url
- image_object_key (only if storing is permitted)
- attribution
- extracted_attributes_json
- created_at

**try_on_jobs**
- id
- user_id
- provider
- provider_job_id
- status
- person_image_object_key
- result_object_key
- selected_item_ids_json
- safe_error_code
- created_at
- completed_at
- expires_at

**shopping_wishlist**
- id
- user_id
- title
- category
- suggested_colours
- reason
- budget
- status
- source_url (nullable; real URL only)
- created_at

**wear_history**
- id
- user_id
- outfit_id
- worn_on
- notes
- created_at

**user_consents**
- id
- user_id
- consent_type
- version
- granted_at
- revoked_at

Add foreign keys, indexes, uniqueness constraints, and deletion rules. Do not store secrets in these tables.

---

## 6. API design

Use authenticated, versioned endpoints. Validate every request and response with schemas.

Example routes:
- `POST /api/v1/wardrobe`
- `GET /api/v1/wardrobe`
- `GET /api/v1/wardrobe/:id`
- `PATCH /api/v1/wardrobe/:id`
- `DELETE /api/v1/wardrobe/:id`
- `POST /api/v1/wardrobe/:id/analyse`
- `POST /api/v1/wardrobe/:id/enhance`
- `POST /api/v1/outfits/generate`
- `POST /api/v1/outfits`
- `GET /api/v1/outfits`
- `DELETE /api/v1/outfits/:id`
- `POST /api/v1/try-on`
- `GET /api/v1/try-on/:jobId`
- `DELETE /api/v1/try-on/:jobId`
- `GET /api/v1/insights/gaps`
- `GET /api/v1/inspiration`
- `POST /api/v1/inspiration`
- `GET /api/v1/wishlist`
- `POST /api/v1/wishlist`
- `GET /api/v1/planner`
- `POST /api/v1/planner`
- `GET /api/v1/me`
- `DELETE /api/v1/me`

Use consistent response envelopes and safe error codes. Add rate limiting for login, uploads, AI requests, and try-on job creation.

---

## 7. Security, privacy, and reliability requirements

- Enforce user ownership on every record and storage object.
- Use server-side secrets only.
- Validate MIME type, file extension, size, and actual decoded image.
- Protect against path traversal, oversized uploads, malformed images, and request abuse.
- Use secure HTTP-only cookies and appropriate SameSite settings.
- Add CSRF/origin protections as appropriate to the auth architecture.
- Add rate limiting and abuse protection.
- Never log passwords, tokens, API keys, private image URLs, or raw personal image payloads.
- Do not expose storage buckets publicly by default.
- Provide account deletion and object cleanup.
- Use safe error messages; detailed internal errors belong only in protected server logs.
- Add security headers and a restrictive Content Security Policy.
- Use dependency auditing and keep packages maintained.
- Do not claim a formal security audit or compliance certification unless actually completed.

---

## 8. Testing and quality gates

Set up:
- ESLint
- Prettier
- TypeScript strict checking
- Vitest unit tests
- API tests with mocked providers
- Playwright end-to-end tests
- Build verification
- Accessibility checks for key screens
- Responsive visual checks

Minimum automated user journeys:
1. Visitor can browse the public landing page.
2. User can register, sign in, sign out.
3. User A cannot read or modify User B's wardrobe records.
4. User can add, edit, filter, and delete a clothing item.
5. User can upload an image and see upload progress/errors.
6. Original and enhanced images remain separate.
7. Outfit generation only uses valid item IDs owned by the signed-in user.
8. Basic outfit generation works without an AI API key.
9. Missing AI configuration produces a useful explanation.
10. Try-on flow validates consent, photo, and selected garments.
11. Try-on does not show a fake result when no provider is configured.
12. User can delete try-on data and account data.
13. Layout works at mobile, tablet, and desktop widths.
14. No critical console errors or uncaught network errors.

Before declaring a milestone complete, run:
- install check
- format check
- lint
- typecheck
- unit tests
- API tests
- production build
- Playwright smoke tests when applicable

Fix bugs rather than suppressing checks. Do not use `any` to silence TypeScript errors unless a documented third-party boundary requires it.

---

## 9. GitHub workflow and automatic commits

First inspect whether this workspace is already a Git repository and whether a remote is configured.

If Git is not authenticated, ask the user to authenticate using GitHub CLI:
```bash
gh auth login
gh auth status
```
Use the browser/device flow. Do not ask the user to paste a personal access token into chat.

If no repository exists, ask the user for the target GitHub repository or permission to create one. Do not guess the repository name or change an existing remote.

### Commit policy

After each completed, tested milestone:
1. Check `git status`.
2. Review the diff.
3. Ensure no `.env*` secrets, credentials, personal photos, generated private assets, build output, or user data are staged.
4. Run relevant checks.
5. Create a concise conventional commit, e.g. `feat(wardrobe): add clothing item management`.
6. Push to a dedicated feature branch only after the user has connected GitHub and approved the repository/branch workflow.
7. Never force-push.
8. Never automatically push untested changes.
9. Never commit directly to `main` unless the user explicitly requests that workflow.
10. If a push is rejected or conflicts occur, stop and explain; do not overwrite remote history.

Create a `.gitignore` that excludes:
- `.env`
- `.env.*` except `.env.example`
- local databases and private uploads
- build artifacts
- logs
- test artifacts containing private images
- OS/editor temporary files

Create a CI workflow that runs lint, typecheck, tests, and build on pull requests and pushes. Use GitHub Actions' provided token and least privilege. Do not add third-party actions without checking their publisher and maintenance status.

### Important limitation

Antigravity cannot guarantee unattended, perpetual background development or automatic GitHub commits when the IDE is closed, the computer is off, credentials expire, or approvals are required. It can work autonomously within an active session and configured permissions. Keep commits reviewable and safe.

---

## 10. Required setup and credential handoff

Create `.env.example` with documented variable names and dummy values. Never place real keys in it.

Create a `SETUP.md` checklist that is updated as integrations are implemented.

Likely user-provided setup items:
- Cloudflare account and project connection.
- Cloudflare account authentication through Wrangler.
- D1 database creation and migration.
- R2 bucket creation and binding.
- Deployment project and domain selection.
- Gemini API key (optional; verify current free tier and region).
- Google OAuth Client ID and Client Secret (optional).
- Email delivery provider credentials (only if email verification/reset email is enabled).
- Virtual try-on provider endpoint/API key (optional; no assumption of free service).
- Pinterest developer credentials (optional and only after approval/terms verification).
- GitHub CLI authentication and repository/branch approval.

Use Cloudflare Wrangler's interactive login where appropriate. Ask the user to perform account sign-in in their own browser. Do not request passwords or recovery codes.

### Secrets handling
- Local development secrets go in ignored `.dev.vars` or `.env.local`, depending on the runtime's supported secret mechanism.
- Production secrets must be stored using the hosting provider's secret management command/UI.
- Never expose secret values back in the UI after saving.
- If the user shares a key in chat by mistake, advise rotating it and configuring it locally/through the provider's secret manager.

### Setup checkpoint behaviour
When a required integration is reached:
1. Explain what it unlocks.
2. Explain whether it is optional or required.
3. State the current free-tier/card requirement only after checking official documentation.
4. Give exact account-console navigation and redirect URL/binding details.
5. Ask the user to complete the step.
6. Resume after the user confirms; do not block unrelated features.

---

## 11. Build sequence

Implement in this order. Do not attempt every advanced integration in one giant change.

### Milestone 0 — Repository and architecture audit
- Inspect workspace and Git.
- Check package manager and installed runtime.
- Create plan, decision log, bug log, setup guide.
- Verify official current Cloudflare, auth, database, storage, and AI provider docs.
- Confirm the architecture and any compatibility issues before scaffolding.

### Milestone 1 — Application foundation
- Scaffold React/Vite/TypeScript.
- Add Tailwind and component system.
- Add routing and editorial design tokens.
- Build responsive landing page and authenticated app shell.
- Add lint, formatting, typecheck, tests, and CI.
- Run all checks and commit.

### Milestone 2 — Backend and accounts
- Set up Cloudflare Worker + Hono.
- Set up D1 and migrations.
- Implement auth and protected routes.
- Add ownership enforcement and security tests.
- Ask user to connect Cloudflare/GitHub when required.
- Run all checks and commit.

### Milestone 3 — Wardrobe CRUD and image storage
- Set up R2.
- Implement secure uploads.
- Build wardrobe grid, filters, item detail, create/edit/delete.
- Preserve originals.
- Add empty/loading/error states.
- Run tests and commit.

### Milestone 4 — AI clothing recognition and studio enhancement
- Add provider interfaces.
- Add optional Gemini vision integration after user configures a key.
- Add safe local image processing.
- Add optional image enhancement provider.
- Validate garment fidelity and user approval.
- Keep manual entry working.
- Run tests and commit.

### Milestone 5 — Outfit generator
- Build deterministic matching baseline.
- Add AI ranking/explanations as an optional provider.
- Validate every returned item ID against the signed-in user's wardrobe.
- Add outfit save/favourite/rating.
- Run tests and commit.

### Milestone 6 — Virtual try-on
- Complete UI, consent, upload, job states, storage, deletion, provider interface.
- Research and compare currently available try-on providers and open-source self-hosting options.
- Present cost/card/hosting requirements to user.
- Integrate only after user selects a provider and supplies configuration.
- Do not ship fake try-on output.
- Run privacy and ownership tests; commit.

### Milestone 7 — Inspiration, gap analysis, wishlist, planner
- Add lawful inspiration sources and attribution.
- Add wardrobe gap logic.
- Add wishlist.
- Add planner and wear history.
- Run tests and commit.

### Milestone 8 — Hardening and release
- Full responsive and accessibility audit.
- Security review.
- Performance optimisation and image lazy loading.
- Rate limits and quota/error UX.
- Production build and end-to-end tests.
- Deployment dry run.
- Ask before production deployment or any action that may incur cost.
- Document launch steps and known limitations.
- Final GitHub push after user-approved workflow.

---

## 12. Acceptance criteria for WARDRO v1

WARDRO v1 is complete only when:

- A new user can register and access a private account.
- Multiple users can use the same deployed application without seeing one another's data.
- A user can upload and manage real wardrobe items.
- Original images are preserved.
- Clothing attributes can be edited.
- Outfit suggestions use only the user's real wardrobe items.
- Basic outfit matching works without a paid AI key.
- AI enhancements are clearly optional and truthful.
- Virtual try-on has a complete, privacy-conscious workflow and a real provider integration before it is advertised as operational.
- Inspiration and shopping features never fabricate external content or live prices.
- Account deletion removes associated private records and images according to documented retention rules.
- Mobile and desktop layouts are usable.
- Automated quality gates pass.
- Git history contains tested, meaningful commits and no secrets.

---

## 13. First action for Antigravity

Begin now:

1. Inspect the current workspace and Git state.
2. Report the detected framework, package manager, runtime, repository status, and existing files.
3. Check current official documentation for Cloudflare Workers/Pages, D1, R2, Better Auth compatibility, and current free-tier constraints.
4. Create `IMPLEMENTATION_PLAN.md`, `DECISIONS.md`, `SETUP.md`, and `BUGLOG.md`.
5. Identify any blockers that genuinely require the user.
6. Start Milestone 1 immediately; do not wait for optional AI keys or try-on credentials.
7. Keep the user informed at meaningful checkpoints, ask for account connections only when needed, and never claim a feature is complete until it has been tested.

**Product identity:** WARDRO  
**Tagline direction:** Your wardrobe. Reimagined.  
**Design direction:** Premium editorial fashion.  
**Primary build rule:** Ship a working, secure, multi-user foundation first; add advanced AI through replaceable providers without compromising privacy or pretending paid inference is free.
