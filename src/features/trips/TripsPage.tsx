import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Calendar, Database, Download, Edit3, Lock, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SignboardCard } from "@/components/ui/primitives";
import { triggerJsonDownload } from "@/db/backupService";
import { filterTrips } from "@/domain/trips/tripFilters";
import { calculateTripSummary } from "@/domain/trips/tripMath";
import type { TripRecord } from "@/domain/trips/tripTypes";
import { getJeepById } from "@/domain/vehicles/jeeps";
import type { DeviceCapabilities } from "@/hooks/useDeviceCapabilities";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useTripsStore } from "@/stores/useTripsStore";
import { useUiStore } from "@/stores/useUiStore";
import { ActiveTripPanel } from "./ActiveTripPanel";
import { EndTripModal, TripReceiptModal } from "./EndTripAndReceiptModals";
import { JeepSelectorModal } from "./JeepSelectorModal";
import { MetricsSummaryStrip } from "./MetricsSummaryStrip";
import { PlayerOverviewCard } from "./PlayerOverviewCard";
import { StartTripPanel } from "./StartTripPanel";
import { TripHistoryPanel } from "./TripHistoryPanel";

interface TripsPageProps {
  capabilities: DeviceCapabilities;
}

export function TripsPage({ capabilities }: TripsPageProps) {
  const settings = useSettingsStore((s) => s.settings);
  const legal = useSettingsStore((s) => s.legal);
  const trips = useTripsStore((s) => s.trips);
  const activeTrip = useTripsStore((s) => s.activeTrip);
  const filters = useTripsStore((s) => s.filters);
  const corruptRecovery = useTripsStore((s) => s.corruptRecovery);
  const idbAvailable = useTripsStore((s) => s.idbAvailable);
  const salvageCorruptLegacyData = useTripsStore((s) => s.salvageCorruptLegacyData);

  const navigate = useUiStore((s) => s.navigate);
  const setShowTripsPrivacyModal = useUiStore((s) => s.setShowTripsPrivacyModal);
  const addToast = useUiStore((s) => s.addToast);

  const [jeepModalOpen, setJeepModalOpen] = useState(false);
  const [endTripOpen, setEndTripOpen] = useState(false);
  const [completedReceipt, setCompletedReceipt] = useState<TripRecord | null>(null);

  const jeep = getJeepById(settings.selectedVehicleId);

  // Trigger first-time privacy modal & fixed first-time Jeep setup prompt cleanly
  useEffect(() => {
    if (!legal.tripsPrivacyAcknowledged) {
      setShowTripsPrivacyModal(true);
    } else if (!settings.hasCompletedVehicleSetup && trips.length === 0 && !activeTrip) {
      setJeepModalOpen(true);
    }
  }, [
    legal.tripsPrivacyAcknowledged,
    settings.hasCompletedVehicleSetup,
    trips.length,
    activeTrip,
    setShowTripsPrivacyModal
  ]);

  const filteredTrips = useMemo(() => filterTrips(trips, filters), [trips, filters]);
  const summaryStats = useMemo(() => calculateTripSummary(filteredTrips), [filteredTrips]);

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric"
      }),
    []
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Driver Operator Strip (Destructive Clear/Reset cleanly moved to Settings -> Data & Storage!) */}
      <SignboardCard accentColor="var(--color-brand-strong)">
        <div className="flex flex-col items-stretch justify-between gap-3 bg-cream px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <span className="bg-asphalt px-2.5 py-1 font-signboard text-xs font-extrabold tracking-[0.16em] text-kalsada">
              ACTIVE JEEP
            </span>
            <div className="min-w-0">
              <strong className="font-signboard block truncate text-lg font-extrabold tracking-wide text-brand-strong">
                {jeep.name}
              </strong>
              <span className="block text-[10px] font-bold tracking-wider text-muted uppercase">
                SEATED CAPACITY {jeep.capacity} • MAX {jeep.capacity + 3} WITH SABIT
              </span>
            </div>
            <Button variant="outline" size="sm" onClick={() => setJeepModalOpen(true)}>
              <Edit3 className="size-3.5" />
              <span>CHANGE JEEP</span>
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            <div className="inline-flex items-center gap-1.5 border border-line bg-paper px-3 py-1.5 text-[11px] font-extrabold tracking-wide text-muted">
              <Calendar className="size-3.5 text-brand" />
              <span>{todayFormatted.toUpperCase()}</span>
            </div>

            <Button
              variant="chrome"
              size="sm"
              onClick={() => navigate("settings", { settingsTab: "data" })}
            >
              <Database className="size-3.5 text-brand" />
              <span>DATA &amp; BACKUPS</span>
            </Button>
          </div>
        </div>
      </SignboardCard>

      {!idbAvailable && (
        <div
          role="alert"
          className="flex items-start gap-3 border-l-4 border-warning bg-warning-soft p-3.5 text-xs text-amber-950"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
          <div>
            <strong>IndexedDB is restricted in this browser profile.</strong> Trips will stay available
            in memory for this session—export a JSON backup in Settings before closing the tab.
          </div>
        </div>
      )}

      {/* Corrupted Legacy Data Salvage Banner */}
      {corruptRecovery && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 border-l-4 border-discount bg-discount-soft p-4 text-xs"
        >
          <div>
            <strong className="block font-extrabold text-discount">
              WE COULDN’T READ SOME PREVIOUSLY SAVED LOCAL DATA.
            </strong>
            <span className="text-ink">
              Your original raw localStorage data ({corruptRecovery.sourceKey}) was left untouched.
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                const res = await salvageCorruptLegacyData();
                addToast(res.message, res.ok ? "success" : "error", 7000);
              }}
            >
              <RefreshCw className="size-3.5" />
              <span>TRY SALVAGE RECOVERY</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                triggerJsonDownload("pamasahe-raw-corrupt-backup.json", corruptRecovery.raw);
                addToast("Raw backup downloaded.", "info");
              }}
            >
              <Download className="size-3.5" />
              <span>DOWNLOAD RAW</span>
            </Button>
            <Button
              variant="chrome"
              size="sm"
              onClick={() => navigate("settings", { settingsTab: "data" })}
            >
              MANAGE IN SETTINGS
            </Button>
          </div>
        </div>
      )}

      <PlayerOverviewCard />
      <MetricsSummaryStrip stats={summaryStats} capabilities={capabilities} />

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="min-w-0">
          {activeTrip ? (
            <ActiveTripPanel trip={activeTrip} onRequestEndTrip={() => setEndTripOpen(true)} />
          ) : (
            <StartTripPanel />
          )}
        </div>
        <div className="min-w-0">
          <TripHistoryPanel filteredTrips={filteredTrips} />
        </div>
      </div>

      {/* Permanent Device-Local Privacy Note */}
      <aside className="flex items-start gap-3 border-l-4 border-brand bg-sky-50/80 p-4">
        <span className="grid size-8 shrink-0 place-items-center bg-brand text-white">
          <Lock className="size-4" />
        </span>
        <div>
          <strong className="block text-[10px] font-extrabold tracking-[0.14em] text-brand uppercase">
            100% LOCAL-FIRST LOGBOOK
          </strong>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            Your trips, player stats, and hired-help logs are stored inside IndexedDB on this device
            only. Export a backup anytime in{" "}
            <button
              type="button"
              onClick={() => navigate("settings", { settingsTab: "data" })}
              className="font-bold text-brand underline"
            >
              Settings → Data &amp; Storage
            </button>
            .
          </p>
        </div>
      </aside>

      <JeepSelectorModal open={jeepModalOpen} onOpenChange={setJeepModalOpen} />

      {activeTrip && (
        <EndTripModal
          open={endTripOpen}
          onOpenChange={setEndTripOpen}
          trip={activeTrip}
          onCompleted={(completed) => setCompletedReceipt(completed)}
        />
      )}

      <TripReceiptModal trip={completedReceipt} onClose={() => setCompletedReceipt(null)} />
    </div>
  );
}
