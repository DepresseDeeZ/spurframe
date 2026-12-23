# SPURFRAME

[![Live Demo](https://img.shields.io/badge/demo-spurframe.umangraval.me-1749C9?style=flat-square)](https://spurframe.umangraval.me/)
[![Next.js](https://img.shields.io/badge/Next.js-App%20Router-000000?style=flat-square)](https://nextjs.org)
[![Tools](https://img.shields.io/badge/browser%20tools-523%20local-D5A94F?style=flat-square)](#tool-catalog)

**Tagline:** Tools with precision. Creativity without limits.

Live app: **[https://spurframe.umangraval.me/](https://spurframe.umangraval.me/)**

SPURFRAME is a local-first browser toolbox and creative workspace built with Next.js App Router, TypeScript, Tailwind CSS, Motion, Fuse.js, and browser-local storage (IndexedDB via `idb` and `localStorage`).

> **Privacy caveat:** The **523 local browser tools** process files and text strictly in browser memory with no account, analytics SDK, or tracking. The one exception is **Link Studio**: when you paste a video URL, it sends that URL to `/api/link-studio`, which forwards it server-side to a configured third-party **RapidAPI** provider (`RAPIDAPI_HOST`, default `social-download-all-in-one.p.rapidapi.com`) for metadata and format lookup. See [src/app/privacy/page.tsx](src/app/privacy/page.tsx).

## Demo Video (30s)

[![Watch the SPURFRAME demo video](docs/media/spurframe-demo-poster.jpg)](docs/media/SPURFRAME_Demo.mp4)

**[Watch / Download `SPURFRAME_Demo.mp4`](docs/media/SPURFRAME_Demo.mp4)** (`2560x1440`, `30s`).

## Tool Catalog

- **Design System (`DESIGN.md`, `src/app/globals.css`)**: Royal Cobalt (`#1749C9`), Electric Blue (`#367FEA`), Deep Navy (`#101B3A`), Warm Ivory (`#F7F1E5`), Crimson (`#C83E36`), Antique Gold (`#D5A94F`), and Ink Black (`#20232D`) tokens with light & dark mode, WCAG AA contrast verification, `Cormorant Garamond` + `Plus Jakarta Sans` + `JetBrains Mono` typography, and `1.618` golden-ratio proportions.
- **Navigation & Responsive Shell**: Fixed desktop sidebar with 12 category counts derived from `src/lib/tools/registry.ts`, compact mobile top bar, and mobile bottom tab bar.
- **Command Palette (`Ctrl/Cmd + K`)**: Fuzzy search powered by `fuse.js` with keyboard arrow/Enter/Escape navigation.
- **Homepage**: Hero with original Royal Horizon & Golden Spiral SVG artwork, Drop Anything zone (drag/drop, file picker, `Ctrl+V` paste + IndexedDB staging), Quick Actions, Recent & Favorites, Categories, Active Browser Tools, Privacy ledger, FAQ, and Footer.
- **523 registered browser tools** across 12 categories (`src/lib/tools/*-registry.ts`):
  - **Utilities & Social** (86), **Developer** (77), **Text** (62), **PDF** (61), **Media** (41), **Design** (40), **Image** (39), **Data** (36), **Files & Security** (36), **Business** (30), plus **15 core tools** in `registry.ts`.
  - Nine printable PDF business documents (invoices, receipts, quotes, purchase orders, proforma invoices, bills, expense reports, packing slips, credit notes), live calculators, QR/barcode, and signature tools.
- **Link Studio (server-side API exception):** submits only the pasted video URL to `/api/link-studio`, keeping `RAPIDAPI_KEY` on the server.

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

### Deployment (Netlify)

Deploy the Next.js application through Netlify using `netlify.toml`. Configure `RAPIDAPI_KEY` and
`RAPIDAPI_HOST` as Netlify environment variables. Link Studio submits URLs to
`/api/link-studio`, keeping the RapidAPI key on the server.
