import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Bus,
  Eye,
  Monitor,
  TrendingUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { Badge, FieldInput, FieldSelect, SignboardCard, Switch } from "@/components/ui/primitives";
import { buildAnalyticsReport } from "@/domain/analytics/analyticsEngine";
import type { AnalyticsQuery, AnalyticsRangePreset, PeriodDelta } from "@/domain/analytics/analyticsTypes";
import {
  formatDateShort,
  formatDuration,
  formatShortDuration,
  formatSignedCurrency,
  formatSignedNumber,
  formatTime
} from "@/domain/trips/tripMath";
import type { TripRecord } from "@/domain/trips/tripTypes";
import { JEEPS } from "@/domain/vehicles/jeeps";
import { TripDetailModal } from "@/features/trips/TripDetailAndEditModals";
import type { DeviceCapabilities } from "@/hooks/useDeviceCapabilities";
import { cn } from "@/lib/cn";
import { useFareStore } from "@/stores/useFareStore";
import { useTripsStore } from "@/stores/useTripsStore";
import { useUiStore } from "@/stores/useUiStore";

const RANGE_PRESETS: Array<{ id: AnalyticsRangePreset; label: string }> = [
  { id: "today", label: "TODAY" },
  { id: "24h", label: "24H" },
  { id: "7d", label: "7 DAYS" },
  { id: "30d", label: "30 DAYS" },
  { id: "all", label: "ALL TIME" },
  { id: "custom", label: "CUSTOM" }
];

function DeltaBadge({ delta, inverseColor = false }: { delta?: PeriodDelta; inverseColor?: boolean }) {
  if (!delta) return null;
  const isUp = delta.delta > 0;
  const isFlat = delta.delta === 0;
  const positiveGood = inverseColor ? !isUp : isUp;

  return (
    <span
      className={cn(
        "mt-1 inline-flex items-center gap-0.5 text-[10px] font-extrabold",
        isFlat ? "text-muted" : positiveGood ? "text-success" : "text-discount"
      )}
    >
      {!isFlat &&
        (isUp ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />)}
      <span>
        {delta.percentChange !== null
          ? `${delta.percentChange >= 0 ? "+" : ""}${delta.percentChange}% vs prev`
          : delta.delta === 0
            ? "No change vs prev"
            : `${formatSignedNumber(delta.delta)} vs prev`}
      </span>
    </span>
  );
}

