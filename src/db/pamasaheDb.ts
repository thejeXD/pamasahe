import Dexie, { type EntityTable } from "dexie";
import type { FareMatrixConfig } from "@/domain/routes/routeTypes";
import type { PlayerStats, StatSnapshot, TripRecord } from "@/domain/trips/tripTypes";

export interface SingletonActiveTripRow {
  key: "current";
  trip: TripRecord | null;
  updatedAt: number;
}

export interface SingletonPlayerStatsRow {
  key: "current";
  stats: PlayerStats;
}

export interface FareConfigRow {
  key: "active";
  config: FareMatrixConfig;
  updatedAt: number;
}

export interface SafetyBackupRow {
  id: string;
  createdAt: number;
  reason: string;
  tripCount: number;
  payloadJson: string;
}

export class PamasaheDatabase extends Dexie {
  trips!: EntityTable<TripRecord, "id">;
  activeTrip!: EntityTable<SingletonActiveTripRow, "key">;
  playerStats!: EntityTable<SingletonPlayerStatsRow, "key">;
  statSnapshots!: EntityTable<StatSnapshot, "id">;
  fareConfig!: EntityTable<FareConfigRow, "key">;
  safetyBackups!: EntityTable<SafetyBackupRow, "id">;

  constructor(name = "PamasaheV2DB") {
    super(name);
    this.version(1).stores({
      trips: "id, startedAt, endedAt, routeId, vehicleId, tripType, status",
      activeTrip: "key",
      playerStats: "key",
      statSnapshots: "id, recordedAt, source, tripId",
      fareConfig: "key",
      safetyBackups: "id, createdAt"
    });
  }
}

export const db = new PamasaheDatabase();

const MAX_SAFETY_BACKUPS = 6;

export async function isIndexedDbAvailable(): Promise<boolean> {
  if (typeof indexedDB === "undefined") return false;
  try {
    await db.open();
    return true;
  } catch {
    return false;
  }
}

export async function saveSafetySnapshot(
  reason: string,
  payloadJson: string,
  tripCount: number
): Promise<void> {
  const row: SafetyBackupRow = {
    id: `snap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: Date.now(),
    reason,
    tripCount,
    payloadJson
  };
  await db.safetyBackups.put(row);

  // Trim old snapshots beyond rolling window
  const all = await db.safetyBackups.orderBy("createdAt").reverse().toArray();
  if (all.length > MAX_SAFETY_BACKUPS) {
    const staleIds = all.slice(MAX_SAFETY_BACKUPS).map((item) => item.id);
    await db.safetyBackups.bulkDelete(staleIds);
  }
}

export async function estimateStorageUsage(): Promise<{
  usageBytes: number | null;
  quotaBytes: number | null;
}> {
  try {
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      return {
        usageBytes: est.usage ?? null,
        quotaBytes: est.quota ?? null
      };
    }
  } catch {
    // ignore
  }
  return { usageBytes: null, quotaBytes: null };
}
