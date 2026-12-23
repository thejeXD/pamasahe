<div align="center">
  <img src="./public/brand/pamasahe-logo-primary.svg" alt="PAMASAHE Logo" width="320" />

  <h3>Your Digital Jeepney Companion for Diesel N Steel (Roblox)</h3>

  <p>
    A <strong>local-first</strong>, offline-capable Progressive Web App (PWA) fare matrix, multi-passenger fare calculator, driver trip logbook, and desktop analytics suite — crafted with a <strong>Tatak Pinoy × Filipino Jeepney Culture × Modern Street</strong> design identity.
  </p>

  <p>
    <a href="https://pamasahe-rblx.netlify.app/"><strong>Live Demo ↗</strong></a>
    &nbsp;•&nbsp;
    <a href="./docs/USAGE_GUIDE.md"><strong>Usage Guide</strong></a>
    &nbsp;•&nbsp;
    <a href="./docs/ARCHITECTURE.md"><strong>Architecture</strong></a>
    &nbsp;•&nbsp;
    <a href="./docs/TECH_STACK.md"><strong>Tech Stack</strong></a>
    &nbsp;•&nbsp;
    <a href="https://www.wolfbuilds.xyz/"><strong>Portfolio (Wvlf)</strong></a>
  </p>

  <p>
    <a href="https://github.com/thejeXD/pamasahe/actions/workflows/ci.yml">
      <img src="https://github.com/thejeXD/pamasahe/actions/workflows/ci.yml/badge.svg" alt="CI Status" />
    </a>
    <img src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.8-3178c6?logo=typescript&logoColor=white" alt="TypeScript 5.8" />
    <img src="https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/PWA-Offline_First-115e3b" alt="Offline-First PWA" />
    <a href="./LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-f4c430" alt="MIT License" />
    </a>
  </p>

  <br />
  <img src="./public/brand/social-share-card.png" alt="PAMASAHE Preview Card" width="760" />
</div>

---

> **Game-Use-Only Notice:** PAMASAHE is an independent community utility built for the Roblox game **Diesel N Steel (DNS)**. All route names and fare matrices are for in-game reference only and are **not** official real-world LTFRB transit fares.

---

## Table of Contents

