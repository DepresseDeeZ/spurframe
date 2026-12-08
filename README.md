# SPURFRAME

**Tagline:** Tools with precision. Creativity without limits.

SPURFRAME is a privacy-first browser toolbox and creative workspace built with Next.js App Router (static export), TypeScript, Tailwind CSS, Motion, Fuse.js, and browser-local storage (IndexedDB via `idb` and `localStorage`).

## Phase 1 Scope (Implemented)

- **Design System (`DESIGN.md`, `src/app/globals.css`)**: Royal Cobalt (`#1749C9`), Electric Blue (`#367FEA`), Deep Navy (`#101B3A`), Warm Ivory (`#F7F1E5`), Crimson (`#C83E36`), Antique Gold (`#D5A94F`), and Ink Black (`#20232D`) tokens with light & dark mode, WCAG AA contrast verification, `Cormorant Garamond` + `Plus Jakarta Sans` + `JetBrains Mono` typography, and `1.618` golden-ratio proportions.
- **Navigation & Responsive Shell**: Fixed desktop sidebar with 12 category counts derived from `src/lib/tools/registry.ts`, compact mobile top bar, and mobile bottom tab bar.
- **Command Palette (`Ctrl/Cmd + K`)**: Fuzzy search powered by `fuse.js` with keyboard arrow/Enter/Escape navigation.
- **Homepage**: Hero with original Royal Horizon & Golden Spiral SVG artwork, Drop Anything zone (drag/drop, file picker, `Ctrl+V` paste + IndexedDB staging), Quick Actions, Recent & Favorites, Categories, Active Browser Tools, Privacy ledger, FAQ, and Footer.
- **Six Functional Local Tools**:
  1. Image Compress (`/tools/compress-image`)
  2. PDF Merge (`/tools/merge-pdf`)
  3. JSON Formatter (`/tools/json-formatter`)
  4. JWT Decoder (`/tools/jwt-decoder`)
  5. Contrast Checker (`/tools/contrast-checker`)
  6. QR Generator (`/tools/qr-generator`)

## Setup & Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Tests & Verification

```bash
npm test
npm run lint
npm run build
```

`npm run build` outputs a static site to `out/` (`output: "export"` in `next.config.ts`).

## Static Deployment Notes

Host `out/` on any static host (Vercel, Cloudflare Pages, Netlify, GitHub Pages). For strict Content Security Policy headers, configure your host to send:

```text
default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self';
```