export function AnalyticsPage({ capabilities }: { capabilities: DeviceCapabilities }) {
  const trips = useTripsStore((s) => s.trips);
  const statSnapshots = useTripsStore((s) => s.statSnapshots);
  const lines = useFareStore((s) => s.fareMatrix.lines);
  const navigate = useUiStore((s) => s.navigate);

  const [rangePreset, setRangePreset] = useState<AnalyticsRangePreset>("7d");
  const [customFromDate, setCustomFromDate] = useState(() => {
    const d = new Date(Date.now() - 7 * 86_400_000);
    return d.toISOString().split("T")[0];
  });
  const [customToDate, setCustomToDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [routeId, setRouteId] = useState("all");
  const [direction, setDirection] = useState<"all" | "forward" | "reverse">("all");
  const [vehicleId, setVehicleId] = useState("all");
  const [tripType, setTripType] = useState<"all" | "full" | "custom">("all");
  const [comparePrevious, setComparePrevious] = useState(true);

  const [drilldownState, setDrilldownState] = useState<{
    title: string;
    tripIds: string[];
  } | null>(null);
  const [inspectedTrip, setInspectedTrip] = useState<TripRecord | null>(null);

  const query: AnalyticsQuery = useMemo(() => {
    let customStart: number | null = null;
    let customEnd: number | null = null;
    if (rangePreset === "custom" && customFromDate && customToDate) {
      customStart = new Date(`${customFromDate}T00:00:00`).getTime();
      customEnd = new Date(`${customToDate}T23:59:59.999`).getTime();
    }
    return {
      rangePreset,
      customStart,
      customEnd,
      routeId,
      direction,
      vehicleId,
      tripType,
      comparePrevious: comparePrevious && rangePreset !== "all"
    };
  }, [
    rangePreset,
    customFromDate,
    customToDate,
    routeId,
    direction,
    vehicleId,
    tripType,
    comparePrevious
  ]);

  const report = useMemo(
    () => buildAnalyticsReport(trips, statSnapshots, query),
    [trips, statSnapshots, query]
  );

  const drilldownTrips = useMemo(() => {
    if (!drilldownState) return [];
    const idSet = new Set(drilldownState.tripIds);
    return trips
      .filter((t) => idSet.has(t.id))
      .sort((a, b) => b.startedAt - a.startedAt);
  }, [drilldownState, trips]);

  // Capability-aware gate: Desktop & Laptop only
  if (!capabilities.isDesktopAnalyticsCapable) {
    return (
      <SignboardCard accentColor="var(--color-asphalt)" rivets>
        <div className="flex flex-col items-center gap-3 bg-paper p-8 text-center">
          <span className="grid size-14 place-items-center bg-asphalt text-kalsada">
            <Monitor className="size-7" />
          </span>
          <h1 className="font-signboard text-2xl font-extrabold text-brand">
            ANALYTICS IS DESKTOP &amp; LAPTOP ONLY
          </h1>
          <p className="max-w-md text-xs leading-relaxed text-muted">
            PAMASAHE’s multi-chart Analytics suite is engineered for larger desktop and laptop screens
            with pointer/keyboard controls. Your summary logbook metrics remain fully available inside
            My Trips.
          </p>
          <Button variant="primary" size="md" onClick={() => navigate("trips")}>
            <Bus className="size-4" />
            <span>GO TO MY TRIPS</span>
          </Button>
        </div>
      </SignboardCard>
    );
  }

  const { summary, comparison } = report;

  return (
    <div className="flex flex-col gap-4">
      {/* Header Banner */}
      <div className="jeepney-board flex flex-wrap items-center justify-between gap-3 border-l-[6px] border-l-kalsada bg-asphalt px-5 py-3.5 text-cream">
        <div>
          <span className="block text-[9px] font-extrabold tracking-[0.16em] text-kalsada uppercase">
            DESKTOP TELEMETRY • REAL STORED RUN DATA ONLY
          </span>
          <h1 className="font-signboard text-2xl font-extrabold tracking-[0.08em] text-white">
            DRIVER ANALYTICS &amp; PERFORMANCE BOARD
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {comparison && (
            <Badge variant="kalsada">
              COMPARING {comparison.rangeLabel} vs {comparison.previousRangeLabel}
            </Badge>
          )}
          <span className="font-mono text-xs font-bold text-chrome">
            {summary.totalTrips} matching trip{summary.totalTrips === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {/* Interactive Filter & Date Comparison Controls */}
      <SignboardCard accentColor="var(--color-brand)">
        <div className="flex flex-col gap-3 bg-cream p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex overflow-x-auto border border-asphalt/30 bg-paper">
              {RANGE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setRangePreset(preset.id)}
                  className={cn(
                    "min-h-9 border-r border-line px-3 text-[10px] font-extrabold tracking-wider transition last:border-r-0",
                    rangePreset === preset.id
                      ? "bg-asphalt text-kalsada"
                      : "text-muted hover:bg-cream hover:text-ink"
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {rangePreset === "custom" && (
              <div className="flex items-center gap-2">
                <FieldInput
                  type="date"
                  aria-label="Custom range start date"
                  value={customFromDate}
                  onChange={(e) => setCustomFromDate(e.target.value)}
                  className="min-h-9 w-36 py-1 text-xs"
                />
                <span className="text-xs font-bold text-muted">to</span>
                <FieldInput
                  type="date"
                  aria-label="Custom range end date"
                  value={customToDate}
                  onChange={(e) => setCustomToDate(e.target.value)}
                  className="min-h-9 w-36 py-1 text-xs"
                />
              </div>
            )}

            <label
              className={cn(
                "flex items-center gap-2 text-xs font-extrabold",
                rangePreset === "all" ? "text-muted opacity-50" : "text-ink"
              )}
            >
              <Switch
                checked={comparePrevious && rangePreset !== "all"}
                disabled={rangePreset === "all"}
                onCheckedChange={setComparePrevious}
                aria-label="Compare with previous period"
              />
              <span>COMPARE PREVIOUS PERIOD</span>
            </label>
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            <FieldSelect
              aria-label="Filter analytics by corridor"
              value={routeId}
              onChange={(e) => setRouteId(e.target.value)}
              className="min-h-9 py-1 text-xs"
            >
              <option value="all">All Corridors</option>
              {lines.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.code})
                </option>
              ))}
            </FieldSelect>

            <FieldSelect
              aria-label="Filter analytics by direction"
              value={direction}
              onChange={(e) => setDirection(e.target.value as "all" | "forward" | "reverse")}
              className="min-h-9 py-1 text-xs"
            >
              <option value="all">Both Directions</option>
              <option value="forward">Outbound (From Bulakan)</option>
              <option value="reverse">Inbound (To Bulakan)</option>
            </FieldSelect>

            <FieldSelect
              aria-label="Filter analytics by jeepney"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="min-h-9 py-1 text-xs"
            >
              <option value="all">All Jeepneys</option>
              {JEEPS.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.name}
                </option>
              ))}
            </FieldSelect>

            <FieldSelect
              aria-label="Filter analytics by trip type"
              value={tripType}
              onChange={(e) => setTripType(e.target.value as "all" | "full" | "custom")}
              className="min-h-9 py-1 text-xs"
            >
              <option value="all">All Trip Types</option>
              <option value="full">Full Route (P2P)</option>
              <option value="custom">Custom Stops</option>
            </FieldSelect>
          </div>
        </div>
      </SignboardCard>

      {/* Empty Analytics State */}
      {summary.totalTrips === 0 ? (
        <SignboardCard accentColor="var(--color-line)">
          <div className="flex min-h-72 flex-col items-center justify-center gap-3 bg-paper p-8 text-center">
            <BarChart3 className="size-10 text-muted/40" />
            <h2 className="font-signboard text-2xl font-extrabold text-ink">
              NO COMPLETED TRIPS IN THIS RANGE
            </h2>
            <p className="max-w-md text-xs leading-relaxed text-muted">
              PAMASAHE Analytics calculates every chart strictly from real completed runs stored in
              IndexedDB—no synthetic placeholder metrics. Complete a biyahe or broaden your date range.
            </p>
            <div className="flex gap-2">
              {rangePreset !== "all" && (
                <Button variant="outline" size="sm" onClick={() => setRangePreset("all")}>
                  VIEW ALL TIME
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={() => navigate("trips")}>
                START A BIYAHE
              </Button>
            </div>
          </div>
        </SignboardCard>
      ) : (
        <>
          {/* KPI Executive Strip */}
          <div className="grid grid-cols-3 gap-3 xl:grid-cols-6">
            <div className="jeepney-board bg-paper p-3.5">
              <span className="block text-[9px] font-extrabold text-muted">COMPLETED TRIPS</span>
              <strong className="font-signboard mt-1 block text-3xl font-extrabold text-ink">
                {summary.totalTrips}
              </strong>
              <span className="block text-[10px] text-muted">
                {summary.fullRouteTrips} Full · {summary.customTrips} Custom
              </span>
              <DeltaBadge delta={comparison?.totalTrips} />
            </div>

            <div className="jeepney-board bg-paper p-3.5">
              <span className="block text-[9px] font-extrabold text-muted">WALLET CHANGE</span>
              <strong
                className={cn(
                  "font-signboard mt-1 block text-3xl font-extrabold tabular-nums",
                  summary.totalCash >= 0 ? "text-success" : "text-discount"
                )}
              >
                {formatSignedCurrency(summary.totalCash)}
              </strong>
              <span className="block text-[10px] text-muted">
                Avg ₱{summary.avgCash.toLocaleString()} / trip
              </span>
              <DeltaBadge delta={comparison?.totalCash} />
            </div>

            <div className="jeepney-board bg-paper p-3.5">
              <span className="block text-[9px] font-extrabold text-muted">ADJUSTED NET</span>
              <strong
                className={cn(
                  "font-signboard mt-1 block text-3xl font-extrabold tabular-nums",
                  summary.adjustedNet >= 0 ? "text-success" : "text-discount"
                )}
              >
                {formatSignedCurrency(summary.adjustedNet)}
              </strong>
              <span className="block text-[10px] text-muted">
                Staff −₱{summary.totalStaffExpenses.toLocaleString()}
              </span>
              <DeltaBadge delta={comparison?.adjustedNet} />
            </div>

            <div className="jeepney-board bg-paper p-3.5">
              <span className="block text-[9px] font-extrabold text-muted">DRIVING DURATION</span>
              <strong className="font-signboard mt-1 block text-3xl font-extrabold text-brand">
                {formatShortDuration(summary.totalDurationMs)}
              </strong>
              <span className="block text-[10px] text-muted">
                Avg {formatDuration(summary.avgDurationMs)} / trip
              </span>
              <DeltaBadge delta={comparison?.totalDurationMs} />
            </div>

            <div className="jeepney-board bg-paper p-3.5">
              <span className="block text-[9px] font-extrabold text-muted">REAL CASH / HR</span>
              <strong className="font-signboard mt-1 block text-3xl font-extrabold text-ink">
                {summary.cashPerHour !== null
                  ? `₱${summary.cashPerHour.toLocaleString()}`
                  : "—"}
              </strong>
              <span className="block text-[10px] text-muted">
                {summary.adjustedNetPerHour !== null
                  ? `Net ₱${summary.adjustedNetPerHour.toLocaleString()}/hr`
                  : "Needs ≥ 3m drive time"}
              </span>
            </div>

            <div className="jeepney-board bg-paper p-3.5">
              <span className="block text-[9px] font-extrabold text-muted">PASSENGER LOAD</span>
              <strong className="font-signboard mt-1 block text-3xl font-extrabold text-brand">
                {summary.totalPassengers !== null ? summary.totalPassengers.toLocaleString() : "—"}
              </strong>
              <span className="block text-[10px] text-muted">
                {summary.totalSabit > 0
                  ? `Includes +${summary.totalSabit} sabit`
                  : `${summary.passengerTrackedTrips} tracked trips`}
              </span>
            </div>
          </div>

          {/* Row 1 Charts: Earnings Trend + Cash vs Expenses */}
          <div className="grid grid-cols-2 gap-4">
            <SignboardCard accentColor="var(--color-success)">
              <div className="flex items-center justify-between border-b border-line bg-cream-deep/70 px-4 py-2.5">
                <div>
                  <h2 className="font-signboard text-base font-extrabold text-brand">
                    EARNINGS &amp; ADJUSTED NET TREND
                  </h2>
                  <span className="text-[10px] text-muted">
                    Click any point or bar below to inspect underlying trip records
                  </span>
                </div>
                <TrendingUp className="size-4 text-success" />
              </div>
              <div className="h-72 bg-paper p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={report.timeSeries}
                    onClick={(state) => {
                      const idx = typeof state?.activeTooltipIndex === "number" ? state.activeTooltipIndex : -1;
                      const pt = idx >= 0 ? report.timeSeries[idx] : undefined;
                      if (pt && pt.tripIds.length > 0) {
                        setDrilldownState({
                          title: `Trips on ${pt.label}`,
                          tripIds: pt.tripIds
                        });
                      }
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e3dccb" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#5a6372" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#5a6372" }} />
                    <Tooltip
                      formatter={(val) => `₱${Number(val ?? 0).toLocaleString()}`}
                      contentStyle={{
                        backgroundColor: "#fbf7ec",
                        borderColor: "#17191e",
                        fontSize: "12px"
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Area
                      type="monotone"
                      dataKey="walletChange"
                      name="Wallet Change"
                      stroke="#16181d"
                      fill="#16181d"
                      fillOpacity={0.12}
                      strokeWidth={2.5}
                    />
                    <Area
                      type="monotone"
                      dataKey="adjustedNet"
                      name="Adjusted Net"
                      stroke="#115e3b"
                      fill="#115e3b"
                      fillOpacity={0.22}
                      strokeWidth={2.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </SignboardCard>

            <SignboardCard accentColor="var(--color-kalsada-strong)">
              <div className="border-b border-line bg-cream-deep/70 px-4 py-2.5">
                <h2 className="font-signboard text-base font-extrabold text-brand">
                  TRIP FREQUENCY &amp; DRIVING DURATION
                </h2>
                <span className="text-[10px] text-muted">
                  Completed trips count vs total minutes driven per period bucket
                </span>
              </div>
              <div className="h-72 bg-paper p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={report.timeSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e3dccb" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#5a6372" }} />
                    <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 11, fill: "#5a6372" }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: "#5a6372" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#fbf7ec",
                        borderColor: "#17191e",
                        fontSize: "12px"
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Bar yAxisId="left" dataKey="trips" name="Completed Trips" fill="#115e3b" radius={[2, 2, 0, 0]} />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="durationMinutes"
                      name="Drive Minutes"
                      stroke="#f5b700"
                      strokeWidth={3}
                      dot={{ r: 3 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </SignboardCard>
          </div>

          {/* Row 2 Charts: Staff Expenses Breakdown + Top Custom Stops */}
          <div className="grid grid-cols-2 gap-4">
            <SignboardCard accentColor="var(--color-discount)">
              <div className="border-b border-line bg-cream-deep/70 px-4 py-2.5">
                <h2 className="font-signboard text-base font-extrabold text-brand">
                  STAFF EXPENSES BREAKDOWN (CONDUCTOR VS BARKER)
                </h2>
                <span className="text-[10px] text-muted">
                  Recorded staff costs across each time bucket
                </span>
              </div>
              <div className="h-64 bg-paper p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.timeSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e3dccb" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#5a6372" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#5a6372" }} />
                    <Tooltip
                      formatter={(val) => `₱${Number(val ?? 0).toLocaleString()}`}
                      contentStyle={{
                        backgroundColor: "#fbf7ec",
                        borderColor: "#17191e",
                        fontSize: "12px"
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Bar dataKey="conductorExpenses" stackId="staff" name="Conductor" fill="#0b6fa4" />
                    <Bar dataKey="barkerExpenses" stackId="staff" name="Barker" fill="#c8232c" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SignboardCard>

            <SignboardCard accentColor="var(--color-brand-bright)">
              <div className="border-b border-line bg-cream-deep/70 px-4 py-2.5">
                <h2 className="font-signboard text-base font-extrabold text-brand">
                  CUSTOM STOP ACTIVITY (MOST LOGGED BABAAN)
                </h2>
                <span className="text-[10px] text-muted">
                  Derived strictly from explicit custom-trip stop logs
                </span>
              </div>
              <div className="h-64 bg-paper p-3">
                {report.stopActivity.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs font-semibold text-muted">
                    No custom-trip stop logs recorded in this range.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.stopActivity.slice(0, 8)} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e3dccb" />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#5a6372" }} />
                      <YAxis type="category" dataKey="label" width={110} tick={{ fontSize: 11, fill: "#14171d" }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#fbf7ec",
                          borderColor: "#17191e",
                          fontSize: "12px"
                        }}
                      />
                      <Bar dataKey="count" name="Drop-Offs Logged" fill="#115e3b" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </SignboardCard>
          </div>

          {/* Row 3 Tables: Route Performance + Vehicle Performance (with Drill-Down!) */}
          <div className="grid grid-cols-2 gap-4">
            <SignboardCard accentColor="var(--color-malolos)">
              <div className="border-b border-line bg-cream-deep/70 px-4 py-2.5">
                <h2 className="font-signboard text-base font-extrabold text-brand">
                  ROUTE PERFORMANCE
                </h2>
                <span className="text-[10px] text-muted">
                  Click any corridor row to drill into its individual trips
                </span>
              </div>
              <div className="overflow-x-auto bg-paper">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="bg-asphalt text-[10px] font-extrabold text-cream">
                    <tr>
                      <th className="px-3 py-2">ROUTE</th>
                      <th className="px-3 py-2 text-right">TRIPS</th>
                      <th className="px-3 py-2 text-right">NET</th>
                      <th className="px-3 py-2 text-right">AVG TIME</th>
                      <th className="px-3 py-2 text-right">₱/HR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {report.routePerformance.map((row) => (
                      <tr
                        key={row.key}
                        onClick={() =>
                          setDrilldownState({ title: row.label, tripIds: row.tripIds })
                        }
                        className="cursor-pointer hover:bg-cream"
                      >
                        <td className="px-3 py-2.5 font-bold text-ink">{row.label}</td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold">{row.trips}</td>
                        <td
                          className={cn(
                            "px-3 py-2.5 text-right font-mono font-extrabold",
                            row.adjustedNet >= 0 ? "text-success" : "text-discount"
                          )}
                        >
                          {formatSignedCurrency(row.adjustedNet)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-muted">
                          {formatDuration(row.avgDurationMs)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-brand">
                          {row.cashPerHour !== null ? `₱${row.cashPerHour.toLocaleString()}` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SignboardCard>

            <SignboardCard accentColor="var(--color-guiguinto)">
              <div className="border-b border-line bg-cream-deep/70 px-4 py-2.5">
                <h2 className="font-signboard text-base font-extrabold text-brand">
                  VEHICLE (JEEPNEY) PERFORMANCE
                </h2>
                <span className="text-[10px] text-muted">
                  Earnings, average load, capacity utilization, and sabit frequency
                </span>
              </div>
              <div className="overflow-x-auto bg-paper">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="bg-asphalt text-[10px] font-extrabold text-cream">
                    <tr>
                      <th className="px-3 py-2">JEEPNEY</th>
                      <th className="px-3 py-2 text-right">TRIPS</th>
                      <th className="px-3 py-2 text-right">NET</th>
                      <th className="px-3 py-2 text-right">AVG LOAD</th>
                      <th className="px-3 py-2 text-right">SABIT RUNS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {report.vehiclePerformance.map((row) => (
                      <tr
                        key={row.vehicleId}
                        onClick={() =>
                          setDrilldownState({ title: row.vehicleName, tripIds: row.tripIds })
                        }
                        className="cursor-pointer hover:bg-cream"
                      >
                        <td className="px-3 py-2.5">
                          <strong className="block text-ink">{row.vehicleName}</strong>
                          <span className="text-[10px] text-muted">Cap {row.capacity}</span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold">{row.trips}</td>
                        <td
                          className={cn(
                            "px-3 py-2.5 text-right font-mono font-extrabold",
                            row.adjustedNet >= 0 ? "text-success" : "text-discount"
                          )}
                        >
                          {formatSignedCurrency(row.adjustedNet)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono">
                          {row.avgLoad !== null
                            ? `${row.avgLoad} (${row.utilizationPct ?? 0}%)`
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-muted">
                          {row.sabitTrips}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SignboardCard>
          </div>

          {/* Row 4 Charts: EXP & Reputation Progression (strictly tracked points only) */}
          <div className="grid grid-cols-2 gap-4">
            <SignboardCard accentColor="var(--color-brand)">
              <div className="border-b border-line bg-cream-deep/70 px-4 py-2.5">
                <h2 className="font-signboard text-base font-extrabold text-brand">
                  EXP PROGRESSION
                </h2>
                <span className="text-[10px] text-muted">
                  Plotted solely from trips &amp; manual snapshots where EXP was recorded
                </span>
              </div>
              <div className="h-56 bg-paper p-3">
                {report.expProgression.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs font-semibold text-muted">
                    No EXP entries recorded in this range yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={report.expProgression}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e3dccb" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#5a6372" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#5a6372" }} domain={["auto", "auto"]} />
                      <Tooltip
                        formatter={(val) => `${Number(val ?? 0).toLocaleString()} EXP`}
                        contentStyle={{
                          backgroundColor: "#fbf7ec",
                          borderColor: "#17191e",
                          fontSize: "12px"
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="value"
                        name="Recorded EXP"
                        stroke="#0b6fa4"
                        strokeWidth={2.5}
                        dot={{ r: 3.5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </SignboardCard>

            <SignboardCard accentColor="var(--color-guiguinto)">
              <div className="border-b border-line bg-cream-deep/70 px-4 py-2.5">
                <h2 className="font-signboard text-base font-extrabold text-brand">
                  REPUTATION PROGRESSION
                </h2>
                <span className="text-[10px] text-muted">
                  Plotted solely from trips &amp; manual snapshots where Reputation was recorded
                </span>
              </div>
              <div className="h-56 bg-paper p-3">
                {report.reputationProgression.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs font-semibold text-muted">
                    No Reputation entries recorded in this range yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={report.reputationProgression}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e3dccb" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#5a6372" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#5a6372" }} domain={["auto", "auto"]} />
                      <Tooltip
                        formatter={(val) => `${Number(val ?? 0).toLocaleString()} Rep`}
                        contentStyle={{
                          backgroundColor: "#fbf7ec",
                          borderColor: "#17191e",
                          fontSize: "12px"
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="value"
                        name="Recorded Reputation"
                        stroke="#7e22ce"
                        strokeWidth={2.5}
                        dot={{ r: 3.5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </SignboardCard>
          </div>
        </>
      )}

      {/* Drill-down Trips List Dialog */}
      <Dialog open={Boolean(drilldownState)} onOpenChange={(o) => !o && setDrilldownState(null)}>
        <DialogContent maxWidthClass="max-w-2xl">
          <DialogHeader
            kicker="ANALYTICS DRILL-DOWN"
            title={drilldownState?.title ?? "UNDERLYING TRIPS"}
            subtitle={`${drilldownTrips.length} trip record(s) included`}
          />
          <DialogBody>
            <div className="max-h-96 divide-y divide-line overflow-y-auto border border-line bg-paper text-xs">
              {drilldownTrips.map((trip) => (
                <div
                  key={trip.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-cream"
                >
                  <div>
                    <strong className="font-signboard text-base font-extrabold text-ink">
                      {trip.origin} → {trip.destination}
                    </strong>
                    <div className="text-[11px] text-muted">
                      {formatDateShort(trip.startedAt)} · {formatTime(trip.startedAt)} ·{" "}
                      {formatDuration(trip.durationMs)} · {trip.vehicleName}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right font-mono">
                      <strong
                        className={cn(
                          "block font-extrabold",
                          (trip.adjustedNet ?? 0) >= 0 ? "text-success" : "text-discount"
                        )}
                      >
                        {formatSignedCurrency(trip.adjustedNet)}
                      </strong>
                      <span className="text-[10px] text-muted">
                        Wallet {formatSignedCurrency(trip.walletChange)}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setInspectedTrip(trip)}
                    >
                      <Eye className="size-3.5" />
                      <span>INSPECT</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>

      <TripDetailModal trip={inspectedTrip} onClose={() => setInspectedTrip(null)} />
    </div>
  );
}
