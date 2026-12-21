import { useState } from "react";
import { ChevronDown, ChevronUp, Grid3X3, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getFare,
  getLineConfig,
  getRouteByLineDirection,
  getStationMeta
} from "@/domain/routes/fareEngine";
import { cn } from "@/lib/cn";
import { useFareStore } from "@/stores/useFareStore";
import { useUiStore } from "@/stores/useUiStore";

export function PointToPointMatrix() {
  const fareMatrix = useFareStore((s) => s.fareMatrix);
  const activeLineKey = useFareStore((s) => s.activeLineKey);
  const isReverse = useFareStore((s) => s.isReverse);
  const boardingStop = useFareStore((s) => s.boardingStop);
  const dropOffStop = useFareStore((s) => s.dropOffStop);
  const passengerCount = useFareStore((s) => s.passengerCount);
  const matrixSelectionNotice = useFareStore((s) => s.matrixSelectionNotice);
  const selectPair = useFareStore((s) => s.selectPair);
  const setFareMode = useFareStore((s) => s.setFareMode);
  const dismissMatrixNotice = useFareStore((s) => s.dismissMatrixNotice);

  const matrixExpanded = useUiStore((s) => s.matrixExpanded);
  const toggleMatrixExpanded = useUiStore((s) => s.toggleMatrixExpanded);
  const navigate = useUiStore((s) => s.navigate);

  const [hoveredCell, setHoveredCell] = useState<{ origin: string; dest: string } | null>(null);

  const line = getLineConfig(fareMatrix, activeLineKey);
  const route = getRouteByLineDirection(fareMatrix, activeLineKey, isReverse);
  const selectedFare =
    boardingStop && dropOffStop
      ? getFare(fareMatrix, route.routeId, boardingStop, dropOffStop)
      : null;

  return (
    <section className="jeepney-board overflow-hidden bg-paper">
      {/* Accordion Header */}
      <button
        type="button"
        onClick={toggleMatrixExpanded}
        aria-expanded={matrixExpanded}
        className="flex min-h-14 w-full items-center justify-between gap-3 bg-cream px-4 py-3 text-left transition hover:bg-cream-deep/70 sm:px-5"
      >
        <div className="flex items-center gap-3">
          <span
            className="grid size-8 shrink-0 place-items-center text-white"
            style={{ backgroundColor: line.colorHex }}
          >
            <Grid3X3 className="size-4" />
          </span>
          <div>
            <strong className="font-signboard block text-lg font-extrabold tracking-[0.07em] text-brand-strong">
              FULL POINT-TO-POINT FARE MATRIX
            </strong>
            <span className="block text-[11px] font-medium text-muted">
              Complete verbatim cross-reference ({route.name}) • Dark = Regular / Red = Discounted
            </span>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 text-[10px] font-extrabold tracking-[0.12em] text-brand uppercase">
          <span className="hidden sm:inline">{matrixExpanded ? "CLOSE MATRIX" : "OPEN MATRIX"}</span>
          {matrixExpanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
        </span>
      </button>

      {matrixExpanded && (
        <div className="border-t border-line">
          {/* Matrix Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-cream-deep/50 px-4 py-2 text-[10px] font-bold text-muted">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-asphalt px-2 py-0.5 font-mono text-[9px] font-extrabold text-kalsada">
                BOARD {line.code}-03
              </span>
              <span>
                <strong className="text-ink">DARK</strong> = Regular /{" "}
                <strong className="text-discount">RED</strong> = Student · Senior · PWD
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate("settings", { settingsTab: "fare-matrix" })}
              className="inline-flex items-center gap-1 font-extrabold text-brand hover:underline"
            >
              <SlidersHorizontal className="size-3" />
              EDIT FARE MATRIX
            </button>
          </div>

          {/* Selection Confirmation Strip (now accurately multiplies by passengerCount!) */}
          {matrixSelectionNotice && selectedFare && boardingStop && dropOffStop && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-kalsada-soft px-4 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-bold text-brand-strong">
                  {getStationMeta(route, boardingStop).label} →{" "}
                  {getStationMeta(route, dropOffStop).label}
                </span>
                <strong className="font-mono text-ink">
                  REG ₱{selectedFare.regular * passengerCount}
                  {passengerCount > 1 ? ` (₱${selectedFare.regular}×${passengerCount})` : ""}
                </strong>
                <strong className="font-mono text-discount">
                  DISC ₱{selectedFare.discounted * passengerCount}
                  {passengerCount > 1 ? ` (₱${selectedFare.discounted}×${passengerCount})` : ""}
                </strong>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  dismissMatrixNotice();
                  setFareMode("quick");
                }}
              >
                OPEN QUICK LOOKUP
              </Button>
            </div>
          )}

          <div className="block border-b border-line bg-sky-50 px-3 py-1 text-center text-[9px] font-extrabold tracking-[0.12em] text-brand sm:hidden">
            ← SWIPE HORIZONTALLY TO VIEW ALL COLUMNS →
          </div>

          <div className="matrix-scroll-pane">
            <table className="matrix-table w-full min-w-max border-collapse bg-paper text-left">
              <thead>
                <tr>
                  <th className="matrix-sticky-corner min-w-40 border-r border-b border-asphalt-soft bg-asphalt px-3 py-2.5 text-[10px] font-extrabold tracking-[0.1em] text-kalsada">
                    DESTINATION \ ORIGIN
                  </th>
                  {route.origins.map((orig) => {
                    const isSelectedCol = orig === boardingStop;
                    const isHoverCol = hoveredCell?.origin === orig;
                    return (
                      <th
                        key={orig}
                        className={cn(
                          "min-w-24 border-r border-b border-white/15 px-2.5 py-2.5 text-center text-[10px] font-extrabold tracking-wide text-white last:border-r-0",
                          isSelectedCol
                            ? "bg-brand-bright"
                            : isHoverCol
                              ? "bg-asphalt-soft"
                              : "bg-brand"
                        )}
                      >
                        {orig}
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody>
                {route.destinations.map((dest) => {
                  const isSelectedRow = dest === dropOffStop;
                  const isHoverRow = hoveredCell?.dest === dest;

                  return (
                    <tr
                      key={dest}
                      className={cn(
                        isHoverRow && "bg-sky-50/70",
                        isSelectedRow && "bg-cream/80"
                      )}
                    >
                      <th
                        className={cn(
                          "matrix-dest-sticky min-w-40 border-r border-b border-line px-3 py-2 font-signboard text-sm font-extrabold tracking-wide",
                          isSelectedRow
                            ? "bg-kalsada-soft text-brand-strong"
                            : isHoverRow
                              ? "bg-sky-100/80 text-brand"
                              : "bg-cream text-ink"
                        )}
                      >
                        {dest}
                      </th>

                      {route.origins.map((orig) => {
                        const fare = getFare(fareMatrix, route.routeId, orig, dest);
                        const isSelectedCell = orig === boardingStop && dest === dropOffStop;
                        const isCrosshair =
                          hoveredCell?.origin === orig || hoveredCell?.dest === dest;

                        if (!fare) {
                          return (
                            <td
                              key={`${orig}-${dest}`}
                              className="border-r border-b border-line bg-cream-deep/30 px-2 py-2 text-center text-xs text-muted/40 last:border-r-0"
                            >
                              —
                            </td>
                          );
                        }

                        return (
                          <td
                            key={`${orig}-${dest}`}
                            role="button"
                            tabIndex={0}
                            onMouseEnter={() => setHoveredCell({ origin: orig, dest })}
                            onMouseLeave={() => setHoveredCell(null)}
                            onClick={() => selectPair(orig, dest, true)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                selectPair(orig, dest, true);
                              }
                            }}
                            title={`${orig} → ${dest}: Regular ₱${fare.regular} / Discounted ₱${fare.discounted}`}
                            aria-label={`${orig} to ${dest}: regular ${fare.regular} pesos, discounted ${fare.discounted} pesos`}
                            className={cn(
                              "cursor-pointer border-r border-b border-line px-2 py-2 text-center transition last:border-r-0",
                              isSelectedCell
                                ? "bg-kalsada-soft ring-2 ring-inset ring-kalsada-strong"
                                : isCrosshair
                                  ? "bg-sky-50"
                                  : "hover:bg-sky-50"
                            )}
                          >
                            <div className="flex min-h-7 items-center justify-center gap-1 font-mono text-xs font-extrabold tabular-nums">
                              <span className="text-ink">{fare.regular}</span>
                              <span className="text-line">/</span>
                              <span className="text-discount">{fare.discounted}</span>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
