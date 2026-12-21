import { ArrowRight, SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import {
  getFare,
  getLineConfig,
  getMultipliedFare,
  getRouteByLineDirection,
  getStationMeta
} from "@/domain/routes/fareEngine";
import { useFareStore } from "@/stores/useFareStore";
import { useUiStore } from "@/stores/useUiStore";

export function CurrentFareStrip() {
  const fareMatrix = useFareStore((s) => s.fareMatrix);
  const isCustomized = useFareStore((s) => s.isCustomized);
  const activeLineKey = useFareStore((s) => s.activeLineKey);
  const isReverse = useFareStore((s) => s.isReverse);
  const boardingStop = useFareStore((s) => s.boardingStop);
  const dropOffStop = useFareStore((s) => s.dropOffStop);
  const passengerCount = useFareStore((s) => s.passengerCount);
  const navigate = useUiStore((s) => s.navigate);

  const line = getLineConfig(fareMatrix, activeLineKey);
  const route = getRouteByLineDirection(fareMatrix, activeLineKey, isReverse);
  const boardingMeta = boardingStop ? getStationMeta(route, boardingStop) : null;
  const dropOffMeta = dropOffStop ? getStationMeta(route, dropOffStop) : null;
  const baseFare =
    boardingStop && dropOffStop ? getFare(fareMatrix, route.routeId, boardingStop, dropOffStop) : null;
  const totals = getMultipliedFare(baseFare, passengerCount);

  return (
    <section
      aria-label="Current Fare Glance"
      className="jeepney-board flex flex-col items-stretch justify-between gap-3 border-l-[6px] bg-paper p-3.5 sm:flex-row sm:items-center sm:px-5 sm:py-3.5"
      style={{ borderLeftColor: line.colorHex }}
    >
      {/* Left: Sakayan -> Babaan Route Sign */}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.14em] text-muted uppercase">
            <span className="size-1.5 bg-kalsada" aria-hidden="true" />
            CURRENT PAMASAHE
          </span>
          <span
            className="px-2 py-0.5 font-mono text-[10px] font-extrabold text-white"
            style={{ backgroundColor: line.colorHex }}
          >
            {line.code}
          </span>
          {isCustomized && (
            <button
              type="button"
              onClick={() => navigate("settings", { settingsTab: "fare-matrix" })}
              title="Custom Fare Matrix active — click to edit"
              className="inline-flex items-center gap-1"
            >
              <Badge variant="kalsada">
                <SlidersHorizontal className="size-3" />
                CUSTOM MATRIX
              </Badge>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="min-w-0">
            <span className="block text-[9px] font-extrabold tracking-[0.12em] text-muted">
              SAKAYAN · {boardingMeta?.code ?? "—"}
            </span>
            <strong className="font-signboard block truncate text-lg font-extrabold tracking-wide text-ink sm:text-xl">
              {boardingMeta?.label ?? "Select Boarding"}
            </strong>
          </div>

          <div className="flex min-w-10 flex-1 items-center gap-1 text-muted">
            <span
              className="h-0.5 flex-1"
              style={{ backgroundColor: line.colorHex }}
              aria-hidden="true"
            />
            <ArrowRight className="size-4 shrink-0" style={{ color: line.colorHex }} />
          </div>

          <div className="min-w-0 text-right sm:text-left">
            <span className="block text-[9px] font-extrabold tracking-[0.12em] text-muted">
              BABAAN · {dropOffMeta?.code ?? "—"}
            </span>
            <strong
              className="font-signboard block truncate text-lg font-extrabold tracking-wide sm:text-xl"
              style={{ color: line.colorHex }}
            >
              {dropOffMeta?.label ?? "Select Drop-Off"}
            </strong>
          </div>
        </div>
      </div>

      {/* Right: Regular & Discount Totals */}
      <div className="grid shrink-0 grid-cols-2 divide-x divide-line border-t border-line pt-2.5 sm:border-t-0 sm:border-l sm:pt-0">
        <div className="flex min-w-28 flex-col justify-center pr-3 text-right sm:px-4">
          <span className="text-[9px] font-extrabold tracking-[0.12em] text-muted">
            REGULAR · {passengerCount}P
          </span>
          <strong className="mt-0.5 font-mono text-2xl leading-none font-extrabold tabular-nums text-ink sm:text-3xl">
            {totals ? `₱${totals.regular}` : "—"}
          </strong>
          {baseFare && passengerCount > 1 && (
            <span className="mt-0.5 font-mono text-[10px] font-semibold text-muted">
              ₱{baseFare.regular} × {passengerCount}
            </span>
          )}
        </div>

        <div className="flex min-w-28 flex-col justify-center pl-3 text-right sm:px-4">
          <span className="text-[9px] font-extrabold tracking-[0.12em] text-discount">
            DISCOUNT · {passengerCount}P
          </span>
          <strong className="mt-0.5 font-mono text-2xl leading-none font-extrabold tabular-nums text-discount sm:text-3xl">
            {totals ? `₱${totals.discounted}` : "—"}
          </strong>
          {baseFare && passengerCount > 1 && (
            <span className="mt-0.5 font-mono text-[10px] font-semibold text-discount/80">
              ₱{baseFare.discounted} × {passengerCount}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
