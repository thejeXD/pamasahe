# PAMASAHE V2 • Diesel N Steel Transit Companion

A **local-first**, offline-capable PWA fare companion, driver dashboard, trip logbook, and desktop analytics suite for **Diesel N Steel** on Roblox — crafted with a **Tatak Pinoy × Filipino Jeepney Culture × Modern Street** visual identity.

Built by **[Wvlf](https://www.wolfbuilds.xyz/)** • Community utility with the **GREY** community.

---

## Architecture & Stack

- **Frontend:** React 19, Vite, TypeScript (strict), Tailwind CSS v4, shadcn/ui (Radix primitives), Lucide Icons
- **State & Validation:** Zustand + Zod runtime schemas
- **Local-First Persistence:**
  - **IndexedDB (Dexie.js):** Trips, active biyahe, player stats & progression snapshots, customizable Fare Matrix config, and automatic pre-destructive safety snapshots
  - **localStorage:** Lightweight UI preferences, last boarding/corridor selection, custom desktop keyboard shortcuts, legal acknowledgements, and migration markers
- **Analytics (Desktop / Laptop Only):** Recharts visualizations computed strictly from stored local trip records
- **Offline PWA:** `vite-plugin-pwa` (Workbox) + self-hosted fonts (`@fontsource`) — zero cloud database, zero auth, zero external runtime APIs

---

## Key Features

- **Fare Guide:** Jeepney windshield route placards (`ML`, `BL`, `GL`), `Balik Biyahe` reversal, interactive horizontal corridor diagram, `Quick Lookup`, `From a Stop`, `All Fares` cheat sheet, `1–5` passenger multiplier, and interactive `Point-to-Point Matrix`.
- **My Trips & Driver Dashboard:** 7 Diesel N Steel jeepney presets, Full Route (`+0–3` sabit) and Custom Stops live drop-off & onboard passenger logger, hired Conductor/Barker payment tracking without double deduction, perforated ticket receipt, wired corridor/vehicle filters, and trip detail drill-down.
- **Centralized Settings:**
  1. **General** (active jeep, default landing view & fare defaults)
  2. **Keyboard Shortcuts** *(desktop/laptop capability-aware, conflict detection, input & browser-native guards)*
  3. **Fare Matrix** *(edit/add/remove regular & discounted fares, live validation, diff preview, restore official defaults)*
  4. **Data & Storage** *(all destructive controls, v1–v6 JSON export/import, ID & semantic duplicate detection, automatic safety snapshots, corrupt payload salvage)*
  5. **Preferences**
  6. **About**
- **Desktop Analytics:** Real earnings & adjusted net trends, trip frequency & duration, Conductor vs Barker expense splits, route & jeepney performance, custom stop activity, tracked-only EXP & Reputation progression, custom date ranges, period comparisons, and click-to-drill-down trip inspection.

---

## Local Development & Verification

```bash
npm install
npm run dev        # Start Vite dev server
npm run typecheck  # Strict TypeScript check
npm run test       # Run Vitest unit & IndexedDB migration suite
npm run build      # Typecheck + production Vite static bundle -> dist/
```

---

## Netlify Deployment

Configured via `netlify.toml`:
- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **SPA Redirect:** `/* -> /index.html` (`200`) with full backwards-compatible handling for legacy `#trips` / `#about` hashes.
