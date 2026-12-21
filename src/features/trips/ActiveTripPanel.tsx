import { useMemo, useState } from "react";
import { ArrowRight, Minus, Plus, RotateCcw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { SignboardCard } from "@/components/ui/primitives";
import { getRouteByLineDirection } from "@/domain/routes/fareEngine";
import { formatDuration, formatTime } from "@/domain/trips/tripMath";
import type { TripRecord } from "@/domain/trips/tripTypes";
import { useElapsedTimer } from "@/hooks/useElapsedTimer";
import { cn } from "@/lib/cn";
import { useFareStore } from "@/stores/useFareStore";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useTripsStore } from "@/stores/useTripsStore";
import { useUiStore } from "@/stores/useUiStore";

interface ActiveTripPanelProps {
  trip: TripRecord;
  onRequestEndTrip: () => void;
}

export function ActiveTripPanel({ trip, onRequestEndTrip }: ActiveTripPanelProps) {
  const fareMatrix = useFareStore((s) => s.fareMatrix);
  const confirmBeforeCancel = useSettingsStore((s) => s.settings.confirmBeforeCancelTrip);
  const logCustomStop = useTripsStore((s) => s.logCustomStop);
  const undoLastCustomStop = useTripsStore((s) => s.undoLastCustomStop);
  const adjustActiveCustomPassengers = useTripsStore((s) => s.adjustActiveCustomPassengers);
  const cancelActiveTrip = useTripsStore((s) => s.cancelActiveTrip);
  const addToast = useUiStore((s) => s.addToast);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const elapsedMs = useElapsedTimer(trip.startedAt);

  // Ordered candidate stops between originStop and destinationStop using unified corrected topology
  const routeSegmentStations = useMemo(() => {
    const route = getRouteByLineDirection(fareMatrix, trip.routeId, trip.direction);
    const stations = route.stations;
    const originIdx = stations.findIndex((s) => s.name === trip.originStop);
    const destIdx = stations.findIndex((s) => s.name === trip.destinationStop);
    if (originIdx < 0 || destIdx <= originIdx) return [];
    return stations.slice(originIdx + 1, destIdx + 1);
  }, [fareMatrix, trip.routeId, trip.direction, trip.originStop, trip.destinationStop]);

  const loggedNames = new Set(trip.stopLogs.map((s) => s.name));
  const lastLoggedIdx = trip.stopLogs.reduce(
    (highest, item) =>
      Math.max(highest, routeSegmentStations.findIndex((st) => st.name === item.name)),
    -1
  );
  const remainingStops = routeSegmentStations
    .slice(lastLoggedIdx + 1)
    .filter((s) => !loggedNames.has(s.name));

  const onboardCount = trip.currentPassengerLoad ?? trip.passengerLoad ?? trip.vehicleCapacity;

  const handleCancelClick = async () => {
    if (!confirmBeforeCancel) {
      await cancelActiveTrip();
      addToast("Active biyahe cancelled.", "info");
      return;
    }
    setCancelModalOpen(true);
  };

  const handleConfirmCancel = async () => {
    await cancelActiveTrip();
    setCancelModalOpen(false);
    addToast("Active biyahe cancelled. It was not added to history.", "info");
  };

  return (
    <>
      <SignboardCard accentColor="var(--color-success)" rivets>
        {/* Live Header */}
        <div className="flex items-center justify-between gap-2 border-b border-line bg-success-soft px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs font-extrabold tracking-[0.12em] text-success">
            <span className="animate-biyahe-pulse size-2.5 rounded-full bg-success" />
            <span>BIYAHE IN PROGRESS</span>
          </div>
          <span className="bg-asphalt px-2 py-0.5 text-[9px] font-extrabold tracking-widest text-kalsada uppercase">
            {trip.tripType === "custom" ? "CUSTOM STOPS" : "FULL ROUTE"}
          </span>
        </div>

        {/* Route Board */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 bg-cream px-4 py-4">
          <div className="min-w-0">
            <span className="block text-[9px] font-extrabold tracking-wider text-muted">
              SAKAYAN · ORIGIN
            </span>
            <strong className="font-signboard block truncate text-lg font-extrabold text-ink">
              {trip.origin}
            </strong>
          </div>
          <ArrowRight className="size-5 shrink-0 text-brand-bright" />
          <div className="min-w-0 text-right">
            <span className="block text-[9px] font-extrabold tracking-wider text-muted">
              BABAAN · DESTINATION
            </span>
            <strong className="font-signboard block truncate text-lg font-extrabold text-brand">
              {trip.destination}
            </strong>
          </div>
        </div>

        {/* Live Stopwatch */}
        <div className="border-y border-line bg-asphalt px-4 py-4 text-center text-cream">
          <span className="text-[10px] font-extrabold tracking-[0.16em] text-kalsada">
            ELAPSED DRIVING TIME
          </span>
          <div className="my-1 font-mono text-4xl font-extrabold tabular-nums text-white">
            {formatDuration(elapsedMs)}
          </div>
          <span className="text-[11px] text-chrome">
            Departed at <strong className="text-white">{formatTime(trip.startedAt)}</strong>
          </span>
        </div>

        {/* Reminder Summary */}
        <div className="divide-y divide-line border-b border-line bg-paper text-xs">
          <div className="flex items-center justify-between gap-2 px-4 py-2.5">
            <span className="text-[10px] font-extrabold tracking-wider text-muted">VEHICLE &amp; LOAD</span>
            <strong className="text-right font-bold text-ink">
              {trip.vehicleName} ·{" "}
              {trip.tripType === "full"
                ? `Load ${trip.passengerLoad}${trip.sabitCount ? ` (+${trip.sabitCount} sabit)` : ""}`
                : `${onboardCount}/${trip.vehicleCapacity} onboard`}
            </strong>
          </div>
          <div className="flex items-center justify-between gap-2 px-4 py-2.5">
            <span className="text-[10px] font-extrabold tracking-wider text-muted">START WALLET</span>
            <span className="font-mono font-bold text-ink">
              ₱{trip.startingCash.toLocaleString()} · {trip.startingCoins.toLocaleString()} Coins
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 px-4 py-2.5">
            <span className="text-[10px] font-extrabold tracking-wider text-muted">HIRED HELP</span>
            <span className="font-bold text-brand">
              {trip.staff.length > 0
                ? trip.staff.map((s) => `${s.type} (₱${s.payment.toLocaleString()})`).join(" + ")
                : "No hired help"}
            </span>
          </div>
        </div>

        {/* Live Custom Stops Logger */}
        {trip.tripType === "custom" && (
          <div className="border-b border-line bg-sky-50/75 p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="block text-[9px] font-extrabold tracking-[0.14em] text-muted">
                  LIVE DROP-OFF LOG
                </span>
                <h3 className="font-signboard text-lg font-extrabold text-brand">CUSTOM STOPS</h3>
              </div>
              <span className="bg-brand px-2 py-1 font-mono text-[10px] font-extrabold text-white">
                {trip.stopLogs.length} LOGGED
              </span>
            </div>

            {/* Onboard Stepper */}
            <div className="my-3 flex items-center justify-between gap-3 border border-line bg-paper p-3">
              <div>
                <span className="block text-[10px] font-extrabold tracking-wider text-muted">
                  PASSENGERS ONBOARD
                </span>
                <span className="font-mono text-[10px] font-bold text-muted">
                  MAX {trip.vehicleCapacity}
                </span>
              </div>
              <div className="grid grid-cols-[2.5rem_3.75rem_2.5rem] border border-brand bg-paper">
                <button
                  type="button"
                  aria-label="Remove one onboard passenger"
                  disabled={onboardCount <= 0}
                  onClick={() => adjustActiveCustomPassengers(-1)}
                  className="grid min-h-10 place-items-center bg-cream text-brand hover:bg-brand hover:text-white disabled:opacity-40"
                >
                  <Minus className="size-4" />
                </button>
                <strong className="grid min-h-10 place-items-center border-x border-line font-mono text-base font-extrabold text-ink">
                  {onboardCount}
                </strong>
                <button
                  type="button"
                  aria-label="Add one onboard passenger"
                  disabled={onboardCount >= trip.vehicleCapacity}
                  onClick={() => adjustActiveCustomPassengers(1)}
                  className="grid min-h-10 place-items-center bg-cream text-brand hover:bg-brand hover:text-white disabled:opacity-40"
                >
                  <Plus className="size-4" />
                </button>
              </div>
            </div>

            <p className="mb-2.5 text-[11px] text-muted">
              Adjust onboard passengers, then tap the stop reached. Your final destination logs
              automatically when you end the trip.
            </p>

            {/* Remaining Stop Buttons */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {remainingStops.length === 0 ? (
                <span className="col-span-full text-xs font-semibold text-muted">
                  No later stops remain on this custom segment.
                </span>
              ) : (
                remainingStops.map((stop, idx) => (
                  <button
                    key={stop.name}
                    type="button"
                    onClick={async () => {
                      const ok = await logCustomStop(stop, routeSegmentStations);
                      if (ok) addToast(`${stop.label} logged (${onboardCount} onboard).`, "success");
                    }}
                    className={cn(
                      "flex min-h-11 items-center gap-2 border border-brand px-3 text-left text-xs font-extrabold transition",
                      idx === 0
                        ? "col-span-full bg-brand text-white shadow-[inset_0_-3px_0_var(--color-kalsada)] hover:bg-brand-strong"
                        : "bg-paper text-brand hover:bg-brand hover:text-white"
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-7 shrink-0 place-items-center font-mono text-[9px] font-extrabold",
                        idx === 0 ? "bg-white/15 text-kalsada" : "bg-cream text-brand"
                      )}
                    >
                      {stop.code}
                    </span>
                    <span className="truncate">
                      {idx === 0 ? `LOG NEXT · ${stop.label}` : stop.label}
                    </span>
                  </button>
                ))
              )}
            </div>

            {/* Logged Stop Chips */}
            {trip.stopLogs.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {trip.stopLogs.map((log) => (
                  <span
                    key={log.name}
                    className="inline-flex items-center gap-1.5 border border-line bg-paper px-2 py-1 text-[10px] font-bold text-muted"
                  >
                    <strong className="font-mono text-brand">{log.code || "ST"}</strong>
                    <span className="text-ink">{log.label}</span>
                    <span>· {log.passengerLoad ?? "—"} pax</span>
                    <span>· {formatTime(log.reachedAt)}</span>
                  </span>
                ))}
              </div>
            )}

            {trip.stopLogs.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={async () => {
                  const removed = await undoLastCustomStop();
                  if (removed) addToast(`${removed} removed from active stop log.`, "info");
                }}
              >
                <RotateCcw className="size-3.5" />
                <span>UNDO LAST STOP</span>
              </Button>
            )}
          </div>
        )}

        {/* Primary End / Cancel Actions */}
        <div className="grid grid-cols-[1fr_auto] gap-2 bg-cream p-4">
          <Button variant="primary" size="lg" onClick={onRequestEndTrip}>
            <span>END BIYAHE</span>
            <ArrowRight className="size-4" />
          </Button>
          <Button variant="danger" size="lg" onClick={handleCancelClick}>
            <XCircle className="size-4" />
            <span>CANCEL</span>
          </Button>
        </div>
      </SignboardCard>

      {/* Cancel Trip Confirmation Modal */}
      <Dialog open={cancelModalOpen} onOpenChange={setCancelModalOpen}>
        <DialogContent maxWidthClass="max-w-md">
          <DialogHeader
            kicker="CONFIRM DISCARD"
            title="CANCEL ACTIVE BIYAHE?"
            subtitle="THIS RUN WILL NOT BE SAVED"
          />
          <DialogBody>
            <div className="border-l-4 border-brand bg-paper p-3.5">
              <strong className="font-signboard block text-lg font-extrabold text-ink">
                {trip.origin} → {trip.destination}
              </strong>
              <span className="text-xs text-muted">
                Started {formatTime(trip.startedAt)} · Elapsed {formatDuration(elapsedMs)}
              </span>
            </div>
            <p className="text-xs text-muted">
              Cancelled trips are discarded and will not count toward completed-trip history or analytics.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="lg" onClick={() => setCancelModalOpen(false)}>
                KEEP DRIVING
              </Button>
              <Button variant="dangerSolid" size="lg" onClick={handleConfirmCancel}>
                CANCEL TRIP
              </Button>
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}
