import { useEffect } from "react";
import {
  eventToShortcutCombo,
  isEditableEventTarget,
  isReservedBrowserCombo,
  normalizeComboString
} from "@/domain/shortcuts/shortcutEngine";
import type { ShortcutActionId } from "@/domain/shortcuts/shortcutTypes";
import type { DeviceCapabilities } from "@/hooks/useDeviceCapabilities";
import { useFareStore } from "@/stores/useFareStore";
import { useShortcutsStore } from "@/stores/useShortcutsStore";
import { useUiStore } from "@/stores/useUiStore";

/**
 * Global desktop/laptop keyboard shortcut dispatcher.
 * Strictly guards against firing inside text inputs, modals, or reserved browser combos.
 */
export function useGlobalShortcuts(capabilities: DeviceCapabilities): void {
  const enabled = useShortcutsStore((s) => s.enabled);
  const bindings = useShortcutsStore((s) => s.bindings);
  const isRecording = useUiStore((s) => s.isRecordingShortcut);

  useEffect(() => {
    if (!capabilities.isKeyboardShortcutsCapable || !enabled || isRecording) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableEventTarget(event.target)) return;

      const ui = useUiStore.getState();
      if (ui.showFirstVisitModal || ui.showTripsPrivacyModal || ui.legalModalTab !== null) {
        return;
      }

      const combo = eventToShortcutCombo(event);
      if (!combo || isReservedBrowserCombo(combo)) return;

      const matchedEntry = (Object.entries(bindings) as [ShortcutActionId, string][]).find(
        ([, raw]) => normalizeComboString(raw) === combo
      );
      if (!matchedEntry) return;

      const [actionId] = matchedEntry;
      event.preventDefault();

      const fare = useFareStore.getState();

      switch (actionId) {
        case "nav.home":
          ui.navigate("home");
          break;
        case "nav.fares":
          ui.navigate("fares");
          break;
        case "nav.trips":
          ui.navigate("trips");
          break;
        case "nav.analytics":
          if (capabilities.isDesktopAnalyticsCapable) {
            ui.navigate("analytics");
          }
          break;
        case "nav.settings":
          ui.navigate("settings");
          break;
        case "ui.shortcutCheatsheet":
          ui.setShowShortcutCheatsheet(!ui.showShortcutCheatsheet);
          break;
        case "route.malolos":
          fare.setLine("malolos");
          if (ui.activeSection !== "fares") ui.navigate("fares");
          break;
        case "route.balagtas":
          fare.setLine("balagtas");
          if (ui.activeSection !== "fares") ui.navigate("fares");
          break;
        case "route.guiguinto":
          fare.setLine("guiguinto");
          if (ui.activeSection !== "fares") ui.navigate("fares");
          break;
        case "route.reverse":
          fare.toggleDirection();
          break;
        case "stop.nextBoarding":
          fare.cycleBoardingStop(1);
          break;
        case "stop.prevBoarding":
          fare.cycleBoardingStop(-1);
          break;
        case "stop.nextDropOff":
          fare.cycleDropOffStop(1);
          break;
        case "stop.prevDropOff":
          fare.cycleDropOffStop(-1);
          break;
        case "stop.terminalToTerminal":
          fare.setTerminalToTerminal();
          if (ui.activeSection !== "fares") ui.navigate("fares");
          break;
        case "fareMode.quick":
          fare.setFareMode("quick");
          if (ui.activeSection !== "fares") ui.navigate("fares");
          break;
        case "fareMode.fromStop":
          fare.setFareMode("from-stop");
          if (ui.activeSection !== "fares") ui.navigate("fares");
          break;
        case "fareMode.all":
          fare.setFareMode("all");
          if (ui.activeSection !== "fares") ui.navigate("fares");
          break;
        case "fareMode.toggleMatrix":
          if (ui.activeSection !== "fares") ui.navigate("fares");
          ui.toggleMatrixExpanded();
          break;
        case "pax.1":
          fare.setPassengerCount(1);
          break;
        case "pax.2":
          fare.setPassengerCount(2);
          break;
        case "pax.3":
          fare.setPassengerCount(3);
          break;
        case "pax.4":
          fare.setPassengerCount(4);
          break;
        case "pax.5":
          fare.setPassengerCount(5);
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    capabilities.isKeyboardShortcutsCapable,
    capabilities.isDesktopAnalyticsCapable,
    enabled,
    bindings,
    isRecording
  ]);
}
