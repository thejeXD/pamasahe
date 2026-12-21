import { ArrowRight, Check, Flag, Navigation, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldSelect, SignboardCard } from "@/components/ui/primitives";
import {
  getBoardingStops,
  getFare,
  getLineConfig,
  getRouteByLineDirection,
  getStationMeta,
  getValidDropOffStops
} from "@/domain/routes/fareEngine";
import { cn } from "@/lib/cn";
import { useFareStore, type FareMode } from "@/stores/useFareStore";
import { useTripsStore } from "@/stores/useTripsStore";
import { useUiStore } from "@/stores/useUiStore";

function PassengerCounter() {
  const passengerCount = useFareStore((s) => s.passengerCount);
  const setPassengerCount = useFareStore((s) => s.setPassengerCount);

  return (
    <div className="flex min-w-52 flex-col gap-1" role="group" aria-label="Passenger count">
      <span className="flex items-center gap-1 text-[9px] font-extrabold tracking-[0.14em] text-muted uppercase">
        <Users className="size-3" />
        PASSENGERS (1–5)
      </span>
      <div className="grid grid-cols-5 border border-brand bg-paper">
        {[1, 2, 3, 4, 5].map((count) => {
          const isSelected = count === passengerCount;
          return (
            <button
              key={count}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setPassengerCount(count)}
              className={cn(
                "flex min-h-9 items-center justify-center gap-0.5 border-r border-line font-mono text-xs font-extrabold transition last:border-r-0",
                isSelected
                  ? "bg-brand text-white shadow-[inset_0_-3px_0_var(--color-kalsada)]"
                  : "text-brand hover:bg-cream"
              )}
            >
              <span>{count}</span>
              {isSelected && <Check className="size-3 text-kalsada" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function FareWorkModes() {
  const fareMatrix = useFareStore((s) => s.fareMatrix);
  const activeLineKey = useFareStore((s) => s.activeLineKey);
  const isReverse = useFareStore((s) => s.isReverse);
  const boardingStop = useFareStore((s) => s.boardingStop);
  const dropOffStop = useFareStore((s) => s.dropOffStop);
  const fareMode = useFareStore((s) => s.fareMode);
  const passengerCount = useFareStore((s) => s.passengerCount);
  const setFareMode = useFareStore((s) => s.setFareMode);
  const setBoardingStop = useFareStore((s) => s.setBoardingStop);
  const setDropOffStop = useFareStore((s) => s.setDropOffStop);
  const setTerminalToTerminal = useFareStore((s) => s.setTerminalToTerminal);
  const selectPair = useFareStore((s) => s.selectPair);

  const activeTrip = useTripsStore((s) => s.activeTrip);
  const navigate = useUiStore((s) => s.navigate);

  const line = getLineConfig(fareMatrix, activeLineKey);
  const route = getRouteByLineDirection(fareMatrix, activeLineKey, isReverse);
  const boardingStops = getBoardingStops(route);
  const dropOffStops = boardingStop
    ? getValidDropOffStops(route, boardingStop, { directionalOnly: true })
    : [];
  const selectedFare =
    boardingStop && dropOffStop
      ? getFare(fareMatrix, route.routeId, boardingStop, dropOffStop)
      : null;

  // Resolve active trip badge against its OWN corridor route (fixes v4 cross-line bug!)
  const activeDriveText = (() => {
    if (!activeTrip) return null;
    const tripRoute = getRouteByLineDirection(
      fareMatrix,
      activeTrip.routeId,
      activeTrip.direction === "reverse"
    );
    const oMeta = getStationMeta(tripRoute, activeTrip.originStop || activeTrip.origin);
    const dMeta = getStationMeta(tripRoute, activeTrip.destinationStop || activeTrip.destination);
    return `LIVE BIYAHE · ${oMeta.code} → ${dMeta.code}`;
  })();

  const modeTabs: Array<{ id: FareMode; label: string }> = [
    { id: "quick", label: "QUICK LOOKUP" },
    { id: "from-stop", label: "FROM A STOP" },
    { id: "all", label: "ALL FARES" }
  ];

  return (
    <div className="flex flex-col gap-3">
      {/* Mode Toolbar */}
      <div className="jeepney-board flex flex-wrap items-center justify-between gap-2.5 bg-cream px-3 py-2.5">
        <div
          role="tablist"
          aria-label="Choose fare view"
          className="grid w-full grid-cols-3 border border-asphalt/30 bg-paper sm:w-auto sm:inline-grid"
        >
          {modeTabs.map((tab) => {
            const isActive = fareMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setFareMode(tab.id)}
                className={cn(
                  "min-h-10 border-r border-line px-3 text-[10px] font-extrabold tracking-[0.1em] transition last:border-r-0 sm:px-4",
                  isActive
                    ? "bg-asphalt text-white shadow-[inset_0_-3px_0_var(--color-kalsada)]"
                    : "text-muted hover:bg-cream hover:text-ink"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
          {activeDriveText && (
            <button
              type="button"
              onClick={() => navigate("trips")}
              className="inline-flex min-h-9 items-center gap-1.5 border-l-4 border-success bg-success-soft px-2.5 py-1 text-[10px] font-extrabold tracking-[0.1em] text-success hover:bg-emerald-100"
            >
              <span className="animate-biyahe-pulse size-2 rounded-full bg-success" />
              <span>{activeDriveText}</span>
            </button>
          )}
          <Button variant="outline" size="sm" onClick={setTerminalToTerminal}>
            <Flag className="size-3.5" />
            <span>TERMINAL → TERMINAL</span>
          </Button>
        </div>
      </div>

      {/* Mode 1: QUICK LOOKUP */}
      {fareMode === "quick" && (
        <SignboardCard accentColor={line.colorHex} rivets>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line bg-cream-deep/60 px-4 py-3.5 sm:px-5">
            <div>
              <span className="block text-[9px] font-extrabold tracking-[0.16em] text-muted">
                POINT-TO-POINT LOOKUP · {line.code}-QUICK
              </span>
              <h2 className="font-signboard text-2xl font-extrabold tracking-[0.07em] text-brand-strong">
                QUICK FARE LOOKUP
              </h2>
              <p className="text-xs text-muted">
                Pick sakayan (boarding) and babaan (drop-off), then set passengers.
              </p>
            </div>
            <PassengerCounter />
          </div>

          <div className="grid grid-cols-1 items-center gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:p-5">
            <label className="flex flex-col gap-1.5 border border-line bg-paper p-3">
              <span className="text-[10px] font-extrabold tracking-[0.13em] text-muted">
                BOARDING / SAKAYAN
              </span>
              <FieldSelect
                aria-label="Boarding stop"
                value={boardingStop ?? ""}
                onChange={(e) => setBoardingStop(e.target.value)}
                className="font-signboard text-base font-extrabold tracking-wide"
              >
                {boardingStops.map((stop) => (
                  <option key={stop.name} value={stop.name}>
                    {stop.code} · {stop.label}
                  </option>
                ))}
              </FieldSelect>
            </label>

            <div className="flex items-center justify-center gap-2 text-brand">
              <span className="h-0.5 w-6 bg-line sm:w-4" />
              <span className="inline-flex items-center gap-1 bg-asphalt px-2 py-1 text-[10px] font-extrabold tracking-[0.14em] text-kalsada">
                TO <ArrowRight className="size-3" />
              </span>
              <span className="h-0.5 w-6 bg-line sm:w-4" />
            </div>

            <label className="flex flex-col gap-1.5 border border-line bg-paper p-3">
              <span className="text-[10px] font-extrabold tracking-[0.13em] text-muted">
                DROP-OFF / BABAAN
              </span>
              <FieldSelect
                aria-label="Drop-off stop"
                value={dropOffStop ?? ""}
                onChange={(e) => setDropOffStop(e.target.value)}
                className="font-signboard text-base font-extrabold tracking-wide"
              >
                {dropOffStops.map((stop) => (
                  <option key={stop.name} value={stop.name}>
                    {stop.code} · {stop.label}
                  </option>
                ))}
              </FieldSelect>
            </label>
          </div>

          {selectedFare ? (
            <div className="grid grid-cols-1 divide-y divide-line border-t border-line bg-paper sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <div className="flex min-h-32 flex-col items-center justify-center p-5 text-center">
                <span className="text-[10px] font-extrabold tracking-[0.14em] text-muted">
                  REGULAR · {passengerCount} PASSENGER{passengerCount > 1 ? "S" : ""}
                </span>
                <strong className="mt-1 font-mono text-5xl font-extrabold tabular-nums text-ink">
                  ₱{selectedFare.regular * passengerCount}
                </strong>
                <span className="mt-1 font-mono text-xs font-semibold text-muted">
                  ₱{selectedFare.regular} per passenger
                </span>
              </div>

              <div className="flex min-h-32 flex-col items-center justify-center bg-discount-soft/35 p-5 text-center">
                <span className="text-[10px] font-extrabold tracking-[0.14em] text-discount">
                  STUDENT / SENIOR / PWD · {passengerCount} PASSENGER{passengerCount > 1 ? "S" : ""}
                </span>
                <strong className="mt-1 font-mono text-5xl font-extrabold tabular-nums text-discount">
                  ₱{selectedFare.discounted * passengerCount}
                </strong>
                <span className="mt-1 font-mono text-xs font-semibold text-discount/80">
                  ₱{selectedFare.discounted} per passenger
                </span>
              </div>
            </div>
          ) : (
            <div className="border-t border-line bg-paper p-8 text-center text-xs font-bold text-muted">
              Select a valid downstream babaan to display the fare.
            </div>
          )}
        </SignboardCard>
      )}

      {/* Mode 2: FROM A STOP */}
      {fareMode === "from-stop" && (
        <SignboardCard accentColor={line.colorHex} rivets>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line bg-cream-deep/60 px-4 py-3.5 sm:px-5">
            <div>
              <span className="block text-[9px] font-extrabold tracking-[0.16em] text-muted">
                CONDUCTOR WORKING VIEW · {line.code}-FROM
              </span>
              <h2 className="font-signboard text-2xl font-extrabold tracking-[0.07em] text-brand-strong">
                FARES FROM A STOP
              </h2>
              <p className="text-xs text-muted">
                Choose your current boarding stop once to see every downstream fare ahead.
              </p>
            </div>
            <PassengerCounter />
          </div>

          <div className="border-b border-line bg-paper p-4">
            <label className="flex max-w-md flex-col gap-1.5">
              <span className="text-[10px] font-extrabold tracking-[0.13em] text-muted">
                CURRENT BOARDING STOP / SAKAYAN
              </span>
              <FieldSelect
                aria-label="Current boarding stop"
                value={boardingStop ?? ""}
                onChange={(e) => setBoardingStop(e.target.value)}
                className="font-signboard text-base font-extrabold tracking-wide"
              >
                {boardingStops.map((stop) => (
                  <option key={stop.name} value={stop.name}>
                    {stop.code} · {stop.label}
                  </option>
                ))}
              </FieldSelect>
            </label>
          </div>

          <div className="flex items-center gap-3 border-b border-line bg-cream-deep/40 px-4 py-2 text-[10px] font-extrabold tracking-[0.12em] text-muted uppercase">
            <Navigation className="size-3.5 text-brand" />
            <span>FROM {boardingStop ? getStationMeta(route, boardingStop).label : "—"}</span>
            <span className="h-0.5 flex-1" style={{ backgroundColor: line.colorHex }} />
            <strong className="text-brand">TOWARD {route.destDisplay}</strong>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_5.5rem_5.5rem] border-b border-line bg-asphalt px-4 py-2 text-[10px] font-extrabold tracking-[0.12em] text-cream sm:grid-cols-[minmax(0,1fr)_7rem_7rem]">
            <span>DESTINATION STOP</span>
            <span className="text-right">REG ×{passengerCount}</span>
            <span className="text-right text-kalsada">DISC ×{passengerCount}</span>
          </div>

          <div className="divide-y divide-line bg-paper">
            {dropOffStops.map((dest) => {
              const fare = boardingStop
                ? getFare(fareMatrix, route.routeId, boardingStop, dest.name)
                : null;
              if (!fare) return null;
              const isSelected = dest.name === dropOffStop;
              return (
                <button
                  key={dest.name}
                  type="button"
                  onClick={() => setDropOffStop(dest.name)}
                  className={cn(
                    "grid min-h-13 w-full grid-cols-[minmax(0,1fr)_5.5rem_5.5rem] items-center px-4 py-2.5 text-left transition hover:bg-cream sm:grid-cols-[minmax(0,1fr)_7rem_7rem]",
                    isSelected && "bg-kalsada-soft/75"
                  )}
                  style={
                    isSelected ? { boxShadow: `inset 4px 0 0 ${line.colorHex}` } : undefined
                  }
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="grid size-7 shrink-0 place-items-center bg-cream-deep font-mono text-[10px] font-extrabold text-brand">
                      {dest.code}
                    </span>
                    <strong className="font-signboard truncate text-base font-extrabold tracking-wide text-ink">
                      {dest.label}
                    </strong>
                    {dest.isTerminal && (
                      <span className="hidden bg-kalsada px-1.5 py-0.5 text-[8px] font-extrabold text-asphalt sm:inline-flex">
                        TERMINAL
                      </span>
                    )}
                  </span>
                  <span className="text-right font-mono text-base font-extrabold tabular-nums text-ink">
                    ₱{fare.regular * passengerCount}
                  </span>
                  <span className="text-right font-mono text-base font-extrabold tabular-nums text-discount">
                    ₱{fare.discounted * passengerCount}
                  </span>
                </button>
              );
            })}
          </div>
        </SignboardCard>
      )}

      {/* Mode 3: ALL FARES CHEAT SHEET */}
      {fareMode === "all" && (
        <SignboardCard accentColor={line.colorHex} rivets>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line bg-cream-deep/60 px-4 py-3.5 sm:px-5">
            <div>
              <span className="block text-[9px] font-extrabold tracking-[0.16em] text-muted">
                ZERO-CLICK CONDUCTOR CHEAT SHEET · {line.code}-ALL
              </span>
              <h2 className="font-signboard text-2xl font-extrabold tracking-[0.07em] text-brand-strong">
                ALL FARES ({route.name})
              </h2>
              <p className="text-xs text-muted">
                Every valid forward origin-to-destination pair visible at once. Tap any row to lock it in.
              </p>
            </div>
            <PassengerCounter />
          </div>

          <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {boardingStops.map((origin) => {
              const destinations = getValidDropOffStops(route, origin.name, {
                directionalOnly: true
              });
              if (destinations.length === 0) return null;
              const isCurrentOrigin = origin.name === boardingStop;

              return (
                <details
                  key={origin.name}
                  open
                  className="group min-w-0 bg-cream"
                >
                  <summary
                    className="flex cursor-pointer list-none items-center justify-between gap-2 border-b border-line bg-cream-deep px-3 py-2.5"
                    style={
                      isCurrentOrigin
                        ? { boxShadow: `inset 4px 0 0 ${line.colorHex}` }
                        : undefined
                    }
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="text-[9px] font-extrabold tracking-[0.12em] text-muted">
                        FROM
                      </span>
                      <strong className="font-signboard truncate text-base font-extrabold tracking-wide text-brand-strong">
                        {origin.label}
                      </strong>
                    </div>
                    <span className="bg-brand px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-white">
                      {origin.code}
                    </span>
                  </summary>

                  <div className="grid grid-cols-[minmax(0,1fr)_3.6rem_3.6rem] border-b border-line bg-asphalt px-3 py-1.5 text-[9px] font-extrabold tracking-[0.1em] text-cream">
                    <span>DROP-OFF</span>
                    <span className="text-right">REG ×{passengerCount}</span>
                    <span className="text-right text-kalsada">DISC ×{passengerCount}</span>
                  </div>

                  <div className="divide-y divide-line/60 bg-paper">
                    {destinations.map((dest) => {
                      const fare = getFare(fareMatrix, route.routeId, origin.name, dest.name);
                      if (!fare) return null;
                      const isSelected =
                        origin.name === boardingStop && dest.name === dropOffStop;
                      return (
                        <button
                          key={dest.name}
                          type="button"
                          onClick={() => selectPair(origin.name, dest.name, false)}
                          className={cn(
                            "grid min-h-10 w-full grid-cols-[minmax(0,1fr)_3.6rem_3.6rem] items-center px-3 py-1.5 text-left transition hover:bg-cream",
                            isSelected && "bg-kalsada-soft"
                          )}
                          style={
                            isSelected
                              ? { boxShadow: `inset 3px 0 0 ${line.colorHex}` }
                              : undefined
                          }
                        >
                          <span className="flex min-w-0 items-center gap-1.5 truncate text-xs font-bold text-ink">
                            <span className="inline-flex min-w-6 justify-center bg-cream-deep px-1 py-0.5 font-mono text-[9px] font-bold text-muted">
                              {dest.code}
                            </span>
                            <span className="truncate">{dest.label}</span>
                          </span>
                          <strong className="border-l border-line/70 pl-1.5 text-right font-mono text-xs font-extrabold tabular-nums text-ink">
                            ₱{fare.regular * passengerCount}
                          </strong>
                          <strong className="border-l border-line/70 pl-1.5 text-right font-mono text-xs font-extrabold tabular-nums text-discount">
                            ₱{fare.discounted * passengerCount}
                          </strong>
                        </button>
                      );
                    })}
                  </div>
                </details>
              );
            })}
          </div>
        </SignboardCard>
      )}
    </div>
  );
}
