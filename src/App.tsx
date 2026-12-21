import { lazy, Suspense, useEffect, useState } from "react";
import { AppHeader, MobileBottomNav } from "@/components/layout/AppHeader";
import { ShortcutCheatsheetModal } from "@/components/layout/ShortcutCheatsheetModal";
import { StreetFooter } from "@/components/layout/StreetFooter";
import { ToastViewport } from "@/components/layout/ToastViewport";
import {
  FirstVisitNoticeModal,
  LegalDocumentsModal,
  TripsPrivacyModal
} from "@/components/legal/LegalModals";
import { FareGuidePage } from "@/features/fare-guide/FareGuidePage";
import { HomePage } from "@/features/home/HomePage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { TripsPage } from "@/features/trips/TripsPage";

const AnalyticsPage = lazy(() =>
  import("@/features/analytics/AnalyticsPage").then((m) => ({ default: m.AnalyticsPage }))
);
import { useDeviceCapabilities } from "@/hooks/useDeviceCapabilities";
import { useGlobalShortcuts } from "@/hooks/useGlobalShortcuts";
import { usePageMetadata } from "@/hooks/usePageMetadata";
import { cn } from "@/lib/cn";
import { useFareStore } from "@/stores/useFareStore";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useShortcutsStore } from "@/stores/useShortcutsStore";
import { useTripsStore } from "@/stores/useTripsStore";
import { resolveInitialRouteFromLocation, useUiStore } from "@/stores/useUiStore";

export function App() {
  const capabilities = useDeviceCapabilities();
  const activeSection = useUiStore((s) => s.activeSection);
  const navigate = useUiStore((s) => s.navigate);
  const openLegalModal = useUiStore((s) => s.openLegalModal);
  const setShowFirstVisitModal = useUiStore((s) => s.setShowFirstVisitModal);
  const addToast = useUiStore((s) => s.addToast);

  const density = useSettingsStore((s) => s.settings.density);
  const firstVisitAcknowledged = useSettingsStore((s) => s.legal.firstVisitAcknowledged);
  const [bootReady, setBootReady] = useState(false);

  // Register capability-aware desktop keyboard shortcuts globally
  useGlobalShortcuts(capabilities);

  // Keep per-route document title, meta description, canonical URL, and OG tags in sync
  usePageMetadata(activeSection);

  // Deterministic Local-First Bootstrap: Legacy Migration -> Hydrate Stores
  useEffect(() => {
    let cancelled = false;

    async function boot() {
      const migration = await useTripsStore.getState().bootstrap();
      if (cancelled) return;

      useSettingsStore.getState().hydrate();
      useShortcutsStore.getState().hydrate();
      await useFareStore.getState().hydrate(migration.idbAvailable);
      if (cancelled) return;

      const { settings } = useSettingsStore.getState();

      // Honor user's explicitly chosen landing workspace when opening clean root URL without hash
      if (window.location.pathname === "/" && !window.location.hash) {
        if (settings.defaultLandingSection === "trips") {
          navigate("trips", { replace: true });
        } else if (
          settings.hasCustomLandingSection &&
          settings.defaultLandingSection === "fares"
        ) {
          navigate("fares", { replace: true });
        }
      }

      if (migration.migratedFromLegacy && migration.migratedTripsCount > 0) {
        addToast(
          `Migrated ${migration.migratedTripsCount} existing trip(s) from ${migration.sourceKey} into IndexedDB.`,
          "success",
          6500
        );
      }

      setBootReady(true);
    }

    boot();
    return () => {
      cancelled = true;
    };
  }, [navigate, addToast]);

  // Show the gameplay notice modal only when entering interactive app tools (never block the Home landing page)
  useEffect(() => {
    if (bootReady && activeSection !== "home" && !firstVisitAcknowledged) {
      setShowFirstVisitModal(true);
    }
  }, [bootReady, activeSection, firstVisitAcknowledged, setShowFirstVisitModal]);

  // Browser back/forward & legacy hash navigation support
  useEffect(() => {
    const syncFromUrl = () => {
      const resolved = resolveInitialRouteFromLocation();
      useUiStore.setState({
        activeSection: resolved.section,
        activeSettingsTab: resolved.settingsTab
      });
      if (resolved.legalTab) {
        openLegalModal(resolved.legalTab);
      }
    };

    window.addEventListener("popstate", syncFromUrl);
    window.addEventListener("hashchange", syncFromUrl);
    return () => {
      window.removeEventListener("popstate", syncFromUrl);
      window.removeEventListener("hashchange", syncFromUrl);
    };
  }, [openLegalModal]);

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader capabilities={capabilities} />

      <main
        className={cn(
          "mx-auto flex w-full max-w-[1640px] flex-1 flex-col px-3 sm:px-6 lg:px-8",
          density === "compact" ? "py-3" : "py-4 sm:py-5"
        )}
      >
        {!bootReady ? (
          <div className="jeepney-board flex min-h-64 flex-col items-center justify-center gap-2.5 bg-cream p-8 text-center">
            <img src="/brand/pamasahe-icon.svg" alt="PAMASAHE" className="size-14" />
            <strong className="font-signboard text-xl font-extrabold tracking-widest text-brand">
              PREPARING LOCAL LOGBOOK…
            </strong>
            <span className="text-xs text-muted">
              Loading offline fare matrix and IndexedDB records
            </span>
          </div>
        ) : (
          <>
            {activeSection === "home" && <HomePage />}
            {activeSection === "fares" && <FareGuidePage capabilities={capabilities} />}
            {activeSection === "trips" && <TripsPage capabilities={capabilities} />}
            {activeSection === "analytics" && (
              <Suspense
                fallback={
                  <div className="jeepney-board flex min-h-64 items-center justify-center bg-cream p-8 font-signboard text-lg font-extrabold tracking-widest text-brand">
                    LOADING ANALYTICS WORKSPACE…
                  </div>
                }
              >
                <AnalyticsPage capabilities={capabilities} />
              </Suspense>
            )}
            {activeSection === "settings" && <SettingsPage capabilities={capabilities} />}
          </>
        )}
      </main>

      <StreetFooter />
      <MobileBottomNav />

      {/* Global Accessible Dialogs & Toasts */}
      <FirstVisitNoticeModal />
      <LegalDocumentsModal />
      <TripsPrivacyModal />
      <ShortcutCheatsheetModal />
      <ToastViewport />
    </div>
  );
}

export default App;
