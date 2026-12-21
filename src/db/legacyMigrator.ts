import { normalizeTripRecord, parseOptionalNonNegativeInt } from "@/domain/trips/tripMath";
import type { PlayerStats, StatSnapshot, TripRecord } from "@/domain/trips/tripTypes";
import { DEFAULT_VEHICLE_ID, JEEPS } from "@/domain/vehicles/jeeps";
import {
  FareGuidePrefsSchema,
  GeneralSettingsSchema,
  LegalAckSchema,
  MigrationMarkerSchema
} from "@/schemas/settings.schema";
import {
  LS_KEYS,
  readValidatedStorage,
  safeGetRaw,
  writeJsonStorage
} from "./localStorageAdapter";
import { db, isIndexedDbAvailable, saveSafetySnapshot } from "./pamasaheDb";

export const CURRENT_MIGRATION_VERSION = 6;

export interface LegacyTripsNormalized {
  selectedVehicleId: string;
  playerStats: PlayerStats;
  activeTrip: TripRecord | null;
  trips: TripRecord[];
  invalidRecords: number[];
  sourceVersion: number;
}

export function createEmptyPlayerStats(): PlayerStats {
  return {
    cash: null,
    coins: null,
    exp: null,
    reputation: null,
    updatedAt: null,
    source: null
  };
}

/**
 * Pure, framework-agnostic v1..v5 -> v6 state migrator & normalizer.
 * Never fabricates EXP, Reputation, tripType, passengerLoad, or stopLogs for historical records.
 */
export function migrateLegacyTripsObject(
  input: Record<string, unknown>,
  explicitVersion?: number
): LegacyTripsNormalized {
  const sourceVersion = Number(explicitVersion ?? input.schemaVersion ?? input.version ?? 1);
  if (sourceVersion > CURRENT_MIGRATION_VERSION) {
    throw new Error(`Backup version v${sourceVersion} is newer than this app supports.`);
  }

  let data = structuredClone(input) as Record<string, unknown>;

  // v1 -> v2
  if (sourceVersion < 2) {
    const wallet = (data.currentWallet as Record<string, unknown> | undefined) ?? {};
    const rawTrips = Array.isArray(data.trips) ? (data.trips as Record<string, unknown>[]) : [];
    const latestTrip = [...rawTrips].sort(
      (a, b) => Number(b.endedAt || b.startedAt || 0) - Number(a.endedAt || a.startedAt || 0)
    )[0];

    data = {
      ...data,
      version: 2,
      playerStats: data.playerStats ?? {
        cash: parseOptionalNonNegativeInt(wallet.cash),
        coins: parseOptionalNonNegativeInt(wallet.coins),
        exp: null,
        reputation: null,
        updatedAt: latestTrip ? Number(latestTrip.endedAt || latestTrip.startedAt) : null,
        source: rawTrips.length > 0 ? "trip" : null
      },
      trips: rawTrips.map((trip) => ({
        ...trip,
        startingExp: null,
        endingExp: null,
        expDelta: null,
        startingReputation: null,
        endingReputation: null,
        reputationDelta: null
      }))
    };
  }

  // v2 -> v3
  if (sourceVersion < 3) {
    const rawTrips = Array.isArray(data.trips) ? (data.trips as Record<string, unknown>[]) : [];
    data = {
      ...data,
      version: 3,
      trips: rawTrips.map((trip) => ({
        ...trip,
        staff: Array.isArray(trip.staff) ? trip.staff : []
      }))
    };
  }

  // v3 -> v4
  if (sourceVersion < 4) {
    const addTripOps = (trip: Record<string, unknown>) => ({
      ...trip,
      tripType: trip.tripType === "full" || trip.tripType === "custom" ? trip.tripType : null,
      basePassengerLoad: trip.basePassengerLoad ?? null,
      sabitCount: trip.sabitCount ?? 0,
      passengerLoad: trip.passengerLoad ?? null,
      stopLogs: Array.isArray(trip.stopLogs) ? trip.stopLogs : []
    });
    const rawTrips = Array.isArray(data.trips) ? (data.trips as Record<string, unknown>[]) : [];
    data = {
      ...data,
      version: 4,
      activeTrip: data.activeTrip ? addTripOps(data.activeTrip as Record<string, unknown>) : null,
      trips: rawTrips.map(addTripOps)
    };
  }

  // v4 -> v5
  if (sourceVersion < 5) {
    const addPassengerFields = (trip: Record<string, unknown>) => ({
      ...trip,
      currentPassengerLoad:
        trip.tripType === "full"
          ? (trip.passengerLoad ?? null)
          : (trip.currentPassengerLoad ?? null),
      endingPassengerLoad:
        trip.status === "active"
          ? null
          : trip.tripType === "full"
            ? (trip.passengerLoad ?? null)
            : (trip.endingPassengerLoad ?? null),
      stopLogs: Array.isArray(trip.stopLogs)
        ? (trip.stopLogs as Record<string, unknown>[]).map((stop) => ({
            ...stop,
            passengerLoad: stop?.passengerLoad ?? null
          }))
        : []
    });
    const rawTrips = Array.isArray(data.trips) ? (data.trips as Record<string, unknown>[]) : [];
    data = {
      ...data,
      version: 5,
      activeTrip: data.activeTrip
        ? addPassengerFields(data.activeTrip as Record<string, unknown>)
        : null,
      trips: rawTrips.map(addPassengerFields)
    };
  }

  // Validate and normalize trips (v5 -> v6)
  const invalidRecords: number[] = [];
  const trips: TripRecord[] = [];
  const seenIds = new Set<string>();
  const rawTrips = Array.isArray(data.trips) ? (data.trips as Record<string, unknown>[]) : [];

  rawTrips.forEach((raw, idx) => {
    const normalized = normalizeTripRecord(raw, idx);
    if (normalized && normalized.status === "completed" && !seenIds.has(normalized.id)) {
      seenIds.add(normalized.id);
      trips.push(normalized);
    } else {
      invalidRecords.push(idx);
    }
  });

  trips.sort((a, b) => b.startedAt - a.startedAt);

  const activeTrip = data.activeTrip
    ? normalizeTripRecord({ ...(data.activeTrip as Record<string, unknown>), status: "active" }, -1)
    : null;

  const rawStats = (data.playerStats as Record<string, unknown> | undefined) ?? {};
  const rawWallet = (data.currentWallet as Record<string, unknown> | undefined) ?? {};
  const updatedAtNum = Number(rawStats.updatedAt);

  const playerStats: PlayerStats = {
    cash: parseOptionalNonNegativeInt(rawStats.cash ?? rawWallet.cash),
    coins: parseOptionalNonNegativeInt(rawStats.coins ?? rawWallet.coins),
    exp: parseOptionalNonNegativeInt(rawStats.exp),
    reputation: parseOptionalNonNegativeInt(rawStats.reputation),
    updatedAt: Number.isFinite(updatedAtNum) && updatedAtNum > 0 ? updatedAtNum : null,
    source:
      rawStats.source === "trip" || rawStats.source === "manual" || rawStats.source === "restore"
        ? rawStats.source
        : null
  };

  const rawVehicleId =
    typeof data.selectedVehicleId === "string"
      ? data.selectedVehicleId
      : typeof (data.selectedVehicle as Record<string, unknown> | undefined)?.id === "string"
        ? ((data.selectedVehicle as Record<string, unknown>).id as string)
        : DEFAULT_VEHICLE_ID;

  const selectedVehicleId = JEEPS.some((j) => j.id === rawVehicleId)
    ? rawVehicleId
    : DEFAULT_VEHICLE_ID;

  return {
    selectedVehicleId,
    playerStats,
    activeTrip,
    trips,
    invalidRecords,
    sourceVersion
  };
}

