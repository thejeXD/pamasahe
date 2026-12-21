import type { ShortcutBindingMap, ShortcutDefinition } from "./shortcutTypes";

export const SHORTCUT_DEFINITIONS: readonly ShortcutDefinition[] = [
  // Navigation
  {
    id: "nav.home",
    category: "navigation",
    label: "Open Home",
    description: "Return to the PAMASAHE introductory landing page.",
    defaultCombo: "Alt+H"
  },
  {
    id: "nav.fares",
    category: "navigation",
    label: "Open Fare Guide",
    description: "Switch to the Fare Guide workspace.",
    defaultCombo: "Alt+F"
  },
  {
    id: "nav.trips",
    category: "navigation",
    label: "Open My Trips",
    description: "Switch to Driver Dashboard and Trip Logbook.",
    defaultCombo: "Alt+T"
  },
  {
    id: "nav.analytics",
    category: "navigation",
    label: "Open Analytics",
    description: "Switch to desktop Driver Analytics.",
    defaultCombo: "Alt+A"
  },
  {
    id: "nav.settings",
    category: "navigation",
    label: "Open Settings",
    description: "Switch to centralized Settings.",
    defaultCombo: "Alt+S"
  },
  {
    id: "ui.shortcutCheatsheet",
    category: "navigation",
    label: "Toggle Shortcuts Reference",
    description: "Show or hide the keyboard shortcuts cheatsheet.",
    defaultCombo: "Shift+/"
  },

  // Routes & Direction
  {
    id: "route.malolos",
    category: "routes",
    label: "Malolos Corridor (ML)",
    description: "Switch active route to Bulakan ↔ Malolos.",
    defaultCombo: "Alt+1"
  },
  {
    id: "route.balagtas",
    category: "routes",
    label: "Balagtas Corridor (BL)",
    description: "Switch active route to Bulakan ↔ Balagtas.",
    defaultCombo: "Alt+2"
  },
  {
    id: "route.guiguinto",
    category: "routes",
    label: "Guiguinto Corridor (GL)",
    description: "Switch active route to Bulakan ↔ Guiguinto.",
    defaultCombo: "Alt+3"
  },
  {
    id: "route.reverse",
    category: "routes",
    label: "Reverse Direction (Balik Biyahe)",
    description: "Toggle forward and reverse direction on the current corridor.",
    defaultCombo: "R"
  },

  // Sakayan & Babaan Stops
  {
    id: "stop.nextBoarding",
    category: "stops",
    label: "Next Sakayan (Boarding Stop)",
    description: "Advance boarding stop to the next station along the route.",
    defaultCombo: "]"
  },
  {
    id: "stop.prevBoarding",
    category: "stops",
    label: "Previous Sakayan (Boarding Stop)",
    description: "Move boarding stop back one station.",
    defaultCombo: "["
  },
  {
    id: "stop.nextDropOff",
    category: "stops",
    label: "Next Babaan (Drop-Off Stop)",
    description: "Advance destination drop-off to the next stop.",
    defaultCombo: "."
  },
  {
    id: "stop.prevDropOff",
    category: "stops",
    label: "Previous Babaan (Drop-Off Stop)",
    description: "Move destination drop-off back one stop.",
    defaultCombo: ","
  },
  {
    id: "stop.terminalToTerminal",
    category: "stops",
    label: "Terminal → Terminal",
    description: "Jump straight to full terminal-to-terminal fare.",
    defaultCombo: "T"
  },

  // Fare Views
  {
    id: "fareMode.quick",
    category: "fares",
    label: "Quick Lookup Mode",
    description: "Switch Fare Guide to Quick Lookup.",
    defaultCombo: "Q"
  },
  {
    id: "fareMode.fromStop",
    category: "fares",
    label: "From a Stop Mode",
    description: "Switch Fare Guide to From a Stop.",
    defaultCombo: "F"
  },
  {
    id: "fareMode.all",
    category: "fares",
    label: "All Fares Cheat Sheet",
    description: "Switch Fare Guide to All Fares.",
    defaultCombo: "A"
  },
  {
    id: "fareMode.toggleMatrix",
    category: "fares",
    label: "Toggle Point-to-Point Matrix",
    description: "Expand or collapse the full fare matrix reference.",
    defaultCombo: "M"
  },

  // Passenger Count
  {
    id: "pax.1",
    category: "passengers",
    label: "1 Passenger",
    description: "Set Fare Guide multiplier to 1 passenger.",
    defaultCombo: "1"
  },
  {
    id: "pax.2",
    category: "passengers",
    label: "2 Passengers",
    description: "Set Fare Guide multiplier to 2 passengers.",
    defaultCombo: "2"
  },
  {
    id: "pax.3",
    category: "passengers",
    label: "3 Passengers",
    description: "Set Fare Guide multiplier to 3 passengers.",
    defaultCombo: "3"
  },
  {
    id: "pax.4",
    category: "passengers",
    label: "4 Passengers",
    description: "Set Fare Guide multiplier to 4 passengers.",
    defaultCombo: "4"
  },
  {
    id: "pax.5",
    category: "passengers",
    label: "5 Passengers",
    description: "Set Fare Guide multiplier to 5 passengers.",
    defaultCombo: "5"
  }
];

export function createDefaultShortcutBindings(): ShortcutBindingMap {
  return SHORTCUT_DEFINITIONS.reduce((acc, def) => {
    acc[def.id] = def.defaultCombo;
    return acc;
  }, {} as ShortcutBindingMap);
}
