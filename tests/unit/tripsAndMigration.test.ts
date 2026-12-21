import { beforeEach, describe, expect, it } from "vitest";
import {
  attemptCorruptPayloadSalvage,
  buildV2BackupEnvelope,
  mergeBackupData,
  parseAndPreviewBackup
} from "@/db/backupService";
import { LS_KEYS } from "@/db/localStorageAdapter";
import { migrateLegacyTripsObject, runBootMigration } from "@/db/legacyMigrator";
import { db } from "@/db/pamasaheDb";
import { filterTrips } from "@/domain/trips/tripFilters";
import {
  calculateTripSummary,
  detectImportDuplicates,
  normalizeTripRecord,
  parseOptionalNonNegativeInt,
  parseRequiredNonNegativeInt
} from "@/domain/trips/tripMath";
import { JEEPS } from "@/domain/vehicles/jeeps";

const baseLegacyTrip = {
  id: "legacy-1",
  vehicleId: "sarao-custombuilt-m2",
  vehicleName: "Sarao Custombuilt Model 2",
  vehicleCapacity: 18,
  routeId: "malolos",
  direction: "forward",
  origin: "Bulakan",
  destination: "Malolos",
  startingCash: 130000,
  endingCash: 136000,
  cashDelta: 6000,
  startingCoins: 640,
  endingCoins: 590,
  coinDelta: -50,
  startedAt: 1000,
  endedAt: 61000,
  durationMs: 60000,
  status: "completed"
};

