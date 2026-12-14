# Bimster platform

Blood-pressure monitoring platform — Next.js 16 + Tailwind 4 + shadcn/ui + Tremor-style dashboard (Recharts).
Readings from a Bluetooth monitor, USB board, file import or simulation in; findings and an Excel workbook out.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
```

Demo mode needs no account and no backend: the dashboard loads a 6-patient invented cohort, and the Measure page can
play 14 days of simulated packets through the real BLE decoder.

## Backend (Parse)

The data layer (`src/lib/backend`) is a swap-in adapter. Leave env unset → browser store. Set it → Parse Server:

```bash
cp .env.example .env.local   # fill NEXT_PUBLIC_PARSE_APP_ID / JS_KEY / URL
node backend/scripts/setup-parse.mjs --server <url> --app <appId> --master <masterKey>
```

`backend/schema.json` defines `Reading`, `Patient`, `Device`, `Clinic` + `_User` extras (`role`, `name`, `clinic`);
`backend/cloud/main.js` enforces reading validity and categories server-side.

## Map

| Route | Purpose |
|---|---|
| `/` | Home (reference-clone layout) |
| `/devices` `/solutions` `/support` `/downloads` `/privacy` | Public pages; downloads serves the real `.ino`/`.csv`/`.xlsx` from `public/downloads` |
| `/account` | Demo sign-in / sign-up |
| `/dashboard` | Overview: KPIs, daily trend, categories, insights |
| `/dashboard/measure` | Bluetooth / USB / simulation |
| `/dashboard/readings` | Import, table, Excel export, clear |
| `/dashboard/patients` | Clinician cohort view |
| `/dashboard/settings` | Backend status, account, data |

Ported from `../tension_simulation.html`: BLE packet decoder, import parsers, analytics, insights, .xlsx writer.
