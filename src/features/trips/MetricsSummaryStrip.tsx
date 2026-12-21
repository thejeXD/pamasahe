import { BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SignboardCard } from "@/components/ui/primitives";
import { getTimePresetLabel } from "@/domain/trips/tripFilters";
import {
  formatDuration,
  formatSignedCurrency,
  formatSignedNumber
} from "@/domain/trips/tripMath";
import type { TripSummaryStats } from "@/domain/trips/tripTypes";
import type { DeviceCapabilities } from "@/hooks/useDeviceCapabilities";
import { cn } from "@/lib/cn";
import { useTripsStore } from "@/stores/useTripsStore";
import { useUiStore } from "@/stores/useUiStore";

interface MetricsSummaryStripProps {
  stats: TripSummaryStats;
  capabilities: DeviceCapabilities;
}

export function MetricsSummaryStrip({ stats, capabilities }: MetricsSummaryStripProps) {
  const filters = useTripsStore((s) => s.filters);
  const navigate = useUiStore((s) => s.navigate);

  const cards: Array<{
    label: string;
    value: string;
    sub: string;
    tone?: "positive" | "negative" | "neutral";
    compactText?: boolean;
  }> = [
    {
      label: "TOTAL TRIPS",
      value: String(stats.totalTrips),
      sub: "COMPLETED RUNS"
    },
    {
      label: "WALLET CHANGE",
      value: formatSignedCurrency(stats.totalCash),
      sub: "OBSERVED CASH DELTA",
      tone: stats.totalCash >= 0 ? "positive" : "negative"
    },
    {
      label: "STAFF EXPENSES",
      value: `₱${stats.totalStaffExpenses.toLocaleString()}`,
      sub: `COND ₱${stats.conductorExpenses.toLocaleString()} · BARK ₱${stats.barkerExpenses.toLocaleString()}`
    },
    {
      label: "ADJUSTED NET",
      value: formatSignedCurrency(stats.adjustedNet),
      sub: "UNPAID STAFF DEDUCTED",
      tone: stats.adjustedNet >= 0 ? "positive" : "negative"
    },
    {
      label: "COIN CHANGE",
      value: formatSignedNumber(stats.netCoins),
      sub: "NET COIN DIFFERENCE",
      tone: stats.netCoins >= 0 ? "positive" : "negative"
    },
    {
      label: "DRIVING TIME",
      value: formatDuration(stats.totalDurationMs),
      sub: "TOTAL ELAPSED"
    },
    {
      label: "AVG DRIVE TIME",
      value: formatDuration(stats.avgDurationMs),
      sub:
        stats.totalTrips > 0
          ? `OVER ${stats.totalTrips} COMPLETED TRIP${stats.totalTrips === 1 ? "" : "S"}`
          : "NO COMPLETED TRIPS"
    },
    {
      label: "TOP CUSTOM STOP",
      value: stats.topCustomStop?.label ?? "—",
      sub: stats.topCustomStop
        ? `${stats.topCustomStop.count} DROP-OFF${stats.topCustomStop.count === 1 ? "" : "S"}`
        : "CUSTOM TRIPS ONLY",
      compactText: true
    },
    {
      label: "EXP CHANGE",
      value: stats.expChange === null ? "—" : formatSignedNumber(stats.expChange),
      sub: stats.expTrackedCount > 0 ? `${stats.expTrackedCount} TRACKED RUNS` : "NOT TRACKED"
    },
    {
      label: "REPUTATION",
      value: stats.reputationChange === null ? "—" : formatSignedNumber(stats.reputationChange),
      sub:
        stats.reputationTrackedCount > 0
          ? `${stats.reputationTrackedCount} TRACKED RUNS`
          : "NOT TRACKED"
    },
    {
      label: "AVG CASH / TRIP",
      value: `₱${stats.avgCash.toLocaleString()}`,
      sub: `AVG NET ${formatSignedCurrency(stats.avgAdjustedNet)}`
    },
    {
      label: "OBSERVED CASH / HR",
      value:
        stats.cashPerHour !== null
          ? `₱${stats.cashPerHour.toLocaleString()}/hr`
          : "—",
      sub: stats.insufficientDurationForRate
        ? "REQUIRES ≥ 3m DRIVING TIME"
        : stats.adjustedNetPerHour !== null
          ? `NET ₱${stats.adjustedNetPerHour.toLocaleString()}/hr`
          : "REAL RATE ONLY"
    }
  ];

  return (
    <SignboardCard accentColor="var(--color-asphalt)" rivets>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-cream-deep/80 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-extrabold tracking-[0.12em] text-muted">
            LOGBOOK METRICS:
          </span>
          <span className="bg-asphalt px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-kalsada">
            {getTimePresetLabel(filters.timePreset)}
          </span>
          {filters.routeId !== "all" && (
            <span className="bg-brand px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-white uppercase">
              {filters.routeId}
            </span>
          )}
          {filters.vehicleId !== "all" && (
            <span className="border border-brand bg-paper px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-brand uppercase">
              FILTERED JEEP
            </span>
          )}
          <span className="hidden text-[10px] font-medium text-muted lg:inline">
            • Computed strictly from completed local trip records
          </span>
        </div>

        {capabilities.isDesktopAnalyticsCapable && (
          <Button variant="asphalt" size="sm" onClick={() => navigate("analytics")}>
            <BarChart3 className="size-3.5 text-kalsada" />
            <span>DEEP ANALYTICS</span>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 divide-x divide-y divide-line bg-paper sm:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => (
          <div key={card.label} className="flex min-h-24 flex-col justify-center px-3.5 py-3">
            <span className="text-[9px] font-extrabold tracking-[0.1em] text-muted uppercase">
              {card.label}
            </span>
            <strong
              className={cn(
                "font-signboard my-1 truncate font-extrabold tabular-nums",
                card.compactText ? "text-lg leading-tight" : "text-2xl leading-none",
                card.tone === "positive" && "text-success",
                card.tone === "negative" && "text-discount",
                !card.tone && "text-ink"
              )}
              title={card.value}
            >
              {card.value}
            </strong>
            <span className="truncate text-[9px] font-bold tracking-wide text-muted uppercase">
              {card.sub}
            </span>
          </div>
        ))}
      </div>
    </SignboardCard>
  );
}
