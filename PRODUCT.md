# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · shadcn/ui (Base UI) · Recharts · Parse SDK (lazy-loaded)
Dev: `npm run dev` → http://localhost:3000 · Build: `npm run build` · Lint: `npx eslint src` · Types: `npx tsc --noEmit`

## Users

Patients measuring blood pressure at home, and clinicians following a cohort of patients. Confirmed: both audiences.

## Product Purpose

Collect blood-pressure readings from a monitor (Bluetooth BLP / USB serial), a file (CSV/XLSX/MD), or the built-in
simulation; turn them into findings (averages, trends, AHA/ACC categories); export an Excel workbook. Demo mode works
with no account and uploads nothing; test data is never mixed with real readings.

## Positioning

One pipeline for every source: simulated packets are decoded by the same IEEE 11073 code path as real monitors, and
the backend is swappable — local browser store now, Parse Server when credentials arrive.

## Brand Commitments

Name: Bimster. Logo artwork in `public/brand/`: `bimster2.png` (white, for navy surfaces) and `bimster2-navy.png` (for light surfaces).
Brand navy `#001891`, layered hero (`.bm-hero`), grey content bands `#f4f4f5`, depth shadows `shadow-depth-1/2/3`; home pillar cards in teal / yellow / navy. Tagline "at your side".
Typeface: Plus Jakarta Sans. Languages: English and French (`src/lib/i18n`, site chrome and home; guide and dashboard are English). Not a medical device — no diagnosis claims.

Demo accounts on Parse (created by `backend/scripts/setup-parse.mjs`): `patient@bimster.demo` and `clinician@bimster.demo`, password `BimsterDemo2026`.

## Constraints

- Parse wiring is env-driven: `NEXT_PUBLIC_PARSE_APP_ID`, `NEXT_PUBLIC_PARSE_JS_KEY`, `NEXT_PUBLIC_PARSE_URL`.
  Schema + setup script + cloud code live in `backend/`.
- `cacheComponents` is on: no `Date.now()`/`Math.random()` during render — only in effects and event handlers.
- Screenshots for review: Edge headless `--screenshot=<absolute path> --window-size=…` (relative paths fail).
