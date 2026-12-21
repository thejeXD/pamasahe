import type { ShortcutActionId, ShortcutBindingMap } from "./shortcutTypes";

/**
 * Browser-native and OS-critical shortcuts that PAMASAHE refuses to hijack.
 */
export const RESERVED_BROWSER_COMBOS = new Set<string>([
  "Ctrl+R",
  "Ctrl+W",
  "Ctrl+T",
  "Ctrl+N",
  "Ctrl+L",
  "Ctrl+P",
  "Ctrl+C",
  "Ctrl+V",
  "Ctrl+X",
  "Ctrl+A",
  "Ctrl+Z",
  "Ctrl+Shift+I",
  "Ctrl+Shift+J",
  "Ctrl+Shift+R",
  "Meta+R",
  "Meta+W",
  "Meta+T",
  "Meta+N",
  "Meta+L",
  "Meta+Q",
  "Meta+C",
  "Meta+V",
  "Meta+X",
  "Meta+A",
  "Meta+Z",
  "F5",
  "F12",
  "Tab",
  "Shift+Tab",
  "Escape",
  "Enter",
  "Space"
]);

const MODIFIER_KEYS = new Set(["Control", "Alt", "Shift", "Meta"]);

function normalizeKeyName(rawKey: string, code?: string): string | null {
  if (!rawKey || MODIFIER_KEYS.has(rawKey)) return null;

  // Prefer physical Digit/Key codes when Alt modifies key output on macOS/international layouts
  if (code && /^Digit[0-9]$/.test(code)) {
    return code.slice(5);
  }
  if (code && /^Key[A-Z]$/.test(code)) {
    return code.slice(3);
  }

  if (rawKey === " ") return "Space";
  if (rawKey === "?") return "/";
  if (rawKey.length === 1) return rawKey.toUpperCase();

  const knownMap: Record<string, string> = {
    ArrowUp: "ArrowUp",
    ArrowDown: "ArrowDown",
    ArrowLeft: "ArrowLeft",
    ArrowRight: "ArrowRight",
    Escape: "Escape",
    Enter: "Enter",
    Tab: "Tab",
    Backspace: "Backspace",
    Delete: "Delete"
  };

  if (knownMap[rawKey]) return knownMap[rawKey];
  if (/^F([1-9]|1[0-2])$/.test(rawKey)) return rawKey;
  return rawKey;
}

export function eventToShortcutCombo(
  event: Pick<KeyboardEvent, "key" | "code" | "ctrlKey" | "altKey" | "shiftKey" | "metaKey">
): string | null {
  const key = normalizeKeyName(event.key, event.code);
  if (!key) return null;

  const parts: string[] = [];
  if (event.ctrlKey) parts.push("Ctrl");
  if (event.metaKey) parts.push("Meta");
  if (event.altKey) parts.push("Alt");
  if (event.shiftKey) parts.push("Shift");
  parts.push(key);
  return parts.join("+");
}

export function normalizeComboString(combo: string): string {
  const tokens = combo
    .split("+")
    .map((t) => t.trim())
    .filter(Boolean);
  if (!tokens.length) return "";

  const mods = new Set<string>();
  let mainKey = "";
  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (lower === "ctrl" || lower === "control") mods.add("Ctrl");
    else if (lower === "meta" || lower === "cmd" || lower === "command") mods.add("Meta");
    else if (lower === "alt" || lower === "option") mods.add("Alt");
    else if (lower === "shift") mods.add("Shift");
    else mainKey = token.length === 1 ? token.toUpperCase() : token;
  }

  if (!mainKey) return "";
  const ordered: string[] = [];
  if (mods.has("Ctrl")) ordered.push("Ctrl");
  if (mods.has("Meta")) ordered.push("Meta");
  if (mods.has("Alt")) ordered.push("Alt");
  if (mods.has("Shift")) ordered.push("Shift");
  ordered.push(mainKey);
  return ordered.join("+");
}

export function isReservedBrowserCombo(combo: string): boolean {
  const normalized = normalizeComboString(combo);
  return RESERVED_BROWSER_COMBOS.has(normalized);
}

export function detectShortcutConflicts(
  bindings: ShortcutBindingMap
): Record<string, ShortcutActionId[]> {
  const byCombo = new Map<string, ShortcutActionId[]>();

  for (const [actionId, rawCombo] of Object.entries(bindings) as [ShortcutActionId, string][]) {
    const combo = normalizeComboString(rawCombo);
    if (!combo) continue;
    const list = byCombo.get(combo) ?? [];
    list.push(actionId);
    byCombo.set(combo, list);
  }

  const conflicts: Record<string, ShortcutActionId[]> = {};
  for (const [combo, actions] of byCombo.entries()) {
    if (actions.length > 1) {
      conflicts[combo] = actions;
    }
  }
  return conflicts;
}

export function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  const role = target.getAttribute("role");
  if (role === "textbox" || role === "combobox" || role === "spinbutton") return true;
  return Boolean(target.closest("input, textarea, select, [contenteditable='true']"));
}

export function formatComboDisplay(combo: string): string {
  if (!combo) return "Unbound";
  if (combo === "Shift+/") return "?";
  return combo
    .replace("ArrowUp", "↑")
    .replace("ArrowDown", "↓")
    .replace("ArrowLeft", "←")
    .replace("ArrowRight", "→");
}