describe("Trips Math, Staff Deductions, v1-v6 Migration & Backups", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await db.trips.clear();
    await db.activeTrip.clear();
    await db.playerStats.clear();
    await db.statSnapshots.clear();
    await db.safetyBackups.clear();
  });

  it("migrates v1 localStorage records into IndexedDB without fabricating historical fields or deleting legacy key", async () => {
    const legacyBlob = JSON.stringify({
      version: 1,
      selectedVehicleId: "df-devera-long",
      currentWallet: { cash: 136000, coins: 590 },
      trips: [baseLegacyTrip]
    });
    window.localStorage.setItem("pamasahe_trips_data_v1", legacyBlob);

    const firstRun = await runBootMigration();
    expect(firstRun.migratedFromLegacy).toBe(true);
    expect(firstRun.migratedTripsCount).toBe(1);

    // Legacy localStorage key MUST NOT be deleted automatically
    expect(window.localStorage.getItem("pamasahe_trips_data_v1")).toBe(legacyBlob);

    const storedTrips = await db.trips.toArray();
    expect(storedTrips).toHaveLength(1);
    expect(storedTrips[0].startingExp).toBeNull();
    expect(storedTrips[0].staff).toEqual([]);
    expect(storedTrips[0].tripType).toBeNull();
    expect(storedTrips[0].passengerLoad).toBeNull();
    expect(storedTrips[0].stopLogs).toEqual([]);

    // Second run must be idempotent with zero duplicates
    const secondRun = await runBootMigration();
    expect(secondRun.migratedFromLegacy).toBe(false);
    expect(await db.trips.count()).toBe(1);
  });

  it("keeps blank values distinct from explicit zero", () => {
    expect(parseRequiredNonNegativeInt("")).toBeNull();
    expect(parseRequiredNonNegativeInt("0")).toBe(0);
    expect(parseOptionalNonNegativeInt("")).toBeNull();
    expect(parseRequiredNonNegativeInt("-5")).toBeNull();
  });

  it("computes Conductor, Barker, already-paid, and unpaid staff deductions accurately", () => {
    const bothUnpaid = normalizeTripRecord({
      ...baseLegacyTrip,
      id: "staff-both-unpaid",
      startingExp: 24200,
      endingExp: 24860,
      startingReputation: 1155,
      endingReputation: 1240,
      staff: [
        { type: "conductor", payment: 1500, basis: "per-term", alreadyDeducted: false },
        { type: "barker", payment: 500, basis: "per-trip", alreadyDeducted: false }
      ]
    })!;
    expect(bothUnpaid.staffExpenses).toBe(2000);
    expect(bothUnpaid.adjustedNet).toBe(4000);
    expect(bothUnpaid.expDelta).toBe(660);
    expect(bothUnpaid.reputationDelta).toBe(85);

    const alreadyPaid = normalizeTripRecord({
      ...baseLegacyTrip,
      id: "staff-paid",
      staff: [{ type: "conductor", payment: 1500, basis: "per-trip", alreadyDeducted: true }]
    })!;
    expect(alreadyPaid.adjustedNet).toBe(6000);
  });

  it("NEVER fabricates Cash/Hr when cumulative driving time is below 3 minutes", () => {
    const shortTrip = normalizeTripRecord({
      ...baseLegacyTrip,
      id: "short-1",
      durationMs: 60_000 // 1 minute (< 3m threshold)
    })!;
    const shortSummary = calculateTripSummary([shortTrip]);
    expect(shortSummary.cashPerHour).toBeNull();
    expect(shortSummary.insufficientDurationForRate).toBe(true);

    const realDurationTrip = normalizeTripRecord({
      ...baseLegacyTrip,
      id: "long-1",
      durationMs: 1_800_000, // 30 minutes
      endedAt: 1_801_000
    })!;
    const realSummary = calculateTripSummary([realDurationTrip]);
    expect(realSummary.cashPerHour).toBe(12000);
    expect(realSummary.insufficientDurationForRate).toBe(false);
  });

  it("clamps full-route sabit (0..3) across all 7 preset Jeeps and deduplicates custom stop logs", () => {
    for (const jeep of JEEPS) {
      const full = normalizeTripRecord({
        ...baseLegacyTrip,
        id: `jeep-${jeep.id}`,
        vehicleId: jeep.id,
        vehicleCapacity: jeep.capacity,
        tripType: "full",
        basePassengerLoad: jeep.capacity,
        sabitCount: 99
      })!;
      expect(full.sabitCount).toBe(3);
      expect(full.passengerLoad).toBe(jeep.capacity + 3);
    }

    const custom = normalizeTripRecord({
      ...baseLegacyTrip,
      id: "custom-dedupe",
      tripType: "custom",
      passengerLoad: 18,
      currentPassengerLoad: 12,
      stopLogs: [
        { name: "Pitpitan", label: "Pitpitan", code: "PP", reachedAt: 20000, passengerLoad: 14 },
        { name: "Pitpitan", label: "Pitpitan", code: "PP", reachedAt: 30000, passengerLoad: 10 }
      ]
    })!;
    expect(custom.stopLogs).toHaveLength(1);
    expect(custom.stopLogs[0].passengerLoad).toBe(14);
    expect(custom.endingPassengerLoad).toBe(12);
  });

  it("detects both exact ID duplicates and semantic duplicates during backup merge", () => {
    const tripA = normalizeTripRecord({ ...baseLegacyTrip, id: "trip-a" })!;
    const semanticCloneOfA = normalizeTripRecord({
      ...baseLegacyTrip,
      id: "trip-a-reimported",
      startedAt: baseLegacyTrip.startedAt + 1000
    })!;
    const tripB = normalizeTripRecord({
      ...baseLegacyTrip,
      id: "trip-b",
      startedAt: 500_000,
      endedAt: 800_000
    })!;

    const analysis = detectImportDuplicates([tripA], [tripA, semanticCloneOfA, tripB]);
    expect(analysis.exactIdDuplicates).toHaveLength(1);
    expect(analysis.semanticDuplicates).toHaveLength(1);
    expect(analysis.uniqueIncoming.map((t) => t.id)).toEqual(["trip-b"]);

    const envelope = buildV2BackupEnvelope({
      selectedVehicleId: "sarao-custombuilt-m2",
      playerStats: { cash: 136000, coins: 590, exp: null, reputation: null, updatedAt: 800_000, source: "trip" },
      statSnapshots: [],
      activeTrip: null,
      trips: [tripA, semanticCloneOfA, tripB],
      fareMatrix: null
    });

    const parsed = parseAndPreviewBackup(JSON.stringify(envelope), "v2.json", [tripA]);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      const merged = mergeBackupData({
        existingTrips: [tripA],
        existingPlayerStats: { cash: 136000, coins: 590, exp: null, reputation: null, updatedAt: 61000, source: "trip" },
        existingSnapshots: [],
        existingActiveTrip: null,
        existingVehicleId: "sarao-custombuilt-m2",
        incoming: parsed
      });
      expect(merged.addedCount).toBe(1);
      expect(merged.skippedDuplicates).toBe(2);
      expect(merged.trips).toHaveLength(2);
    }
  });

  it("rejects corrupted, foreign, and unsupported future backups cleanly", () => {
    expect(parseAndPreviewBackup("{bad json", "bad.json", []).ok).toBe(false);
    expect(parseAndPreviewBackup(JSON.stringify({ app: "other", trips: [] }), "other.json", []).ok).toBe(false);
    expect(
      parseAndPreviewBackup(JSON.stringify({ app: "pamasahe", schemaVersion: 99, trips: [] }), "future.json", []).ok
    ).toBe(false);
  });

  it("salvages intact trip records from a truncated/corrupted JSON string", () => {
    const truncated = `{"version":5,"trips":[${JSON.stringify(baseLegacyTrip)},{"id":"broken-tail","startingCash":100`;
    const salvaged = attemptCorruptPayloadSalvage(truncated);
    expect(salvaged.ok).toBe(true);
    expect(salvaged.method).toBe("partial-scan");
    expect(salvaged.trips).toHaveLength(1);
    expect(salvaged.trips[0].id).toBe("legacy-1");
  });

  it("filters trips cleanly by time preset, corridor, vehicle, and non-stale session", () => {
    const now = Date.now();
    const recentMalolos = normalizeTripRecord({
      ...baseLegacyTrip,
      id: "r1",
      routeId: "malolos",
      vehicleId: "sarao-custombuilt-m2",
      startedAt: now - 25 * 60_000,
      endedAt: now - 10 * 60_000
    })!;
    const twoHourBalagtas = normalizeTripRecord({
      ...baseLegacyTrip,
      id: "r2",
      routeId: "balagtas",
      vehicleId: "df-devera-long",
      startedAt: now - 2 * 3_600_000,
      endedAt: now - 2 * 3_600_000 + 600_000
    })!;
    const oldTrip = normalizeTripRecord({
      ...baseLegacyTrip,
      id: "r3",
      startedAt: now - 10 * 86_400_000,
      endedAt: now - 10 * 86_400_000 + 600_000
    })!;

    const all = [recentMalolos, twoHourBalagtas, oldTrip];
    expect(
      filterTrips(all, { timePreset: "1h", routeId: "all", vehicleId: "all" }, now)
    ).toHaveLength(1);
    expect(
      filterTrips(all, { timePreset: "3h", routeId: "all", vehicleId: "all" }, now)
    ).toHaveLength(2);
    expect(
      filterTrips(all, { timePreset: "all", routeId: "balagtas", vehicleId: "all" }, now)
    ).toHaveLength(1);
    expect(
      filterTrips(all, { timePreset: "all", routeId: "all", vehicleId: "df-devera-long" }, now)
    ).toHaveLength(1);

    // Stale trips (> 6h ago) must NOT appear as an active session
    expect(
      filterTrips([oldTrip], { timePreset: "session", routeId: "all", vehicleId: "all" }, now)
    ).toHaveLength(0);

    // Ensure migrateLegacyTripsObject throws on future version
    expect(() => migrateLegacyTripsObject({ version: 99, trips: [] })).toThrow();
    void LS_KEYS;
  });
});