export interface BootMigrationResult {
  idbAvailable: boolean;
  migratedFromLegacy: boolean;
  sourceKey: string | null;
  migratedTripsCount: number;
  invalidRecordsCount: number;
  corruptRawPayload: string | null;
  corruptSourceKey: string | null;
  errorMessage: string | null;
}

/**
 * Idempotent one-time localStorage -> IndexedDB migration executed on V2 boot.
 * Legacy localStorage keys are NEVER deleted automatically.
 */
export async function runBootMigration(): Promise<BootMigrationResult> {
  const idbAvailable = await isIndexedDbAvailable();

  // 1. Migrate lightweight preferences (Fare Guide & Legal acknowledgements) if V2 keys don't exist yet
  if (!safeGetRaw(LS_KEYS.FARE_PREFS)) {
    const legacyBoardRaw =
      safeGetRaw(LS_KEYS.LEGACY_BOARD_V3) ?? safeGetRaw(LS_KEYS.LEGACY_BOARD_V2);
    if (legacyBoardRaw) {
      try {
        const parsed = JSON.parse(legacyBoardRaw);
        const validated = FareGuidePrefsSchema.safeParse({
          lineKey: parsed.lineKey,
          isReverse: parsed.isReverse,
          boardingStop: parsed.boardingStop ?? null,
          fareMode: parsed.fareMode,
          passengerCount: parsed.passengerCount
        });
        if (validated.success) {
          writeJsonStorage(LS_KEYS.FARE_PREFS, validated.data);
        }
      } catch {
        // leave defaults
      }
    }
  }

  if (!safeGetRaw(LS_KEYS.LEGAL)) {
    const noticeAck = safeGetRaw(LS_KEYS.LEGACY_NOTICE_ACK) === "true";
    const noticeVer = safeGetRaw(LS_KEYS.LEGACY_NOTICE_VERSION) ?? "1.0";
    const tripsPrivacyAck = safeGetRaw(LS_KEYS.LEGACY_TRIPS_PRIVACY_ACK) === "true";
    if (noticeAck || tripsPrivacyAck) {
      const legal = LegalAckSchema.parse({
        firstVisitAcknowledged: noticeAck,
        noticeVersion: noticeVer,
        tripsPrivacyAcknowledged: tripsPrivacyAck
      });
      writeJsonStorage(LS_KEYS.LEGAL, legal);
    }
  }

  // 2. Check if trips migration already completed
  const existingMarker = readValidatedStorage(LS_KEYS.MIGRATION, MigrationMarkerSchema.nullable(), null);
  if (existingMarker && existingMarker.version >= CURRENT_MIGRATION_VERSION) {
    return {
      idbAvailable,
      migratedFromLegacy: false,
      sourceKey: existingMarker.sourceKey,
      migratedTripsCount: 0,
      invalidRecordsCount: 0,
      corruptRawPayload: null,
      corruptSourceKey: null,
      errorMessage: null
    };
  }

  // 3. Locate highest-version legacy localStorage trips blob (v5 -> v4 -> v3 -> v2 -> v1)
  const candidateKeys = [LS_KEYS.LEGACY_TRIPS_V5, ...LS_KEYS.LEGACY_TRIPS_FALLBACKS];
  let raw: string | null = null;
  let sourceKey: string | null = null;
  for (const key of candidateKeys) {
    const val = safeGetRaw(key);
    if (val) {
      raw = val;
      sourceKey = key;
      break;
    }
  }

  if (!raw || !sourceKey) {
    writeJsonStorage(LS_KEYS.MIGRATION, {
      version: CURRENT_MIGRATION_VERSION,
      migratedAt: Date.now(),
      sourceKey: null,
      migratedTripCount: 0
    });
    return {
      idbAvailable,
      migratedFromLegacy: false,
      sourceKey: null,
      migratedTripsCount: 0,
      invalidRecordsCount: 0,
      corruptRawPayload: null,
      corruptSourceKey: null,
      errorMessage: null
    };
  }

  // 4. Parse & migrate legacy payload into Dexie transactionally
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const migrated = migrateLegacyTripsObject(parsed);

    // Sync selectedVehicleId into V2 settings and mark vehicle setup done for returning users
    const currentSettings = readValidatedStorage(
      LS_KEYS.SETTINGS,
      GeneralSettingsSchema,
      GeneralSettingsSchema.parse({})
    );
    writeJsonStorage(LS_KEYS.SETTINGS, {
      ...currentSettings,
      selectedVehicleId: migrated.selectedVehicleId,
      hasCompletedVehicleSetup: true
    });

    if (idbAvailable) {
      await db.transaction(
        "rw",
        [db.trips, db.activeTrip, db.playerStats, db.statSnapshots, db.safetyBackups],
        async () => {
          if (migrated.trips.length > 0) {
            await db.trips.bulkPut(migrated.trips);
          }
          await db.activeTrip.put({
            key: "current",
            trip: migrated.activeTrip,
            updatedAt: Date.now()
          });
          await db.playerStats.put({
            key: "current",
            stats: migrated.playerStats
          });

          if (migrated.playerStats.updatedAt) {
            const snap: StatSnapshot = {
              id: `migrated_stats_${migrated.playerStats.updatedAt}`,
              recordedAt: migrated.playerStats.updatedAt,
              source: migrated.playerStats.source ?? "restore",
              tripId: null,
              cash: migrated.playerStats.cash,
              coins: migrated.playerStats.coins,
              exp: migrated.playerStats.exp,
              reputation: migrated.playerStats.reputation
            };
            await db.statSnapshots.put(snap);
          }
        }
      );

      await saveSafetySnapshot(`Auto-migration from ${sourceKey}`, raw, migrated.trips.length);
    }

    writeJsonStorage(LS_KEYS.MIGRATION, {
      version: CURRENT_MIGRATION_VERSION,
      migratedAt: Date.now(),
      sourceKey,
      migratedTripCount: migrated.trips.length
    });

    return {
      idbAvailable,
      migratedFromLegacy: true,
      sourceKey,
      migratedTripsCount: migrated.trips.length,
      invalidRecordsCount: migrated.invalidRecords.length,
      corruptRawPayload: null,
      corruptSourceKey: null,
      errorMessage:
        migrated.invalidRecords.length > 0
          ? `${migrated.invalidRecords.length} invalid historical record(s) were skipped during migration.`
          : null
    };
  } catch (error) {
    // Preserve corrupt raw string in-memory & localStorage untouched for user recovery!
    return {
      idbAvailable,
      migratedFromLegacy: false,
      sourceKey,
      migratedTripsCount: 0,
      invalidRecordsCount: 0,
      corruptRawPayload: raw,
      corruptSourceKey: sourceKey,
      errorMessage:
        error instanceof Error ? error.message : "Saved trip data could not be parsed."
    };
  }
}
