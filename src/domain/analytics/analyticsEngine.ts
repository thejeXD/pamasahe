import { calculateTripSummary, MIN_RATE_DURATION_MS } from "../trips/tripMath";
import type { StatSnapshot, TripRecord } from "../trips/tripTypes";
import type {
  AnalyticsQuery,
  AnalyticsReport,
  PeriodComparison,
  PeriodDelta,
  ProgressionPoint,
  RoutePerformanceRow,
  StopActivityRow,
  TimeSeriesPoint,
  VehiclePerformanceRow
} from "./analyticsTypes";

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

function resolveBounds(
  query: AnalyticsQuery,
  now: number
): { start: number | null; end: number | null } {
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  switch (query.rangePreset) {
    case "today":
      return { start: todayStart.getTime(), end: now };
    case "24h":
      return { start: now - DAY_MS, end: now };
    case "7d":
      return { start: now - 7 * DAY_MS, end: now };
    case "30d":
      return { start: now - 30 * DAY_MS, end: now };
    case "custom": {
      const start = query.customStart ?? null;
      const end = query.customEnd ?? null;
      if (start !== null && end !== null && end >= start) {
        return { start, end };
      }
      return { start, end: end ?? now };
    }
    case "all":
    default:
      return { start: null, end: null };
  }
}

function matchesNonTimeFilters(trip: TripRecord, query: AnalyticsQuery): boolean {
  if (trip.status !== "completed") return false;
  if (query.routeId !== "all" && trip.routeId !== query.routeId) return false;
  if (query.direction !== "all" && trip.direction !== query.direction) return false;
  if (query.vehicleId !== "all" && trip.vehicleId !== query.vehicleId) return false;
  if (query.tripType !== "all" && trip.tripType !== query.tripType) return false;
  return true;
}

function makeDelta(current: number, previous: number): PeriodDelta {
  const delta = current - previous;
  const percentChange =
    previous !== 0 ? Math.round((delta / Math.abs(previous)) * 1000) / 10 : null;
  return { current, previous, delta, percentChange };
}

function formatBucketDate(epochMs: number, hourly: boolean): { key: string; label: string } {
  const d = new Date(epochMs);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  if (hourly) {
    const hh = String(d.getHours()).padStart(2, "0");
    const displayHour = d.getHours() % 12 || 12;
    const suffix = d.getHours() >= 12 ? "PM" : "AM";
    return {
      key: `${yyyy}-${mm}-${dd}T${hh}`,
      label: `${displayHour}${suffix}`
    };
  }
  return {
    key: `${yyyy}-${mm}-${dd}`,
    label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" })
  };
}

function formatRouteLabel(routeId: string, direction: "forward" | "reverse"): string {
  const map: Record<string, { forward: string; reverse: string }> = {
    malolos: { forward: "Bulakan → Malolos", reverse: "Malolos → Bulakan" },
    balagtas: { forward: "Bulakan → Balagtas", reverse: "Balagtas → Bulakan" },
    guiguinto: { forward: "Bulakan → Guiguinto", reverse: "Guiguinto → Bulakan" }
  };
  return map[routeId]?.[direction] ?? `${routeId.toUpperCase()} (${direction})`;
}

