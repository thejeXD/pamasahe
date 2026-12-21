import { useEffect, useRef } from "react";
import {
  getLineConfig,
  getRouteByLineDirection,
  getValidDropOffStops
} from "@/domain/routes/fareEngine";
import { cn } from "@/lib/cn";
import { useFareStore } from "@/stores/useFareStore";

export function RouteDiagram() {
  const fareMatrix = useFareStore((s) => s.fareMatrix);
  const activeLineKey = useFareStore((s) => s.activeLineKey);
  const isReverse = useFareStore((s) => s.isReverse);
  const boardingStop = useFareStore((s) => s.boardingStop);
  const dropOffStop = useFareStore((s) => s.dropOffStop);
  const setDropOffStop = useFareStore((s) => s.setDropOffStop);
  const setBoardingStop = useFareStore((s) => s.setBoardingStop);

  const scrollRef = useRef<HTMLDivElement>(null);

  const line = getLineConfig(fareMatrix, activeLineKey);
  const route = getRouteByLineDirection(fareMatrix, activeLineKey, isReverse);
  const stations = route.stations;

  const validDrops = new Set(
    (boardingStop
      ? getValidDropOffStops(route, boardingStop, { directionalOnly: true })
      : []
    ).map((s) => s.name)
  );
  const validBoardings = new Set(Object.keys(route.matrix));

  const boardingIdx = Math.max(
    0,
    stations.findIndex((s) => s.name === boardingStop)
  );
  const destIdx = stations.findIndex((s) => s.name === dropOffStop);
  const effectiveDestIdx = destIdx >= boardingIdx ? destIdx : boardingIdx;

  const totalSegments = Math.max(1, stations.length - 1);
  const startPct = (boardingIdx / totalSegments) * 100;
  const spanPct = Math.max(0, ((effectiveDestIdx - boardingIdx) / totalSegments) * 100);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const selectedEl = container.querySelector<HTMLElement>("[data-selected-dest='true']");
    if (selectedEl && container.scrollWidth > container.clientWidth) {
      const targetLeft =
        selectedEl.offsetLeft - container.clientWidth / 2 + selectedEl.clientWidth / 2;
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
    }
  }, [activeLineKey, isReverse, dropOffStop]);

  const minWidthClass = stations.length > 6 ? "min-w-[820px]" : "min-w-[420px]";

  return (
    <section
      aria-label="Route Station Diagram"
      className="jeepney-board overflow-hidden bg-paper px-3 py-3 sm:px-4"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] font-extrabold tracking-[0.12em] text-muted uppercase">
        <span>CORRIDOR ROUTE LINE · TAP STOP TO SELECT BABAAN (SHIFT+CLICK FOR SAKAYAN)</span>
        <span className="hidden font-mono sm:inline">
          {stations.length} STOPS · {line.code}
        </span>
      </div>

      <div ref={scrollRef} className="overflow-x-auto pb-1">
        <div className={cn("relative px-6 pt-7 pb-2", minWidthClass)}>
          {/* Track bar */}
          <div className="absolute top-[43px] right-12 left-12 h-1.5 bg-chrome-bright">
            <div
              className="absolute inset-y-0 transition-all duration-300"
              style={{
                left: `${startPct}%`,
                width: `${spanPct}%`,
                backgroundColor: line.colorHex
              }}
            />
          </div>

          <div className="relative z-10 flex items-start justify-between">
            {stations.map((st, idx) => {
              const isOrigin = st.name === boardingStop;
              const isSelectedDest = st.name === dropOffStop;
              const isPassed = idx > boardingIdx && idx < effectiveDestIdx;
              const isBeyond = idx < boardingIdx || idx > effectiveDestIdx;
              const canDrop = validDrops.has(st.name);
              const canBoard = validBoardings.has(st.name);

              return (
                <button
                  key={`${route.routeId}-${st.name}`}
                  type="button"
                  data-selected-dest={isSelectedDest ? "true" : "false"}
                  disabled={!canDrop && !canBoard}
                  onClick={(e) => {
                    if (e.shiftKey && canBoard) {
                      setBoardingStop(st.name);
                    } else if (canDrop) {
                      setDropOffStop(st.name);
                    } else if (canBoard) {
                      setBoardingStop(st.name);
                    }
                  }}
                  title={`${st.label} (${st.code})${canDrop ? " — Click to set Drop-off" : canBoard ? " — Click to set Boarding" : ""}`}
                  className={cn(
                    "group flex w-20 flex-col items-center text-center transition focus-visible:outline-none sm:w-24",
                    isBeyond && !isOrigin && "opacity-50 hover:opacity-90"
                  )}
                >
                  <div className="relative grid h-8 place-items-center">
                    {isOrigin && (
                      <span className="absolute -top-5 left-1/2 -translate-x-1/2 bg-asphalt px-1.5 py-0.5 text-[8px] font-extrabold tracking-wider whitespace-nowrap text-kalsada">
                        SAKAY
                      </span>
                    )}
                    {isSelectedDest && (
                      <span
                        className="absolute -top-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 text-[8px] font-extrabold tracking-wider whitespace-nowrap text-white"
                        style={{ backgroundColor: line.colorHex }}
                      >
                        BABA
                      </span>
                    )}

                    <span
                      className={cn(
                        "block rounded-full border-[3px] bg-paper transition-transform group-hover:scale-125",
                        isSelectedDest ? "size-5 border-4" : "size-4"
                      )}
                      style={{
                        borderColor:
                          isOrigin || isPassed || isSelectedDest ? line.colorHex : "#9aa4b2",
                        backgroundColor: isOrigin || isPassed ? line.colorHex : "#ffffff",
                        boxShadow: isSelectedDest ? `0 0 0 4px ${line.colorHex}33` : undefined
                      }}
                    />
                  </div>

                  <span className="mt-1 font-mono text-[9px] font-bold text-muted">
                    {st.code}
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 max-w-20 text-[11px] leading-tight font-bold sm:max-w-24",
                      isSelectedDest ? "font-extrabold" : "text-ink"
                    )}
                    style={isSelectedDest ? { color: line.colorHex } : undefined}
                  >
                    {st.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
