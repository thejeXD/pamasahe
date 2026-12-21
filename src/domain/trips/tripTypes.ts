import type { DirectionKey } from "../routes/routeTypes";

export type StaffType = "conductor" | "barker";
export type StaffBasis = "per-trip" | "per-term" | "custom";
export type TripType = "full" | "custom" | null;
export type TripStatus = "active" | "completed";
export type StatsSource = "trip" | "manual" | "restore" | null;

export interface StaffEntry {
  type: StaffType;
  payment: number;
  basis: StaffBasis;
  note: string;
  alreadyDeducted: boolean;
}

export interface StopLog {
  name: string;
  label: string;
  code: string;
  reachedAt: number;
  passengerLoad: number | null;
}

export interface TripRecord {
  id: string;
  status: TripStatus;
  vehicleId: string;
  vehicleName: string;
  vehicleCapacity: number;
  routeId: string; // corridor lineKey e.g. "malolos" | "balagtas" | "guiguinto"
  direction: DirectionKey;
  origin: string;
  destination: string;
  originStop: string;
  destinationStop: string;
  tripType: TripType;
  basePassengerLoad: number | null;
  sabitCount: number;
  passengerLoad: number | null;
  currentPassengerLoad: number | null;
  endingPassengerLoad: number | null;
  stopLogs: StopLog[];
  startingCash: number;
  endingCash: number | null;
  walletChange: number | null;
  cashDelta: number | null;
  startingCoins: number;
  endingCoins: number | null;
  coinDelta: number | null;
  startingExp: number | null;
  endingExp: number | null;
  expDelta: number | null;
  startingReputation: number | null;
  endingReputation: number | null;
  reputationDelta: number | null;
  staff: StaffEntry[];
  staffExpenses: number;
  unreflectedExpenses: number;
  adjustedNet: number | null;
  startedAt: number;
  endedAt: number | null;
  durationMs: number | null;
}

export interface PlayerStats {
  cash: number | null;
  coins: number | null;
  exp: number | null;
  reputation: number | null;
  updatedAt: number | null;
  source: StatsSource;
}

export interface StatSnapshot {
  id: string;
  recordedAt: number;
  source: Exclude<StatsSource, null>;
  tripId: string | null;
  cash: number | null;
  coins: number | null;
  exp: number | null;
  reputation: number | null;
}

export type TimeFilterPreset =
  | "today"
  | "session"
  | "1h"
  | "3h"
  | "24h"
  | "7d"
  | "30d"
  | "all"
  | "custom";

export interface TripFilterCriteria {
  timePreset: TimeFilterPreset;
  customRange?: { from: number; to: number } | null;
  routeId: string; // "all" or lineKey
  direction?: "all" | DirectionKey;
  vehicleId: string; // "all" or vehicleId
  tripType?: "all" | "full" | "custom";
}

export interface TripSummaryStats {
  totalTrips: number;
  totalCash: number;
  netCoins: number;
  totalStaffExpenses: number;
  conductorExpenses: number;
  barkerExpenses: number;
  unreflectedExpenses: number;
  adjustedNet: number;
  expChange: number | null;
  expTrackedCount: number;
  reputationChange: number | null;
  reputationTrackedCount: number;
  totalDurationMs: number;
  avgDurationMs: number;
  avgCash: number;
  avgAdjustedNet: number;
  /** Null when totalDurationMs < 3 minutes (never fabricated). */
  cashPerHour: number | null;
  /** Null when totalDurationMs < 3 minutes (never fabricated). */
  adjustedNetPerHour: number | null;
  insufficientDurationForRate: boolean;
  topCustomStop: { name: string; label: string; count: number } | null;
  totalPassengers: number | null;
  passengerTrackedTrips: number;
  totalSabit: number;
  fullRouteTrips: number;
  customTrips: number;
}