export function buildAnalyticsReport(
  allTrips: TripRecord[],
  statSnapshots: StatSnapshot[],
  query: AnalyticsQuery,
  now = Date.now()
): AnalyticsReport {
  const bounds = resolveBounds(query, now);
  const eligible = allTrips.filter((t) => matchesNonTimeFilters(t, query));

  const filtered = eligible
    .filter((t) => {
      if (bounds.start !== null && t.startedAt < bounds.start) return false;
      if (bounds.end !== null && t.startedAt > bounds.end) return false;
      return true;
    })
    .sort((a, b) => a.startedAt - b.startedAt);

  const summary = calculateTripSummary(filtered);

  // Period-over-period comparison (only for bounded ranges)
  let comparison: PeriodComparison | null = null;
  if (query.comparePrevious && bounds.start !== null && bounds.end !== null) {
    const span = Math.max(HOUR_MS, bounds.end - bounds.start);
    const prevEnd = bounds.start - 1;
    const prevStart = prevEnd - span;
    const prevTrips = eligible.filter((t) => t.startedAt >= prevStart && t.startedAt <= prevEnd);
    const prevSummary = calculateTripSummary(prevTrips);

    const fmt = (ms: number) =>
      new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });

    comparison = {
      rangeLabel: `${fmt(bounds.start)} – ${fmt(bounds.end)}`,
      previousRangeLabel: `${fmt(prevStart)} – ${fmt(prevEnd)}`,
      totalTrips: makeDelta(summary.totalTrips, prevSummary.totalTrips),
      totalCash: makeDelta(summary.totalCash, prevSummary.totalCash),
      adjustedNet: makeDelta(summary.adjustedNet, prevSummary.adjustedNet),
      totalStaffExpenses: makeDelta(summary.totalStaffExpenses, prevSummary.totalStaffExpenses),
      totalDurationMs: makeDelta(summary.totalDurationMs, prevSummary.totalDurationMs)
    };
  }

  // Time series buckets (hourly if range <= 48h, else daily)
  const useHourly =
    bounds.start !== null && bounds.end !== null && bounds.end - bounds.start <= 48 * HOUR_MS;
  const buckets = new Map<string, TimeSeriesPoint>();

  for (const trip of filtered) {
    const { key, label } = formatBucketDate(trip.startedAt, useHourly);
    const entry = buckets.get(key) ?? {
      bucketKey: key,
      label,
      trips: 0,
      walletChange: 0,
      adjustedNet: 0,
      staffExpenses: 0,
      conductorExpenses: 0,
      barkerExpenses: 0,
      durationMinutes: 0,
      passengers: 0,
      tripIds: []
    };

    entry.trips += 1;
    entry.walletChange += trip.walletChange ?? 0;
    entry.adjustedNet += trip.adjustedNet ?? trip.walletChange ?? 0;
    entry.staffExpenses += trip.staffExpenses ?? 0;
    for (const s of trip.staff) {
      if (s.type === "conductor") entry.conductorExpenses += s.payment;
      if (s.type === "barker") entry.barkerExpenses += s.payment;
    }
    entry.durationMinutes += Math.round(((trip.durationMs ?? 0) / 60_000) * 10) / 10;
    if (trip.passengerLoad !== null) entry.passengers += trip.passengerLoad;
    entry.tripIds.push(trip.id);

    buckets.set(key, entry);
  }

  const timeSeries = Array.from(buckets.values()).sort((a, b) =>
    a.bucketKey.localeCompare(b.bucketKey)
  );

  // Route performance
  const routeMap = new Map<string, { trips: TripRecord[]; routeId: string; direction: "forward" | "reverse" }>();
  for (const trip of filtered) {
    const key = `${trip.routeId}|${trip.direction}`;
    const group = routeMap.get(key) ?? {
      trips: [],
      routeId: trip.routeId,
      direction: trip.direction
    };
    group.trips.push(trip);
    routeMap.set(key, group);
  }

  const routePerformance: RoutePerformanceRow[] = Array.from(routeMap.entries())
    .map(([key, group]) => {
      const stats = calculateTripSummary(group.trips);
      return {
        key,
        routeId: group.routeId,
        direction: group.direction,
        label: formatRouteLabel(group.routeId, group.direction),
        trips: stats.totalTrips,
        totalCash: stats.totalCash,
        staffExpenses: stats.totalStaffExpenses,
        adjustedNet: stats.adjustedNet,
        avgCash: stats.avgCash,
        avgDurationMs: stats.avgDurationMs,
        cashPerHour: stats.cashPerHour,
        tripIds: group.trips.map((t) => t.id)
      };
    })
    .sort((a, b) => b.adjustedNet - a.adjustedNet || b.trips - a.trips);

  // Vehicle performance
  const vehicleMap = new Map<string, TripRecord[]>();
  for (const trip of filtered) {
    const list = vehicleMap.get(trip.vehicleId) ?? [];
    list.push(trip);
    vehicleMap.set(trip.vehicleId, list);
  }

  const vehiclePerformance: VehiclePerformanceRow[] = Array.from(vehicleMap.entries())
    .map(([vehicleId, list]) => {
      const stats = calculateTripSummary(list);
      const sample = list[list.length - 1];
      const capacity = sample.vehicleCapacity || 18;
      const loads = list
        .map((t) => t.passengerLoad)
        .filter((v): v is number => v !== null && v !== undefined);
      const avgLoad =
        loads.length > 0
          ? Math.round((loads.reduce((a, b) => a + b, 0) / loads.length) * 10) / 10
          : null;
      const utilizationPct =
        avgLoad !== null && capacity > 0 ? Math.round((avgLoad / capacity) * 100) : null;
      const sabitTrips = list.filter((t) => t.tripType === "full" && (t.sabitCount ?? 0) > 0).length;

      return {
        vehicleId,
        vehicleName: sample.vehicleName,
        capacity,
        trips: stats.totalTrips,
        totalCash: stats.totalCash,
        adjustedNet: stats.adjustedNet,
        avgCash: stats.avgCash,
        avgDurationMs: stats.avgDurationMs,
        avgLoad,
        utilizationPct,
        sabitTrips,
        tripIds: list.map((t) => t.id)
      };
    })
    .sort((a, b) => b.trips - a.trips || b.adjustedNet - a.adjustedNet);

  // Custom stop activity
  const stopMap = new Map<
    string,
    { name: string; label: string; code: string; count: number; loads: number[]; tripIds: Set<string> }
  >();
  for (const trip of filtered) {
    if (trip.tripType !== "custom") continue;
    for (const stop of trip.stopLogs) {
      const entry = stopMap.get(stop.name) ?? {
        name: stop.name,
        label: stop.label || stop.name,
        code: stop.code || "ST",
        count: 0,
        loads: [],
        tripIds: new Set<string>()
      };
      entry.count += 1;
      if (stop.passengerLoad !== null && stop.passengerLoad !== undefined) {
        entry.loads.push(stop.passengerLoad);
      }
      entry.tripIds.add(trip.id);
      stopMap.set(stop.name, entry);
    }
  }

  const stopActivity: StopActivityRow[] = Array.from(stopMap.values())
    .map((entry) => ({
      name: entry.name,
      label: entry.label,
      code: entry.code,
      count: entry.count,
      avgOnboard:
        entry.loads.length > 0
          ? Math.round((entry.loads.reduce((a, b) => a + b, 0) / entry.loads.length) * 10) / 10
          : null,
      tripIds: Array.from(entry.tripIds)
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  // EXP & Reputation Progression (strictly from real recorded trips & manual snapshots)
  const expPoints: ProgressionPoint[] = [];
  const repPoints: ProgressionPoint[] = [];

  for (const trip of filtered) {
    const ts = trip.endedAt ?? trip.startedAt;
    const label = new Date(ts).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric"
    });
    if (trip.endingExp !== null && trip.endingExp !== undefined) {
      expPoints.push({
        id: `trip-exp-${trip.id}`,
        timestamp: ts,
        label,
        value: trip.endingExp,
        delta: trip.expDelta,
        source: "trip",
        tripId: trip.id
      });
    }
    if (trip.endingReputation !== null && trip.endingReputation !== undefined) {
      repPoints.push({
        id: `trip-rep-${trip.id}`,
        timestamp: ts,
        label,
        value: trip.endingReputation,
        delta: trip.reputationDelta,
        source: "trip",
        tripId: trip.id
      });
    }
  }

  // Merge manual snapshots in range if no route/vehicle/type filter is active
  const noTripSpecificFilter =
    query.routeId === "all" &&
    query.direction === "all" &&
    query.vehicleId === "all" &&
    query.tripType === "all";

  if (noTripSpecificFilter) {
    for (const snap of statSnapshots) {
      if (snap.source !== "manual") continue;
      if (bounds.start !== null && snap.recordedAt < bounds.start) continue;
      if (bounds.end !== null && snap.recordedAt > bounds.end) continue;
      const label = new Date(snap.recordedAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric"
      });
      if (snap.exp !== null) {
        expPoints.push({
          id: `snap-exp-${snap.id}`,
          timestamp: snap.recordedAt,
          label,
          value: snap.exp,
          delta: null,
          source: "manual",
          tripId: null
        });
      }
      if (snap.reputation !== null) {
        repPoints.push({
          id: `snap-rep-${snap.id}`,
          timestamp: snap.recordedAt,
          label,
          value: snap.reputation,
          delta: null,
          source: "manual",
          tripId: null
        });
      }
    }
  }

  expPoints.sort((a, b) => a.timestamp - b.timestamp);
  repPoints.sort((a, b) => a.timestamp - b.timestamp);

  // Touch MIN_RATE_DURATION_MS export consistency
  void MIN_RATE_DURATION_MS;

  return {
    bounds,
    filteredTripIds: filtered.map((t) => t.id),
    summary,
    comparison,
    timeSeries,
    routePerformance,
    vehiclePerformance,
    stopActivity,
    expProgression: expPoints,
    reputationProgression: repPoints
  };
}
