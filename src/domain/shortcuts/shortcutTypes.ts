export type ShortcutActionId =
  | "nav.home"
  | "nav.fares"
  | "nav.trips"
  | "nav.analytics"
  | "nav.settings"
  | "route.malolos"
  | "route.balagtas"
  | "route.guiguinto"
  | "route.reverse"
  | "stop.nextBoarding"
  | "stop.prevBoarding"
  | "stop.nextDropOff"
  | "stop.prevDropOff"
  | "stop.terminalToTerminal"
  | "fareMode.quick"
  | "fareMode.fromStop"
  | "fareMode.all"
  | "fareMode.toggleMatrix"
  | "pax.1"
  | "pax.2"
  | "pax.3"
  | "pax.4"
  | "pax.5"
  | "ui.shortcutCheatsheet";

export type ShortcutCategory = "navigation" | "routes" | "stops" | "fares" | "passengers";

export interface ShortcutDefinition {
  id: ShortcutActionId;
  category: ShortcutCategory;
  label: string;
  description: string;
  defaultCombo: string;
}

export type ShortcutBindingMap = Record<ShortcutActionId, string>;
