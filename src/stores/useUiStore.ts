import { create } from "zustand";

export type AppSection = "home" | "fares" | "trips" | "analytics" | "settings";
export type SettingsTabId =
  | "general"
  | "shortcuts"
  | "fare-matrix"
  | "data"
  | "preferences"
  | "about";
export type LegalTabId = "about" | "disclaimer" | "terms" | "privacy" | "credits";
export type ToastVariant = "info" | "success" | "warning" | "error";

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

const VALID_LEGAL_TABS: LegalTabId[] = ["about", "disclaimer", "terms", "privacy", "credits"];

const SECTION_PATH_MAP: Record<AppSection, string> = {
  home: "/",
  fares: "/fare-guide",
  trips: "/trips",
  analytics: "/analytics",
  settings: "/settings"
};

export function resolveInitialRouteFromLocation(): {
  section: AppSection;
  settingsTab: SettingsTabId;
  legalTab: LegalTabId | null;
} {
  if (typeof window === "undefined") {
    return { section: "home", settingsTab: "general", legalTab: null };
  }

  const hash = window.location.hash.replace(/^#/, "").toLowerCase();
  const path = window.location.pathname.toLowerCase();

  let legalTab: LegalTabId | null = null;
  if (VALID_LEGAL_TABS.includes(hash as LegalTabId)) {
    legalTab = hash as LegalTabId;
  }

  let section: AppSection = "home";
  let settingsTab: SettingsTabId = "general";

  if (
    hash === "fares" ||
    hash === "fare-guide" ||
    path.startsWith("/fare-guide") ||
    path.startsWith("/fares")
  ) {
    section = "fares";
  } else if (hash === "trips" || path.startsWith("/trips")) {
    section = "trips";
  } else if (hash === "analytics" || path.startsWith("/analytics")) {
    section = "analytics";
  } else if (hash === "settings" || path.startsWith("/settings")) {
    section = "settings";
    const sub = path.replace(/^\/settings\/?/, "");
    if (
      sub === "general" ||
      sub === "shortcuts" ||
      sub === "fare-matrix" ||
      sub === "data" ||
      sub === "preferences" ||
      sub === "about"
    ) {
      settingsTab = sub;
    }
  }

  return { section, settingsTab, legalTab };
}

interface UiState {
  activeSection: AppSection;
  activeSettingsTab: SettingsTabId;
  legalModalTab: LegalTabId | null;
  showFirstVisitModal: boolean;
  showTripsPrivacyModal: boolean;
  showShortcutCheatsheet: boolean;
  isRecordingShortcut: boolean;
  matrixExpanded: boolean;
  toasts: ToastItem[];
  swUpdateAvailable: boolean;
  swUpdateHandler: (() => void) | null;

  navigate: (section: AppSection, options?: { settingsTab?: SettingsTabId; replace?: boolean }) => void;
  setSettingsTab: (tab: SettingsTabId, pushUrl?: boolean) => void;
  openLegalModal: (tab?: LegalTabId) => void;
  closeLegalModal: () => void;
  setShowFirstVisitModal: (show: boolean) => void;
  setShowTripsPrivacyModal: (show: boolean) => void;
  setShowShortcutCheatsheet: (show: boolean) => void;
  setIsRecordingShortcut: (recording: boolean) => void;
  setMatrixExpanded: (expanded: boolean) => void;
  toggleMatrixExpanded: () => void;
  addToast: (message: string, variant?: ToastVariant, durationMs?: number) => void;
  dismissToast: (id: string) => void;
  setSwUpdateAvailable: (available: boolean, handler?: (() => void) | null) => void;
}

const initialRoute = resolveInitialRouteFromLocation();

export const useUiStore = create<UiState>((set, get) => ({
  activeSection: initialRoute.section,
  activeSettingsTab: initialRoute.settingsTab,
  legalModalTab: initialRoute.legalTab,
  showFirstVisitModal: false,
  showTripsPrivacyModal: false,
  showShortcutCheatsheet: false,
  isRecordingShortcut: false,
  matrixExpanded: false,
  toasts: [],
  swUpdateAvailable: false,
  swUpdateHandler: null,

  navigate: (section, options) => {
    const previousSection = get().activeSection;
    const nextSettingsTab = options?.settingsTab ?? get().activeSettingsTab;
    set({ activeSection: section, activeSettingsTab: nextSettingsTab });

    if (typeof window !== "undefined") {
      const targetUrl =
        section === "settings" && nextSettingsTab !== "general"
          ? `/settings/${nextSettingsTab}`
          : SECTION_PATH_MAP[section];
      if (window.location.pathname !== targetUrl || window.location.hash) {
        try {
          if (options?.replace) {
            window.history.replaceState(null, "", targetUrl);
          } else {
            window.history.pushState(null, "", targetUrl);
          }
        } catch {
          // ignore history restrictions in non-HTTP contexts
        }
      }
      if (previousSection !== section && typeof window.scrollTo === "function") {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    }
  },

  setSettingsTab: (tab, pushUrl = true) => {
    set({ activeSettingsTab: tab });
    if (pushUrl && typeof window !== "undefined" && get().activeSection === "settings") {
      const targetUrl = tab === "general" ? "/settings" : `/settings/${tab}`;
      try {
        window.history.replaceState(null, "", targetUrl);
      } catch {
        // ignore
      }
    }
  },

  openLegalModal: (tab = "about") => {
    set({ legalModalTab: tab });
  },

  closeLegalModal: () => {
    set({ legalModalTab: null });
    if (typeof window !== "undefined") {
      const hash = window.location.hash.replace(/^#/, "").toLowerCase();
      if (VALID_LEGAL_TABS.includes(hash as LegalTabId)) {
        try {
          window.history.replaceState(null, "", window.location.pathname + window.location.search);
        } catch {
          // ignore
        }
      }
    }
  },

  setShowFirstVisitModal: (show) => set({ showFirstVisitModal: show }),
  setShowTripsPrivacyModal: (show) => set({ showTripsPrivacyModal: show }),
  setShowShortcutCheatsheet: (show) => set({ showShortcutCheatsheet: show }),
  setIsRecordingShortcut: (recording) => set({ isRecordingShortcut: recording }),
  setMatrixExpanded: (expanded) => set({ matrixExpanded: expanded }),
  toggleMatrixExpanded: () => set((s) => ({ matrixExpanded: !s.matrixExpanded })),

  addToast: (message, variant = "info", durationMs = 4500) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({
      toasts: [...s.toasts.slice(-3), { id, message, variant }]
    }));
    if (durationMs > 0 && typeof window !== "undefined") {
      window.setTimeout(() => {
        get().dismissToast(id);
      }, durationMs);
    }
  },

  dismissToast: (id) => {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },

  setSwUpdateAvailable: (available, handler = null) =>
    set({ swUpdateAvailable: available, swUpdateHandler: handler })
}));
