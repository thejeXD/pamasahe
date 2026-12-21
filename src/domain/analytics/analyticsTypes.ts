import type { DirectionKey } from "../routes/routeTypes";
import type { TripSummaryStats } from "../trips/tripTypes";

export type AnalyticsRangePreset = "today" | "24h" | "7d" | "30d" | "all" | "custom";

export interface AnalyticsQuery {
  rangePreset: AnalyticsRangePreset;
  customStart?: number | null; // epoch ms
  customEnd?: number | null; // epoch ms
  routeId: string; // "all" or corridor id
  direction: "all" | DirectionKey;
  vehicleId: string; // "all" or vehicle id
  tripType: "all" | "full" | "custom";
  comparePrevious: boolean;
}

export interface PeriodDelta {
  current: number;
  previous: number;
  delta: number;
  percentChange: number | null; // null if previous === 0
}

export interface PeriodComparison {
  rangeLabel: string;
  previousRangeLabel: string;
  totalTrips: PeriodDelta;
  totalCash: PeriodDelta;
  adjustedNet: PeriodDelta;
  totalStaffExpenses: PeriodDelta;
  totalDurationMs: PeriodDelta;
}

export interface TimeSeriesPoint {
  bucketKey: string;
  label: string;
  trips: number;
  walletChange: number;
  adjustedNet: number;
  staffExpenses: number;
  conductorExpenses: number;
  barkerExpenses: number;
  durationMinutes: number;
  passengers: number;
  tripIds: string[];
}

export interface RoutePerformanceRow {
  key: string;
  routeId: string;
  direction: DirectionKey;
  label: string;
  trips: number;
  totalCash: number;
  staffExpenses: number;
  adjustedNet: number;
  avgCash: number;
  avgDurationMs: number;
  cashPerHour: number | null;
  tripIds: string[];
}

export interface VehiclePerformanceRow {
  vehicleId: string;
  vehicleName: string;
  capacity: number;
  trips: number;
  totalCash: number;
  adjustedNet: number;
  avgCash: number;
  avgDurationMs: number;
  avgLoad: number | null;
  utilizationPct: number | null;
  sabitTrips: number;
  tripIds: string[];
}

export interface StopActivityRow {
  name: string;
  label: string;
  code: string;
  count: number;
  avgOnboard: number | null;
  tripIds: string[];
}

export interface ProgressionPoint {
  id: string;
  timestamp: number;
  label: string;
  value: number;
  delta: number | null;
  source: "trip" | "manual" | "restore";
  tripId: string | null;
}

export interface AnalyticsReport {
  bounds: { start: number | null; end: number | null };
  filteredTripIds: string[];
  summary: TripSummaryStats;
  comparison: PeriodComparison | null;
  timeSeries: TimeSeriesPoint[];
  routePerformance: RoutePerformanceRow[];
  vehiclePerformance: VehiclePerformanceRow[];
  stopActivity: StopActivityRow[];
  expProgression: ProgressionPoint[];
  reputationProgression: ProgressionPoint[];
}
