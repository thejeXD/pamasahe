import { useState } from "react";
import { ArrowRight, Eye, FilterX, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldSelect, SignboardCard } from "@/components/ui/primitives";
import {
  formatDuration,
  formatSignedCurrency,
  formatSignedNumber,
  formatTime
} from "@/domain/trips/tripMath";
import type { TimeFilterPreset, TripRecord } from "@/domain/trips/tripTypes";
import { JEEPS } from "@/domain/vehicles/jeeps";
import { cn } from "@/lib/cn";
import { useFareStore } from "@/stores/useFareStore";
import { useTripsStore } from "@/stores/useTripsStore";
import {
  DeleteTripConfirmModal,
  EditTripModal,
  TripDetailModal
} from "./TripDetailAndEditModals";

const TIME_PILLS: Array<{ id: TimeFilterPreset; label: string }> = [
  { id: "today", label: "TODAY" },
  { id: "session", label: "SESSION" },
  { id: "1h", label: "1H" },
  { id: "3h", label: "3H" },
  { id: "24h", label: "24H" },
  { id: "7d", label: "7D" },
  { id: "all", label: "ALL" }
];

export function TripHistoryPanel({ filteredTrips }: { filteredTrips: TripRecord[] }) {
  const allTrips = useTripsStore((s) => s.trips);
  const filters = useTripsStore((s) => s.filters);
  const setFilters = useTripsStore((s) => s.setFilters);
  const resetFilters = useTripsStore((s) => s.resetFilters);
  const lines = useFareStore((s) => s.fareMatrix.lines);

  const [detailTrip, setDetailTrip] = useState<TripRecord | null>(null);
  const [editingTrip, setEditingTrip] = useState<TripRecord | null>(null);
  const [deletingTrip, setDeletingTrip] = useState<TripRecord | null>(null);

  const hasSecondaryFilters = filters.routeId !== "all" || filters.vehicleId !== "all";

  return (
    <>
      <SignboardCard accentColor="var(--color-brand-strong)" rivets className="flex flex-col">
        {/* Header & Time Filter Pills */}
        <div className="flex flex-col gap-3 border-b border-line bg-cream-deep/80 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-signboard border-l-[3px] border-kalsada pl-2 text-lg font-extrabold tracking-[0.07em] text-brand">
                BIYAHE HISTORY
              </h2>
              <span className="text-[10px] font-medium text-muted">
                Showing {filteredTrips.length} of {allTrips.length} local run record
                {allTrips.length === 1 ? "" : "s"}
              </span>
            </div>

            <nav aria-label="History Time Filter" className="flex max-w-full overflow-x-auto border border-line bg-paper">
              {TIME_PILLS.map((pill) => {
                const isActive = filters.timePreset === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setFilters({ timePreset: pill.id })}
                    className={cn(
                      "min-h-9 shrink-0 border-r border-line px-2.5 text-[10px] font-extrabold tracking-wider transition last:border-r-0",
                      isActive
                        ? "bg-asphalt text-kalsada"
                        : "text-muted hover:bg-cream hover:text-ink"
                    )}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Wired Route & Vehicle Filters (fixes v4 missing filter UI!) */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]">
            <FieldSelect
              aria-label="Filter history by corridor"
              value={filters.routeId}
              onChange={(e) => setFilters({ routeId: e.target.value })}
              className="min-h-9 py-1 text-xs"
            >
              <option value="all">All Corridors</option>
              {lines.map((line) => (
                <option key={line.id} value={line.id}>
                  {line.name} ({line.code})
                </option>
              ))}
            </FieldSelect>

            <FieldSelect
              aria-label="Filter history by jeepney"
              value={filters.vehicleId}
              onChange={(e) => setFilters({ vehicleId: e.target.value })}
              className="min-h-9 py-1 text-xs"
            >
              <option value="all">All Vehicles (Jeeps)</option>
              {JEEPS.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.name} (Cap {j.capacity})
                </option>
              ))}
            </FieldSelect>

            {hasSecondaryFilters && (
              <Button variant="outline" size="sm" onClick={resetFilters}>
                <FilterX className="size-3.5" />
                <span>RESET</span>
              </Button>
            )}
          </div>
        </div>

        {/* History List */}
        <div className="max-h-[760px] divide-y divide-line overflow-y-auto bg-paper">
          {filteredTrips.length === 0 ? (
            <div className="flex min-h-60 flex-col items-center justify-center gap-2.5 p-6 text-center">
              <img
                src="/icons/jeepney-line.svg"
                alt=""
                aria-hidden="true"
                className="w-28 opacity-20"
              />
              <strong className="font-signboard text-lg font-extrabold tracking-wide text-ink">
                {allTrips.length > 0 ? "NO TRIPS MATCH THESE FILTERS." : "NO BIYAHE RECORDED YET."}
              </strong>
              <span className="text-xs font-bold text-brand">
                {allTrips.length > 0
                  ? "Your saved runs are safely stored in IndexedDB."
                  : "Your local Tatak Pinoy driver logbook is ready."}
              </span>
              <p className="max-w-sm text-xs text-muted">
                {allTrips.length > 0
                  ? "Widen the time range or clear the corridor/vehicle filter to see your saved trips."
                  : "Start your first biyahe on the left to log earnings, staff fees, and driving metrics."}
              </p>
              {allTrips.length > 0 && (
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  SHOW ALL TRIPS
                </Button>
              )}
            </div>
          ) : (
            filteredTrips.map((trip, index) => {
              const serial = String(trip.id).replace(/\D/g, "").slice(-4).padStart(4, "0");
              const isLatest = index === 0;
              const opInfo =
                trip.tripType === "full" && trip.passengerLoad !== null
                  ? `FULL ROUTE · ${trip.passengerLoad} pax${trip.sabitCount ? ` (+${trip.sabitCount} sabit)` : ""}`
                  : trip.tripType === "custom"
                    ? `CUSTOM · ${trip.passengerLoad ?? "—"} → ${trip.endingPassengerLoad ?? "—"} pax${trip.stopLogs.length ? ` · ${trip.stopLogs.map((s) => s.label).join(" → ")}` : ""}`
                    : "";

              return (
                <article
                  key={trip.id}
                  className={cn(
                    "relative grid grid-cols-1 items-center gap-3 px-4 py-3.5 transition hover:bg-cream/60 sm:grid-cols-[minmax(0,1fr)_auto]",
                    isLatest && "border-l-4 border-l-kalsada bg-cream/40"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setDetailTrip(trip)}
                    className="min-w-0 text-left focus-visible:outline-none"
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-bold text-muted">
                      {isLatest && (
                        <span className="bg-asphalt px-1.5 py-0.5 font-mono text-[8px] font-extrabold text-kalsada">
                          TKT #{serial}
                        </span>
                      )}
                      <span>
                        {formatTime(trip.startedAt)} → {formatTime(trip.endedAt)}
                      </span>
                      <span>•</span>
                      <span className="font-mono font-extrabold text-ink">
                        {formatDuration(trip.durationMs)}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center gap-1.5 font-signboard text-base font-extrabold tracking-wide text-ink">
                      <span className="truncate">{trip.origin}</span>
                      <ArrowRight className="size-4 shrink-0 text-brand-bright" />
                      <span className="truncate text-brand">{trip.destination}</span>
                    </div>

                    <div className="mt-0.5 truncate text-[11px] font-medium text-muted">
                      {trip.vehicleName} · Cap {trip.vehicleCapacity}
                    </div>

                    {opInfo && (
                      <div className="mt-1 truncate text-[10px] font-extrabold tracking-wide text-brand">
                        {opInfo}
                      </div>
                    )}
                  </button>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <div
                        className={cn(
                          "font-mono text-xs font-extrabold tabular-nums",
                          (trip.walletChange ?? 0) >= 0 ? "text-success" : "text-discount"
                        )}
                      >
                        Wallet {formatSignedCurrency(trip.walletChange)}
                      </div>
                      <div className="font-mono text-[11px] font-bold text-brand-bright">
                        {formatSignedNumber(trip.coinDelta)} Coins
                      </div>
                      {trip.staff.length > 0 && (
                        <div className="text-[10px] font-semibold text-muted">
                          Staff −₱{trip.staffExpenses.toLocaleString()}
                        </div>
                      )}
                      <div
                        className={cn(
                          "font-mono text-xs font-extrabold tabular-nums",
                          (trip.adjustedNet ?? 0) >= 0 ? "text-success" : "text-discount"
                        )}
                      >
                        Net {formatSignedCurrency(trip.adjustedNet)}
                      </div>
                      {(trip.expDelta !== null || trip.reputationDelta !== null) && (
                        <div className="mt-0.5 flex flex-wrap gap-1.5 font-mono text-[10px] font-bold text-muted sm:justify-end">
                          {trip.expDelta !== null && (
                            <span>EXP {formatSignedNumber(trip.expDelta)}</span>
                          )}
                          {trip.reputationDelta !== null && (
                            <span>REP {formatSignedNumber(trip.reputationDelta)}</span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        className="size-9"
                        title="Inspect trip details"
                        aria-label="Inspect trip details"
                        onClick={() => setDetailTrip(trip)}
                      >
                        <Eye className="size-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="size-9"
                        title="Edit trip record"
                        aria-label="Edit trip record"
                        onClick={() => setEditingTrip(trip)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="danger"
                        size="icon"
                        className="size-9"
                        title="Delete trip record"
                        aria-label="Delete trip record"
                        onClick={() => setDeletingTrip(trip)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </SignboardCard>

      <TripDetailModal
        trip={detailTrip}
        onClose={() => setDetailTrip(null)}
        onEdit={(t) => setEditingTrip(t)}
        onDelete={(t) => setDeletingTrip(t)}
      />
      <EditTripModal trip={editingTrip} onClose={() => setEditingTrip(null)} />
      <DeleteTripConfirmModal trip={deletingTrip} onClose={() => setDeletingTrip(null)} />
    </>
  );
}
