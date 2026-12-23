# PAMASAHE Usage Guide

This guide walks through every feature of **PAMASAHE V2** so drivers, conductors, and developers can get the most out of the companion app.

---

## 1. Installing as an Offline App (PWA)

PAMASAHE works directly in any modern browser and can be installed for full offline use:

- **Chrome / Edge (Desktop):** Click the **Install** icon in the address bar (or open the browser menu → *Install PAMASAHE*).
- **Android (Chrome):** Tap the menu (`⋮`) → **Install app** or **Add to Home screen**.
- **iOS (Safari):** Tap the **Share** button → **Add to Home Screen**.

Once installed, all routes, fares, fonts, and your IndexedDB trip logbook remain available even without an internet connection.

---

## 2. Fare Guide (`/fares`)

The Fare Guide is designed for fast, zero-friction lookups during gameplay.

### Selecting a Corridor & Direction
1. Choose a route placard at the top:
   - **`ML` — Malolos Line:** `Bulakan ↔ Malolos`
   - **`BL` — Balagtas Line:** `Bulakan ↔ Balagtas`
   - **`GL` — Guiguinto Line:** `Bulakan ↔ Guiguinto`
2. Tap **Balik Biyahe** (or press `R` on desktop) to reverse the route direction. Only valid downstream drop-off stops are ever offered.

### Fare Work Modes
- **Quick Lookup (`Q`):** Pick a *Sakayan* (boarding stop) and *Babaan* (drop-off stop) to view Regular and Discounted (Student / Senior / PWD) fares immediately.
- **From a Stop (`F`):** Lock in your current boarding stop and scan every valid downstream fare in one compact list.
- **All Fares (`A`):** Zero-click conductor cheat sheet showing all stop-to-stop fares across the active direction.
- **Point-to-Point Matrix (`M`):** Toggle the full 2D matrix; clicking any valid cell syncs your active *Sakayan* and *Babaan* stops.

### Multi-Passenger Totals
Use the **`1`–`5` passenger multiplier** buttons (or keys `1`–`5` on desktop) to calculate exact group fares for both Regular and Discounted riders.

---

## 3. My Trips & Driver Dashboard (`/trips`)

Track your earnings, jeepney capacity, hired staff expenses, and progression locally.

### Starting a Trip (*Biyahe*)
1. Select your active jeepney preset (capacity ranges from **18** on the *Sarao Custombuilt Model 2* up to **32** on the *DF Devera Long Model*).
2. Choose your corridor and direction.
3. Pick a trip mode:
   - **Full Route:** Standard terminal-to-terminal run with optional `+0` to `+3` *sabit* riders.
   - **Custom Stops:** Track live onboard passenger count and log individual stop drop-offs as you drive.
4. Enter your starting wallet baseline (and optional EXP / Reputation values) and start the trip.

### Managing Staff & Ending a Trip
- Toggle **Hired Conductor** and/or **Hired Barker** to record staff wages cleanly without double-deducting from your observed wallet balance.
- When you finish a run, PAMASAHE calculates **observed earnings**, **adjusted net**, **elapsed duration**, and presents a **perforated jeepney ticket receipt**.
- Filter your saved trip history by corridor or jeepney, inspect any trip in detail, or edit/delete past entries.

---

## 4. Desktop Driver Analytics (`/analytics`)

Available on desktop/laptop devices with sufficient viewport and pointer capabilities:

- **Earnings & Net Trends:** Visualize gross vs. adjusted net income over time.
- **Trip Frequency & Duration:** Track average drive times and trip counts per route.
- **Staff Expense Splits:** Compare Conductor vs. Barker payout impact.
- **Route & Jeepney Performance:** Identify your highest-yielding corridors and vehicles.
- **Progression Tracking:** Review EXP and Reputation growth strictly from trips where those metrics were recorded.
- **Interactive Drill-Down:** Adjust date ranges, compare periods, and click chart entries to inspect underlying trip records.

---

## 5. Settings (`/settings`)

| Tab | What You Can Configure |
| --- | --- |
| **General** | Active jeepney preset, default landing view (`Home`, `Fare Guide`, or `My Trips`), and default fare mode |
| **Keyboard Shortcuts** | Rebind any desktop shortcut, detect conflicts automatically, or reset to defaults |
| **Fare Matrix** | Edit Regular & Discounted fares, add/remove entries with live validation & diff preview, or restore official defaults |
| **Data & Storage** | Export versioned JSON backups, import backups (including legacy `v1`–`v6` formats) with duplicate detection, restore from automatic safety snapshots, or clear local data |
| **Preferences** | Interface density (`Comfortable` / `Compact`) and visual preferences |
| **About** | App info, Gameplay Disclaimer, Terms of Use, Privacy Policy, and Credits |

---

## 6. Default Desktop Keyboard Shortcuts

Press **`Shift + /`** (`?`) anytime to open the in-app cheatsheet.

| Category | Action | Default Key |
| --- | --- | --- |
| **Navigation** | Open Home | `Alt+H` |
| **Navigation** | Open Fare Guide | `Alt+F` |
| **Navigation** | Open My Trips | `Alt+T` |
| **Navigation** | Open Analytics | `Alt+A` |
| **Navigation** | Open Settings | `Alt+S` |
| **Navigation** | Toggle Shortcuts Reference | `Shift+/` |
| **Routes** | Malolos Corridor (`ML`) | `Alt+1` |
| **Routes** | Balagtas Corridor (`BL`) | `Alt+2` |
| **Routes** | Guiguinto Corridor (`GL`) | `Alt+3` |
| **Routes** | Reverse Direction (*Balik Biyahe*) | `R` |
| **Stops** | Previous / Next *Sakayan* (Boarding) | `[` / `]` |
| **Stops** | Previous / Next *Babaan* (Drop-Off) | `,` / `.` |
| **Stops** | Jump to Terminal → Terminal | `T` |
| **Fare Views** | Quick Lookup / From a Stop / All Fares | `Q` / `F` / `A` |
| **Fare Views** | Toggle Point-to-Point Matrix | `M` |
| **Passengers** | Set 1–5 Passenger Multiplier | `1` – `5` |

> Shortcuts automatically pause whenever your cursor is inside a text input, textarea, or select element so they never interfere with typing.
