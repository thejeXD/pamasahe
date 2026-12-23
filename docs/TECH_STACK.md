# PAMASAHE Tech Stack & Engineering Decisions

This document details every major library, build tool, and engineering choice powering **PAMASAHE V2**.

---

## 1. Core Frontend

| Package | Version | Why It Was Chosen |
| --- | --- | --- |
| **React** | `19.x` | Component composition, hooks, and `React.lazy` code-splitting for desktop-only analytics. |
| **TypeScript** | `5.8.x` | Strict compile-time safety across domain math, fare topology, Zod-inferred types, and Zustand stores. |
| **Vite** | `8.x` | Near-instant HMR during development and Rollup-based tree-shaken static production bundles (`dist/`). |

---

## 2. Styling, Typography & Accessible UI

| Package | Purpose |
| --- | --- |
| **Tailwind CSS v4** (`@tailwindcss/vite`) | CSS-first `@theme` design tokens implementing the *Tatak Pinoy × Jeepney Culture* palette (Asphalt, Cream, Kalsada Yellow, Brand Blue, Malolos/Balagtas/Guiguinto corridor accents). |
| **Radix UI Primitives** (`dialog`, `tabs`, `select`, `switch`, `checkbox`, `radio-group`, `separator`, `tooltip`, `slot`) | Keyboard-navigable, WAI-ARIA compliant interactive controls without heavy styling opinions. |
| **`class-variance-authority` + `clsx` + `tailwind-merge`** | Type-safe component variants and clean class composition (`src/lib/cn.ts`). |
| **Lucide React** | Lightweight, tree-shakable vector iconography. |
| **`@fontsource/barlow-condensed`**, **`@fontsource/plus-jakarta-sans`**, **`@fontsource/jetbrains-mono`** | Self-hosted fonts bundled directly into the PWA precache — zero Google Fonts network dependency, guaranteed offline typography. |

---

## 3. State, Persistence & Validation

| Package | Purpose |
| --- | --- |
| **Zustand 5** | Minimal boilerplate, fine-grained selector subscriptions, and direct `getState()` access during async bootstrap and migration. |
| **Dexie.js 4** | Ergonomic, typed IndexedDB wrapper for structured trip records, stat snapshots, editable fare matrices, and rolling safety backups. |
| **Zod 4** | Runtime schema validation for JSON backup imports (`v1`–`v6`), custom fare matrix edits, and `localStorage` preferences. |

---

## 4. Data Visualization

| Package | Purpose |
| --- | --- |
| **Recharts 3** | Composable, responsive SVG charts powering the desktop Driver Analytics workspace. Dynamically imported via `React.lazy` so mobile users never download chart bundles unless needed. |

---

## 5. Offline PWA & Caching Strategy

Configured in [`vite.config.ts`](../vite.config.ts) via **`vite-plugin-pwa`** (Workbox):

- **Precaching:** Automatically precaches all built `js`, `css`, `html`, `svg`, `png`, `ico`, `woff2`, and `json` assets.
- **Navigation Fallback:** Routes offline navigations to `/index.html` for seamless SPA routing.
- **Update Lifecycle:** `registerType: "prompt"` with `cleanupOutdatedCaches: true` and `clientsClaim: true` prevents stale asset mismatches after deployments.
- **Zero Runtime API Caching:** `runtimeCaching: []` reflects the strict zero-backend, local-first architecture.

---

## 6. Testing & Quality Assurance

| Package | Purpose |
| --- | --- |
| **Vitest 5** | Fast Vite-native test runner sharing the exact `@` path alias and TypeScript configuration. |
| **React Testing Library + `@testing-library/user-event` + `jest-dom`** | Behavior-driven integration testing of real user flows (Home, Fare Guide, Discord copy, route navigation). |
| **`jsdom`** | Browser DOM simulation in Node.js. |
| **`fake-indexeddb`** | In-memory IndexedDB implementation enabling full Dexie persistence and legacy migration tests in CI without a browser binary. |

### Continuous Integration

GitHub Actions (`.github/workflows/ci.yml`) runs on every push and pull request to `main`:
1. `npm ci`
2. `npm run typecheck` (`tsc -b --noEmit`)
3. `npm run test` (`vitest run`)
4. `npm run build` (`tsc -b && vite build`)
