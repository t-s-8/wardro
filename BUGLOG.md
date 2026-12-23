# WARDRO — Bug Log

Record every significant bug discovered during development and testing with reproduction steps, root cause, fix, and regression test.

---

## BUG-001: Double-nested `dist/client/client` output with `@cloudflare/vite-plugin`

- **Date:** 2026-12-22
- **Reproduction:** Run `npm run build` with `build.outDir: 'dist/client'` in `vite.config.ts`.
- **Root Cause:** `@cloudflare/vite-plugin` automatically places client assets in `<outDir>/client` and worker output in `<outDir>/<workerName>`, causing double nesting (`dist/client/client`) that mismatches `wrangler.jsonc` (`assets.directory: "./dist/client"`).
- **Fix:** Removed explicit `outDir: 'dist/client'` in `vite.config.ts` so Vite outputs `dist/client/` and `dist/wardro/`.
- **Regression Check:** Verified `npm run build` writes `dist/client/index.html` and `dist/wardro/index.js`.

## BUG-002: Tablet (`768px`) header navigation wrapping and logo proximity

- **Date:** 2026-12-22
- **Reproduction:** Load `/` at `768x1024` viewport width.
- **Root Cause:** `PublicHeader` switched from mobile menu to horizontal desktop links at `md` (`768px`), where 6 uppercase links + CTA button lacked horizontal space, wrapping `"SYSTEM STATUS"` and `"SIGN IN"` into two lines near `WARDRO`.
- **Fix:** Switched desktop nav breakpoint from `md:` to `lg:` (`1024px+`), added `whitespace-nowrap` to nav items, tightened `BrandMark` dot gap, and switched `body` from `overflow-x: hidden` to `overflow-x: clip`.
- **Regression Check:** Re-captured `tablet-landing.png` and verified clean single-row header with zero wrapping.

## BUG-003: Deleted account cookie stayed accepted during 5-minute Better Auth `cookieCache`

- **Date:** 2026-12-23
- **Reproduction:** Sign up, call `DELETE /api/v1/me`, then replay the old cookie against `GET /api/v1/me` — returned `200` instead of `401`.
- **Root Cause:** Better Auth `session.cookieCache` was enabled for 5 minutes, allowing `getSession()` to trust the signed cookie cache even after the `user` and `session` rows were deleted by cascade.
- **Fix:** Disabled `session.cookieCache` in `src/worker/lib/auth.ts` AND added `Set-Cookie: ...; Max-Age=0` headers in `DELETE /api/v1/me` (`buildClearAuthCookieHeaders`).
- **Regression Check:** Live E2E confirmed `DELETE /api/v1/me` clears cookies and replaying the old cookie immediately returns `401`.
