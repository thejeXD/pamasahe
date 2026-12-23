# Contributing to PAMASAHE

Thank you for your interest in **PAMASAHE** — an open-source, local-first transit companion for **Diesel N Steel** on Roblox, created and maintained by **[Wvlf (`thejeXD`)](https://github.com/thejeXD)**.

Whether you are reporting a fare matrix update, fixing a bug, or proposing an improvement, please follow the guidelines below.

---

## Ground Rules

- **Local-First Principle:** PAMASAHE is strictly client-side and offline-capable. Do not introduce backend servers, cloud databases, analytics trackers, or external runtime APIs.
- **Game-Use-Only Scope:** All fare matrices, routes, and jeepney presets correspond to *Diesel N Steel* on Roblox and must never be presented as real-world LTFRB transit fares.
- **Respect the Visual Identity:** Maintain the *Tatak Pinoy × Jeepney Culture × Modern Street* aesthetic and accessible contrast standards.

---

## Development Setup

### Prerequisites

- **Node.js** `>= 20` (LTS recommended)
- **npm** `>= 10`

### Local Workflow

```bash
# 1. Fork and clone the repository
git clone https://github.com/thejeXD/pamasahe.git
cd pamasahe

# 2. Install dependencies
npm ci

# 3. Start the Vite dev server
npm run dev

# 4. Run full verification before committing
npm run verify
```

`npm run verify` executes:
1. `npm run typecheck` — Strict TypeScript compilation check (`tsc -b --noEmit`)
2. `npm run test` — Vitest unit, integration, and IndexedDB migration suite
3. `npm run build` — Production Vite + Workbox PWA static build (`dist/`)

---

## Submitting Changes

1. **Create a focused branch** from `main` (e.g., `fix/fare-rounding` or `feat/new-corridor`).
2. **Keep changes scoped** to a single bug fix, fare update, or feature.
3. **Add or update tests** in `tests/unit/` or `tests/integration/` for any domain logic, schema, or UI workflow change.
4. **Verify locally** with `npm run verify` — all checks must pass cleanly.
5. **Open a Pull Request** using the repository PR template, clearly describing what changed and why.

---

## Updating Official Fare Matrices

If *Diesel N Steel* updates official in-game fares or routes:

1. Update `src/domain/routes/defaultFareMatrix.ts`.
2. Ensure every origin/destination pair preserves both `regular` and `discounted` values and matches station codes without collision.
3. Run `npm run test` to confirm `tests/unit/fareEngine.test.ts` passes, and add assertions for any newly added stops or corridors.

---

## Reporting Bugs & Requesting Features

Please use the GitHub Issue templates in `.github/ISSUE_TEMPLATE/` so reports include reproduction steps, browser/device info, and expected behavior.
