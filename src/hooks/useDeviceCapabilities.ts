import { useEffect, useState } from "react";

export interface DeviceCapabilities {
  /** Primary pointer supports hover + fine accuracy (mouse / laptop trackpad). */
  hasFinePointer: boolean;
  /** Any connected input device has fine pointer (e.g., iPad with trackpad, hybrid laptop). */
  hasAnyFinePointer: boolean;
  /** User has produced physical keyboard events in this session (handles hybrid/docked devices). */
  hasDetectedPhysicalKeyboard: boolean;
  /** Whether physical keyboard shortcut configuration & execution is appropriate. */
  isKeyboardShortcutsCapable: boolean;
  /** Whether dense desktop/laptop Analytics workspace is supported. */
  isDesktopAnalyticsCapable: boolean;
  viewportWidth: number;
}

function readMatchMedia(query: string): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return true;
  return window.matchMedia(query).matches;
}

function isLikelyDesktopOrLaptop(): {
  hasFinePointer: boolean;
  hasAnyFinePointer: boolean;
  viewportWidth: number;
} {
  const hasFinePointer = readMatchMedia("(hover: hover) and (pointer: fine)");
  const hasAnyFinePointer = readMatchMedia("(any-pointer: fine)");
  const viewportWidth = typeof window !== "undefined" ? window.innerWidth : 1280;
  return { hasFinePointer, hasAnyFinePointer, viewportWidth };
}

/**
 * Capability-aware device detection (never relies solely on arbitrary screen width).
 * Supports desktops, laptops, touchscreen laptops (Surface/ThinkPad), tablets, iPads, Android, and iPhone.
 */
export function useDeviceCapabilities(): DeviceCapabilities {
  const [state, setState] = useState(() => {
    const initial = isLikelyDesktopOrLaptop();
    return {
      ...initial,
      hasDetectedPhysicalKeyboard: false
    };
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const fineMql = window.matchMedia?.("(hover: hover) and (pointer: fine)");
    const anyFineMql = window.matchMedia?.("(any-pointer: fine)");

    const syncMedia = () => {
      setState((prev) => ({
        ...prev,
        ...isLikelyDesktopOrLaptop()
      }));
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      // Genuine hardware keyboard codes distinguish physical keyboards from mobile virtual keyboards
      const isPhysicalCode =
        event.code &&
        (/^(Key[A-Z]|Digit[0-9]|F[1-9]|F1[0-2]|Alt|Control|Meta|Bracket|Comma|Period|Slash|Tab)/.test(
          event.code
        ));
      if (isPhysicalCode) {
        setState((prev) =>
          prev.hasDetectedPhysicalKeyboard ? prev : { ...prev, hasDetectedPhysicalKeyboard: true }
        );
      }
    };

    fineMql?.addEventListener?.("change", syncMedia);
    anyFineMql?.addEventListener?.("change", syncMedia);
    window.addEventListener("resize", syncMedia, { passive: true });
    window.addEventListener("keydown", handleKeyDown, { passive: true });

    return () => {
      fineMql?.removeEventListener?.("change", syncMedia);
      anyFineMql?.removeEventListener?.("change", syncMedia);
      window.removeEventListener("resize", syncMedia);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const hasKeyboardHardware =
    state.hasFinePointer || state.hasAnyFinePointer || state.hasDetectedPhysicalKeyboard;

  // Desktop/laptop keyboard shortcuts require actual pointer/keyboard hardware (never touch-only phones)
  const isKeyboardShortcutsCapable = hasKeyboardHardware;

  // Advanced Analytics requires desktop/laptop hardware capability + adequate horizontal canvas for multi-chart analysis
  const isDesktopAnalyticsCapable =
    hasKeyboardHardware && state.viewportWidth >= 1024;

  return {
    hasFinePointer: state.hasFinePointer,
    hasAnyFinePointer: state.hasAnyFinePointer,
    hasDetectedPhysicalKeyboard: state.hasDetectedPhysicalKeyboard,
    isKeyboardShortcutsCapable,
    isDesktopAnalyticsCapable,
    viewportWidth: state.viewportWidth
  };
}
