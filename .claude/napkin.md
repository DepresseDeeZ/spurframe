# Napkin Runbook

## Curation Rules
- Re-prioritize on every read.
- Keep recurring, high-value notes only.
- Max 10 items per category.
- Each item includes date + "Do instead".

## Execution & Validation (Highest Priority)
1. **[2026-12-08] Static export compatibility and Tailwind v4 in Next.js 16**
   Do instead: Keep `output: "export"`, `images: { unoptimized: true }`, AND the `turbopack.rules["*.css"]` loader (`@tailwindcss/turbopack`) in `next.config.ts`, avoid `cacheComponents: true`, and verify compiled CSS in `npm run build` + live browser.
2. **[2026-12-08] Contrast ratios and anti-slop tokens on Warm Ivory (#F7F1E5)**
   Do instead: Never use `#C83E36` or `#D5A94F` as normal-size body text on `#F7F1E5` (4.45:1 fails AA); use `#AE2E27` (5.80:1) for crimson text, `#835F14` (5.17:1) for burnished gold text, and `#FCF6EC` (4.65:1, passes REFLEX 7b pure-white check) on `#C83E36`.
3. **[2026-12-08] Referential stability for useSyncExternalStore snapshots**
   Do instead: Cache parsed arrays from `localStorage` by raw JSON string in `src/lib/storage.ts` so repeated `getSnapshot` calls return the exact same array reference (`===`) instead of triggering React error #185.

## Shell & Command Reliability
1. **[2026-12-08] Windows PowerShell 5.1 syntax**
   Do instead: Use `;` instead of `&&` / `||` in `run_command`, and check `$LASTEXITCODE` when chaining commands.

## Domain Behavior Guardrails
1. **[2026-12-08] Strict single source of truth for SPURFRAME tools**
   Do instead: Derive sidebar category counts, command palette search, drop-zone suggestions, homepage popular/category sections, and `/tools/[slug]` routes exclusively from `src/lib/tools/registry.ts`. Never show unimplemented tools or invented counts.
2. **[2026-12-08] Visual identity without copyrighted characters**
   Do instead: Use the Royal Cobalt (`#1749C9`), Electric Blue (`#367FEA`), Deep Navy (`#101B3A`), Warm Ivory (`#F7F1E5`), Crimson (`#C83E36`), Antique Gold (`#D5A94F`), Ink Black (`#20232D`), and Pale Sky (`#E7EFFB`) palette with original sky/horizon/compass/golden-spiral artwork — never JoJo characters or manga panels.

## User Directives
1. **[2026-12-08] Incremental phases with user approval**
   Do instead: Build Phase 1 ONLY (design system, branding, sidebar + mobile nav, homepage, registry, command palette, 6 real tools), verify build + tests + rendered UI, then stop and ask before Phase 2.
2. **[2026-12-08] Anti-Slop editorial polish and GSAP motion**
   Do instead: Never show literal "φ 1.618" labels, middle-dot meta strings, or em dashes (`—`); break uniform card grids with varied editorial hierarchy, bespoke artwork, and GPU-composited GSAP + ScrollTrigger choreography (`gsap.matchMedia()` for reduced motion).
