import { z } from "zod";

export const StaffEntrySchema = z.object({
  type: z.enum(["conductor", "barker"]),
  payment: z.number().finite().min(0),
  basis: z.enum(["per-trip", "per-term", "custom"]),
  note: z.string().max(240),
  alreadyDeducted: z.boolean()
});

export const StopLogSchema = z.object({
  name: z.string().min(1).max(100),
  label: z.string().min(1).max(100),
  code: z.string().max(8),
  reachedAt: z.number().finite(),
  passengerLoad: z.number().finite().min(0).nullable()
});

export const TripRecordSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["active", "completed"]),
  vehicleId: z.string().min(1),
  vehicleName: z.string().min(1),
  vehicleCapacity: z.number().finite().positive(),
  routeId: z.string().min(1),
  direction: z.enum(["forward", "reverse"]),
  origin: z.string().min(1),
  destination: z.string().min(1),
  originStop: z.string().min(1),
  destinationStop: z.string().min(1),
  tripType: z.enum(["full", "custom"]).nullable(),
  basePassengerLoad: z.number().finite().min(0).nullable(),
  sabitCount: z.number().int().min(0).max(3),
  passengerLoad: z.number().finite().min(0).nullable(),
  currentPassengerLoad: z.number().finite().min(0).nullable(),
  endingPassengerLoad: z.number().finite().min(0).nullable(),
  stopLogs: z.array(StopLogSchema),
  startingCash: z.number().finite().min(0),
  endingCash: z.number().finite().min(0).nullable(),
  walletChange: z.number().finite().nullable(),
  cashDelta: z.number().finite().nullable(),
  startingCoins: z.number().finite().min(0),
  endingCoins: z.number().finite().min(0).nullable(),
  coinDelta: z.number().finite().nullable(),
  startingExp: z.number().finite().min(0).nullable(),
  endingExp: z.number().finite().min(0).nullable(),
  expDelta: z.number().finite().nullable(),
  startingReputation: z.number().finite().min(0).nullable(),
  endingReputation: z.number().finite().min(0).nullable(),
  reputationDelta: z.number().finite().nullable(),
  staff: z.array(StaffEntrySchema),
  staffExpenses: z.number().finite().min(0),
  unreflectedExpenses: z.number().finite().min(0),
  adjustedNet: z.number().finite().nullable(),
  startedAt: z.number().finite(),
  endedAt: z.number().finite().nullable(),
  durationMs: z.number().finite().min(1000).nullable()
});

export const PlayerStatsSchema = z.object({
  cash: z.number().finite().min(0).nullable(),
  coins: z.number().finite().min(0).nullable(),
  exp: z.number().finite().min(0).nullable(),
  reputation: z.number().finite().min(0).nullable(),
  updatedAt: z.number().finite().nullable(),
  source: z.enum(["trip", "manual", "restore"]).nullable()
});

export const StatSnapshotSchema = z.object({
  id: z.string().min(1),
  recordedAt: z.number().finite(),
  source: z.enum(["trip", "manual", "restore"]),
  tripId: z.string().nullable(),
  cash: z.number().finite().min(0).nullable(),
  coins: z.number().finite().min(0).nullable(),
  exp: z.number().finite().min(0).nullable(),
  reputation: z.number().finite().min(0).nullable()
});
