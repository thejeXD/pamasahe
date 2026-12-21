import { create } from "zustand";
import { LS_KEYS, readValidatedStorage, writeJsonStorage } from "@/db/localStorageAdapter";
import {
  createDefaultShortcutBindings,
  SHORTCUT_DEFINITIONS
} from "@/domain/shortcuts/defaultShortcuts";
import {
  detectShortcutConflicts,
  isReservedBrowserCombo,
  normalizeComboString
} from "@/domain/shortcuts/shortcutEngine";
import type { ShortcutActionId, ShortcutBindingMap } from "@/domain/shortcuts/shortcutTypes";
import { ShortcutsStorageSchema } from "@/schemas/settings.schema";

interface ShortcutsStoreState {
  enabled: boolean;
  bindings: ShortcutBindingMap;
  conflicts: Record<string, ShortcutActionId[]>;

  hydrate: () => void;
  setEnabled: (enabled: boolean) => void;
  setBinding: (
    actionId: ShortcutActionId,
    rawCombo: string
  ) => { ok: boolean; error?: string; conflictActions?: ShortcutActionId[] };
  clearBinding: (actionId: ShortcutActionId) => void;
  resetBinding: (actionId: ShortcutActionId) => void;
  resetAllBindings: () => void;
  importBindings: (partial: Record<string, string>) => void;
}

function persist(enabled: boolean, bindings: ShortcutBindingMap): void {
  writeJsonStorage(LS_KEYS.SHORTCUTS, { version: 1, enabled, bindings });
}

export const useShortcutsStore = create<ShortcutsStoreState>((set, get) => {
  const defaults = createDefaultShortcutBindings();

  return {
    enabled: true,
    bindings: defaults,
    conflicts: {},

    hydrate: () => {
      const stored = readValidatedStorage(LS_KEYS.SHORTCUTS, ShortcutsStorageSchema, {
        version: 1,
        enabled: true,
        bindings: {}
      });
      const merged: ShortcutBindingMap = {
        ...createDefaultShortcutBindings(),
        ...(stored.bindings as Partial<ShortcutBindingMap>)
      };
      set({
        enabled: stored.enabled,
        bindings: merged,
        conflicts: detectShortcutConflicts(merged)
      });
    },

    setEnabled: (enabled) => {
      persist(enabled, get().bindings);
      set({ enabled });
    },

    setBinding: (actionId, rawCombo) => {
      const normalized = normalizeComboString(rawCombo);
      if (!normalized) {
        return { ok: false, error: "Press a valid key combination." };
      }
      if (isReservedBrowserCombo(normalized)) {
        return {
          ok: false,
          error: `${normalized} is reserved by the browser or system and cannot be assigned.`
        };
      }

      const nextBindings: ShortcutBindingMap = {
        ...get().bindings,
        [actionId]: normalized
      };
      const conflicts = detectShortcutConflicts(nextBindings);
      persist(get().enabled, nextBindings);
      set({ bindings: nextBindings, conflicts });

      const conflictActions = conflicts[normalized]?.filter((id) => id !== actionId);
      return {
        ok: true,
        conflictActions: conflictActions?.length ? conflictActions : undefined
      };
    },

    clearBinding: (actionId) => {
      const nextBindings: ShortcutBindingMap = { ...get().bindings, [actionId]: "" };
      const conflicts = detectShortcutConflicts(nextBindings);
      persist(get().enabled, nextBindings);
      set({ bindings: nextBindings, conflicts });
    },

    resetBinding: (actionId) => {
      const def = SHORTCUT_DEFINITIONS.find((d) => d.id === actionId);
      if (!def) return;
      const nextBindings: ShortcutBindingMap = { ...get().bindings, [actionId]: def.defaultCombo };
      const conflicts = detectShortcutConflicts(nextBindings);
      persist(get().enabled, nextBindings);
      set({ bindings: nextBindings, conflicts });
    },

    resetAllBindings: () => {
      const fresh = createDefaultShortcutBindings();
      persist(get().enabled, fresh);
      set({ bindings: fresh, conflicts: {} });
    },

    importBindings: (partial) => {
      const merged: ShortcutBindingMap = { ...createDefaultShortcutBindings() };
      for (const def of SHORTCUT_DEFINITIONS) {
        const candidate = partial[def.id];
        if (typeof candidate === "string") {
          const norm = candidate ? normalizeComboString(candidate) : "";
          if (!norm || !isReservedBrowserCombo(norm)) {
            merged[def.id] = norm;
          }
        }
      }
      const conflicts = detectShortcutConflicts(merged);
      persist(get().enabled, merged);
      set({ bindings: merged, conflicts });
    }
  };
});