- [Why PAMASAHE?](#why-pamasahe)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Project Architecture](#project-architecture)
- [How to Use](#how-to-use)
- [Local Development](#local-development)
- [Testing & Verification](#testing--verification)
- [Deployment](#deployment)
- [Documentation](#documentation)
- [License & Author](#license--author)

---

## Why PAMASAHE?

Driving or conducting a jeepney in **Diesel N Steel** means constantly juggling regular vs. discounted fares (Student / Senior / PWD), multi-passenger totals, reverse routes (*Balik Biyahe*), and trip earnings — often on a phone or second monitor mid-drive.

**PAMASAHE V2** solves this with:
- **Zero-latency lookups** across all 6 official route directions (`Bulakan ↔ Malolos`, `Bulakan ↔ Balagtas`, `Bulakan ↔ Guiguinto`).
- **100% Local-First Persistence** — all trip history, player stats, custom fare edits, and backups stay on your device via **IndexedDB (Dexie.js)** and **localStorage**. Zero accounts, zero backend servers, zero tracking.
- **Installable Offline PWA** — powered by Workbox (`vite-plugin-pwa`) and self-hosted `@fontsource` fonts so it works completely offline.

---

## Key Features

### 1. Fare Guide (`/fares`)
- **Jeepney Windshield Route Placards:** Switch instantly between **ML** (Malolos Line), **BL** (Balagtas Line), and **GL** (Guiguinto Line), with one-tap **Balik Biyahe** direction reversal.
- **Interactive Horizontal Route Diagram:** Visualizes every stop along the active corridor with terminal badges and direction-aware downstream filtering.
- **Three Work Modes:**
  - **Quick Lookup** — Select *Sakayan* (boarding) and *Babaan* (drop-off) stops for instant Regular & Discounted fares.
  - **From a Stop** — Pick your current boarding stop to see every valid downstream destination at once.
  - **All Fares Cheat Sheet** — Zero-click conductor view displaying every valid stop-to-stop fare simultaneously.
- **1–5 Passenger Multiplier:** One-tap passenger selector with instant Regular and Discounted totals.
- **Interactive Point-to-Point Matrix:** Expandable full matrix where clicking any valid cell updates the shared stops and displays a contextual fare banner.

### 2. My Trips & Driver Dashboard (`/trips`)
- **7 Authentic Jeepney Presets:** Sarao Custombuilt Model 2 (18), DF Devera Long Model (32), Morales 10 Seater (22), Milwaukee Motor Sports 11 Seater (24), XLT AUV 12 Seater (26), 90s Milwaukee 11 Seater (24), and Wild Country 9 Seater (20).
- **Full Route & Custom Stops Modes:** Log full terminal-to-terminal loads with optional `+0–3` *sabit* passengers, or track live onboard counts and one-tap drop-offs stop by stop.
- **Conductor & Barker Expense Tracking:** Records hired staff deductions cleanly without double-counting against wallet baselines.
- **Perforated Ticket Receipt & History:** Generates a printable/reviewable trip receipt, supports editing/deleting past trips, and provides corridor/vehicle filtering.

### 3. Desktop Driver Analytics (`/analytics`)
- **Capability-Aware Desktop Workspace:** Automatically unlocked on desktop/laptop viewports and lazy-loaded for optimal mobile bundle size.
- **Interactive Recharts Visualizations:** Earnings & adjusted net trends, trip frequency & average duration, Conductor vs. Barker expense splits, route & jeepney performance, custom stop activity, and tracked EXP / Reputation progression.
- **Date Ranges & Drill-Down:** Compare time periods and click directly into underlying trip records.

### 4. Centralized Settings (`/settings`)
- **General:** Active jeepney preset, default landing workspace, and fare defaults.
- **Keyboard Shortcuts:** Fully customizable desktop hotkeys (`Alt+F`, `Alt+T`, `R`, `[`/`]`, `,`/`.`, `1`–`5`, `Shift+/`, etc.) with conflict detection and input-focus guards.
- **Editable Fare Matrix:** Modify, add, or remove Regular/Discounted fares with live Zod validation, diff preview, and one-click restore to official defaults.
- **Data & Storage:** Schema-versioned JSON export/import (supports legacy `v1`–`v6` payloads), ID & semantic duplicate detection, automatic rolling safety snapshots before destructive actions, and corrupt-payload salvage.
- **Preferences & About:** UI density controls, gameplay disclaimers, privacy policy, and credits.

---

## Tech Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| **UI Framework** | [React 19](https://react.dev/) + [TypeScript 5.8](https://www.typescriptlang.org/) | Strict type-safe component architecture & hooks |
| **Build & Tooling** | [Vite 8](https://vite.dev/) + [`vite-plugin-pwa`](https://vite-pwa-org.netlify.app/) | Instant HMR, optimized static bundling, Workbox offline caching |
| **Styling & Design** | [Tailwind CSS v4](https://tailwindcss.com/) + [Radix UI](https://www.radix-ui.com/) + [CVA](https://cva.style/) | Accessible primitives, CSS-first theme tokens, Tatak Pinoy visual system |
| **Icons & Fonts** | [Lucide React](https://lucide.dev/) + [`@fontsource`](https://fontsource.org/) | Crisp vector icons + self-hosted Barlow Condensed, Plus Jakarta Sans & JetBrains Mono |
| **State Management** | [Zustand 5](https://zustand-demo.pmnd.rs/) | Lightweight, modular client stores (`fares`, `trips`, `settings`, `shortcuts`, `ui`) |
| **Local Database** | [Dexie.js 4](https://dexie.org/) (IndexedDB) + `localStorage` | Structured trip logbook, stat snapshots, custom fare config, and rolling safety backups |
| **Runtime Validation** | [Zod 4](https://zod.dev/) | Strict schema validation for imports, backups, fare matrices, and persisted state |
| **Data Visualization** | [Recharts 3](https://recharts.org/) | Lazy-loaded desktop driver analytics charts |
| **Testing** | [Vitest 5](https://vitest.dev/) + [Testing Library](https://testing-library.com/) + [`fake-indexeddb`](https://github.com/dumbmatter/fakeIndexedDB) | Unit tests, React integration tests, and IndexedDB migration verification |

For a deeper look at each choice and the build/PWA configuration, see [`docs/TECH_STACK.md`](./docs/TECH_STACK.md).

---

## Project Architecture

```text
pamasahe/
├── public/                     # Static assets, SVG brand kit, favicons, manifest, SEO files
│   ├── brand/                  # Primary/compact logos, icons, social cards, street patterns
│   └── icons/                  # PWA PNG/SVG icons and transit illustrations
├── src/
│   ├── components/             # Shared layout (Header, Footer, Toasts), legal modals, Radix UI primitives
│   ├── db/                     # Dexie IndexedDB schema, legacy v1-v5 migrator, JSON backup/restore service
│   ├── domain/                 # Pure business logic (zero React dependencies)
│   │   ├── analytics/          # Earnings, duration, expense splits & progression aggregations
│   │   ├── routes/             # Authoritative fare matrix, topology & fare lookup engine
│   │   ├── shortcuts/          # Keyboard shortcut definitions, conflict detection & matching
│   │   ├── trips/              # Trip math, wallet delta / adjusted net calculations & filters
│   │   └── vehicles/           # 7 Diesel N Steel jeepney presets & capacities
│   ├── features/               # Feature-sliced pages (home, fare-guide, trips, analytics, settings)
│   ├── hooks/                  # Device capability detection, elapsed timer, global shortcuts, SEO metadata
│   ├── schemas/                # Zod runtime schemas (trip, fareMatrix, settings, backup)
│   ├── stores/                 # Zustand stores bridging domain logic, DB persistence & UI state
│   └── styles/                 # Tailwind v4 globals and Tatak Pinoy design tokens
├── tests/
│   ├── unit/                   # Fare engine, analytics, shortcuts, trips & migration tests
│   └── integration/            # End-to-end React UI & navigation tests
├── docs/                       # Detailed usage guide, architecture & tech stack documentation
├── netlify.toml                # Netlify SPA redirects, caching & security headers
├── vite.config.ts              # Vite + Tailwind v4 + Workbox PWA configuration
└── vitest.config.ts            # Vitest + jsdom + fake-indexeddb test configuration
```

See [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) for data flow diagrams, IndexedDB table schemas, and the deterministic local-first bootstrap lifecycle.

---

## How to Use

### Quick Start (End Users)

1. Open the live app at **[pamasahe-rblx.netlify.app](https://pamasahe-rblx.netlify.app/)**.
2. *(Optional)* Click **Install App / Add to Home Screen** in your browser to use PAMASAHE offline as a standalone PWA.
3. Open **Fare Guide** to look up fares across `ML` (Malolos), `BL` (Balagtas), or `GL` (Guiguinto), toggle **Balik Biyahe** for the reverse direction, and tap `1`–`5` for multi-passenger totals.
4. Open **My Trips** to pick your jeepney, start a Full Route or Custom Stops trip, track drop-offs and Conductor/Barker costs, and save your receipt locally.
5. On desktop/laptop, press **`Shift + /`** anytime to view all customizable keyboard shortcuts, or open **Analytics** to review your driving performance.

For a complete walkthrough of every screen, shortcut, and backup option, read [`docs/USAGE_GUIDE.md`](./docs/USAGE_GUIDE.md).

---

## Local Development

### Prerequisites

- **Node.js** `>= 20` (LTS recommended)
- **npm** `>= 10`

### Setup & Commands

```bash
# Clone the repository
git clone https://github.com/thejeXD/pamasahe.git
cd pamasahe

# Install dependencies
npm ci

# Start the local dev server (http://localhost:5173)
npm run dev
```

### Available npm Scripts

| Script | Command | Description |
| --- | --- | --- |
| `npm run dev` | `vite` | Starts the Vite development server with HMR |
| `npm run typecheck` | `tsc -b --noEmit` | Runs strict TypeScript type-checking across app & node configs |
| `npm run test` | `vitest run` | Runs all unit, integration, and IndexedDB migration tests once |
| `npm run test:watch` | `vitest` | Runs Vitest in interactive watch mode |
| `npm run build` | `tsc -b && vite build` | Type-checks and outputs the production PWA bundle to `dist/` |
| `npm run preview` | `vite preview` | Serves the built `dist/` bundle locally to verify production behavior |
| `npm run verify` | `typecheck && test && build` | Full verification pipeline used in CI |

---

## Testing & Verification

PAMASAHE uses **Vitest**, **React Testing Library**, **jsdom**, and **`fake-indexeddb`** to validate both pure domain math and full browser-like persistence flows:

- `tests/unit/fareEngine.test.ts` — Verifies all 6 route directions, reverse lookups, multi-passenger calculations, and custom fare matrix overrides.
- `tests/unit/tripsAndMigration.test.ts` — Verifies trip math, Conductor/Barker deduction rules, legacy `localStorage` → IndexedDB migration, and JSON backup/restore salvage.
- `tests/unit/analyticsAndShortcuts.test.ts` — Verifies analytics aggregations, date filtering, and keyboard shortcut conflict detection.
- `tests/integration/app.test.tsx` — Verifies routing, Home landing page, Fare Guide interactions, Settings, and attribution links.

Run the entire verification suite with:

```bash
npm run verify
```

---

## Deployment

PAMASAHE compiles to a static site in `dist/` and can be hosted on any static provider (Netlify, Vercel, Cloudflare Pages, GitHub Pages).

### Netlify (Pre-Configured)

`netlify.toml` is included out of the box with:
- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **SPA Redirect:** `/* → /index.html` (`200`) with full support for direct routes and legacy hashes
- **Caching & Security Headers:** Immutable long-term caching for `/assets/*`, `no-cache` for `/service-worker.js` and `/index.html`, plus `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy`.

```bash
# Deploy with Netlify CLI
npm install -g netlify-cli
netlify deploy --prod
```

---

## Documentation

| Document | Description |
| --- | --- |
| [`docs/USAGE_GUIDE.md`](./docs/USAGE_GUIDE.md) | Complete end-user manual covering Fare Guide, My Trips, Analytics, Settings, and Keyboard Shortcuts |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | Deep dive into local-first architecture, IndexedDB schema, Zustand stores, migration & backup safety |
| [`docs/TECH_STACK.md`](./docs/TECH_STACK.md) | Detailed breakdown of frameworks, libraries, PWA/Workbox strategy, and design tokens |
| [`CONTRIBUTING.md`](./CONTRIBUTING.md) | Guidelines for bug reports, fare matrix updates, and pull requests |
| [`SECURITY.md`](./SECURITY.md) | Local-first security model and vulnerability reporting |

---

## License & Author

Distributed under the **MIT License**. See [`LICENSE`](./LICENSE) for details.

**Created & Maintained by [Wvlf (`thejeXD`)](https://github.com/thejeXD)**
- Portfolio: [wolfbuilds.xyz](https://www.wolfbuilds.xyz/)
- GitHub: [@thejeXD](https://github.com/thejeXD)
