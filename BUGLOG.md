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
