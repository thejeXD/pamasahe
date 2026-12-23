# PAMASAHE Architecture

PAMASAHE V2 is engineered as a **strictly local-first, offline-capable single-page application (SPA)** with a clean separation between pure domain logic, browser persistence, reactive state stores, and React presentation components.

---

## 1. Architectural Principles

1. **Zero Backend, Zero Lock-In:** Every feature — fare lookup, editable fare matrices, trip logging, analytics, and JSON backup/restore — runs 100% in the browser.
2. **Pure Domain Layer:** All fare calculations, trip accounting math, analytics aggregations, and shortcut matching live under `src/domain/` with zero React or DOM imports, making them trivial to unit-test and reuse.
3. **Runtime Schema Safety:** All data crossing storage boundaries (`localStorage`, JSON imports, custom fare edits) is validated with **Zod 4** schemas before mutating application state.
4. **Destructive-Action Safety Net:** Before destructive operations (such as replacing data on import or resetting storage), PAMASAHE automatically writes a rolling safety snapshot into IndexedDB (`safetyBackups`, up to 6 rolling snapshots).

---

## 2. Layered Module Structure

```text
┌──────────────────────────────────────────────────────────┐
│                 UI Layer (src/features, components)      │
│   Home  •  Fare Guide  •  My Trips  •  Analytics (lazy)  │
│                       Settings                           │
└───────────────────────────┬──────────────────────────────┘
                            │ subscribes / dispatches
┌───────────────────────────▼──────────────────────────────┐
│                State Layer (src/stores)                  │
│  useUiStore • useFareStore • useTripsStore               │
│  useSettingsStore • useShortcutsStore                    │
└──────────────┬─────────────────────────┬─────────────────┘
               │ pure calculations       │ validated I/O
┌──────────────▼──────────────┐ ┌────────▼─────────────────┐
│   Domain Layer (src/domain) │ │ Persistence (src/db &    │
│  routes • trips • vehicles  │ │ src/schemas)             │
│  analytics • shortcuts      │ │ Dexie IDB • localStorage │
└─────────────────────────────┘ └──────────────────────────┘
```

### Layer Responsibilities

- **`src/domain/`** — Pure TypeScript functions and immutable reference datasets:
  - `routes/defaultFareMatrix.ts` & `fareEngine.ts` — Official 6-direction Diesel N Steel corridor topology, stop ordering, downstream filtering, and Regular/Discounted fare math.
  - `trips/tripMath.ts` & `tripFilters.ts` — Gross vs. adjusted net earnings, staff expense handling (Conductor/Barker), duration calculations, and multi-criteria filtering.
  - `analytics/analyticsEngine.ts` — Time-series aggregations, route/vehicle leaderboards, custom stop frequency, and period-over-period comparisons.
  - `shortcuts/shortcutEngine.ts` — Key combo normalization, conflict detection, and browser-native shortcut guards.
  - `vehicles/jeeps.ts` — 7 official jeepney presets and passenger capacities.
- **`src/schemas/`** — Zod schemas (`trip.schema.ts`, `fareMatrix.schema.ts`, `settings.schema.ts`, `backup.schema.ts`) guarding all external and persisted payloads.
- **`src/db/`** — Storage adapters:
  - `pamasaheDb.ts` — Dexie.js database (`PamasaheV2DB`) and rolling safety snapshots.
  - `localStorageAdapter.ts` — Safe JSON/Zod `localStorage` read/write helpers with graceful fallback if storage is restricted.
  - `legacyMigrator.ts` — One-time, non-destructive migration from legacy V1 `localStorage` keys (`pamasahe_trips_data_v1`–`v5`) into IndexedDB.
  - `backupService.ts` — Versioned JSON export, schema-validated import (supporting `v1`–`v6`), ID & semantic duplicate detection, and corrupt-payload salvage.
- **`src/stores/`** — Five focused Zustand stores coordinating UI state, domain logic, and persistence.
- **`src/hooks/`** — Cross-cutting browser hooks:
  - `useDeviceCapabilities.ts` — Detects desktop/laptop viewport & pointer capabilities to gate desktop-only features (Analytics, Keyboard Shortcuts).
  - `useGlobalShortcuts.ts` — Global `keydown` listener respecting text inputs and customizable bindings.
  - `usePageMetadata.ts` — Synchronizes `<title>`, `<meta name="description">`, canonical URL, and Open Graph tags on every view change.
  - `useElapsedTimer.ts` — Live trip duration timer.

---

## 3. Data Persistence Model

### IndexedDB (`PamasaheV2DB` via Dexie.js)

| Table | Primary Key & Indexes | Contents |
| --- | --- | --- |
| `trips` | `id, startedAt, endedAt, routeId, vehicleId, tripType, status` | Completed and historical trip records |
| `activeTrip` | `key` (`"current"`) | Singleton currently running *biyahe* (survives page reloads) |
| `playerStats` | `key` (`"current"`) | Current driver wallet, EXP, and Reputation baseline |
| `statSnapshots` | `id, recordedAt, source, tripId` | Historical progression snapshots for analytics charts |
| `fareConfig` | `key` (`"active"`) | User-customized fare matrix overrides (falls back to `DEFAULT_FARE_MATRIX`) |
| `safetyBackups` | `id, createdAt` | Rolling window (max 6) of automatic pre-destructive JSON snapshots |

### `localStorage` Keys

Lightweight synchronous preferences are kept in `localStorage` under the `pamasahe:v2:*` namespace:

- `pamasahe:v2:fare-prefs` — Last selected corridor, direction, boarding/drop-off stops, and work mode
- `pamasahe:v2:settings` — Active jeepney, default landing view, UI density, and app preferences
- `pamasahe:v2:shortcuts` — Custom desktop keyboard bindings
- `pamasahe:v2:legal` — Gameplay disclaimer & privacy notice acknowledgements
- `pamasahe:v2:migration` — Legacy V1 → V2 migration completion marker

---

## 4. Deterministic Local-First Bootstrap

On startup (`src/App.tsx`), PAMASAHE runs a deterministic hydration sequence before rendering interactive views:

1. **Legacy Migration & Trips Bootstrap (`useTripsStore.bootstrap()`):**
   - Checks IndexedDB availability.
   - If legacy V1 `localStorage` trip data exists and has not been migrated yet, migrates records into `PamasaheV2DB` without deleting legacy keys.
   - Loads trips, active trip, player stats, and stat snapshots.
2. **Synchronous Store Hydration:**
   - Hydrates `useSettingsStore` and `useShortcutsStore` from validated `localStorage`.
3. **Fare Matrix Hydration (`useFareStore.hydrate()`):**
   - Loads any custom fare overrides from IndexedDB `fareConfig`, or falls back to `DEFAULT_FARE_MATRIX`.
4. **Routing & Landing Resolution:**
   - Honors deep links, legacy hashes (`#trips`, `#about`, etc.), and the user's configured default landing workspace.
5. **Code Splitting:**
   - `AnalyticsPage` (and its Recharts dependency graph) is loaded via `React.lazy` + `Suspense`, keeping the initial mobile bundle fast and lightweight.
