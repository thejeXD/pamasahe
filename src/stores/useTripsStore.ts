import { create } from "zustand";
import {
  attemptCorruptPayloadSalvage,
  buildV2BackupEnvelope,
  mergeBackupData,
  parseAndPreviewBackup,
  type ParsedBackupPreview
} from "@/db/backupService";
import {
  createEmptyPlayerStats,
  runBootMigration,
  type BootMigrationResult
} from "@/db/legacyMigrator";
import { db, saveSafetySnapshot, type SafetyBackupRow } from "@/db/pamasaheDb";
import type { DirectionKey, StationMeta } from "@/domain/routes/routeTypes";
import {
  normalizeTripRecord,
  reconcilePlayerStatsFromTrips
} from "@/domain/trips/tripMath";
import type {
  PlayerStats,
  StaffEntry,
  StatSnapshot,
  TripFilterCriteria,
  TripRecord
} from "@/domain/trips/tripTypes";
import { getJeepById } from "@/domain/vehicles/jeeps";
import { useFareStore } from "./useFareStore";
import { useSettingsStore } from "./useSettingsStore";
import { useShortcutsStore } from "./useShortcutsStore";

interface CorruptRecoveryState {
  raw: string;
  sourceKey: string;
  message: string;
}

interface StartTripInput {
  routeId: string;
  direction: DirectionKey;
  origin: string;
  destination: string;
  originStop: string;
  destinationStop: string;
  tripType: "full" | "custom";
  sabitCount: number;
  customPassengerCount: number;
  startingCash: number;
  startingCoins: number;
  startingExp: number | null;
  startingReputation: number | null;
  staff: StaffEntry[];
}

interface CompleteTripInput {
  endingCash: number;
  endingCoins: number;
  endingExp: number | null;
  endingReputation: number | null;
  staff: StaffEntry[];
  finalDestinationMeta?: StationMeta;
}

interface EditTripInput {
  origin: string;
  destination: string;
  originStop: string;
  destinationStop: string;
  vehicleId: string;
  startingCash: number;
  endingCash: number;
  startingCoins: number;
  endingCoins: number;
  startingExp: number | null;
  endingExp: number | null;
  startingReputation: number | null;
  endingReputation: number | null;
  staff: StaffEntry[];
}

interface TripsStoreState {
  hydrated: boolean;
  idbAvailable: boolean;
  trips: TripRecord[];
  activeTrip: TripRecord | null;
  playerStats: PlayerStats;
  statSnapshots: StatSnapshot[];
  safetyBackups: SafetyBackupRow[];
  filters: TripFilterCriteria;
  migrationResult: BootMigrationResult | null;
  corruptRecovery: CorruptRecoveryState | null;

  bootstrap: () => Promise<BootMigrationResult>;
  refreshSafetyBackups: () => Promise<void>;
  setFilters: (patch: Partial<TripFilterCriteria>) => void;
  resetFilters: () => void;

  startTrip: (input: StartTripInput) => Promise<TripRecord | null>;
  logCustomStop: (stop: StationMeta, routeStations: StationMeta[]) => Promise<boolean>;
  undoLastCustomStop: () => Promise<string | null>;
  adjustActiveCustomPassengers: (delta: number) => Promise<void>;
  completeActiveTrip: (input: CompleteTripInput) => Promise<TripRecord | null>;
  cancelActiveTrip: () => Promise<void>;

  editTrip: (tripId: string, patch: EditTripInput) => Promise<TripRecord | null>;
  deleteTrip: (tripId: string) => Promise<void>;
  updateManualPlayerStats: (next: {
    cash: number | null;
    coins: number | null;
    exp: number | null;
    reputation: number | null;
  }) => Promise<void>;

  createCurrentBackupEnvelope: () => ReturnType<typeof buildV2BackupEnvelope>;
  applyBackupMerge: (
    preview: ParsedBackupPreview,
    options?: { keepExistingVehicle?: boolean; applyFareMatrix?: boolean }
  ) => Promise<{ addedCount: number; skippedDuplicates: number }>;
  applyBackupReplace: (
    preview: ParsedBackupPreview,
    options?: { applyFareMatrix?: boolean }
  ) => Promise<void>;
  restoreSafetySnapshotById: (snapshotId: string) => Promise<boolean>;
  clearAllTripHistory: () => Promise<void>;
  salvageCorruptLegacyData: () => Promise<{ ok: boolean; salvagedCount: number; message: string }>;
  dismissCorruptRecovery: () => void;
}

const DEFAULT_FILTERS: TripFilterCriteria = {
  timePreset: "today",
  customRange: null,
  routeId: "all",
  direction: "all",
  vehicleId: "all",
  tripType: "all"
};

export const useTripsStore = create<TripsStoreState>((set, get) => ({
  hydrated: false,
  idbAvailable: true,
  trips: [],
  activeTrip: null,
  playerStats: createEmptyPlayerStats(),
  statSnapshots: [],
  safetyBackups: [],
  filters: DEFAULT_FILTERS,
  migrationResult: null,
  corruptRecovery: null,

  bootstrap: async () => {
    const migration = await runBootMigration();

    let trips: TripRecord[] = [];
    let activeTrip: TripRecord | null = null;
    let playerStats: PlayerStats = createEmptyPlayerStats();
    let statSnapshots: StatSnapshot[] = [];
    let safetyBackups: SafetyBackupRow[] = [];

    if (migration.idbAvailable) {
      try {
        const [dbTrips, dbActive, dbStats, dbSnaps, dbBackups] = await Promise.all([
          db.trips.orderBy("startedAt").reverse().toArray(),
          db.activeTrip.get("current"),
          db.playerStats.get("current"),
          db.statSnapshots.orderBy("recordedAt").toArray(),
          db.safetyBackups.orderBy("createdAt").reverse().toArray()
        ]);
        trips = dbTrips;
        activeTrip = dbActive?.trip ?? null;
        playerStats = dbStats?.stats ?? createEmptyPlayerStats();
        statSnapshots = dbSnaps;
        safetyBackups = dbBackups;
      } catch {
        // keep defaults
      }
    }

    set({
      hydrated: true,
      idbAvailable: migration.idbAvailable,
      trips,
      activeTrip,
      playerStats,
      statSnapshots,
      safetyBackups,
      migrationResult: migration,
      corruptRecovery:
        migration.corruptRawPayload && migration.corruptSourceKey
          ? {
              raw: migration.corruptRawPayload,
              sourceKey: migration.corruptSourceKey,
              message: migration.errorMessage ?? "Saved trip data could not be read."
            }
          : null
    });

    return migration;
  },

  refreshSafetyBackups: async () => {
    if (!get().idbAvailable) return;
    const safetyBackups = await db.safetyBackups.orderBy("createdAt").reverse().toArray();
    set({ safetyBackups });
  },

  setFilters: (patch) => set((s) => ({ filters: { ...s.filters, ...patch } })),
  resetFilters: () => set({ filters: { ...DEFAULT_FILTERS, timePreset: "all" } }),

  startTrip: async (input) => {
    if (get().activeTrip) return null;
    const vehicleId = useSettingsStore.getState().settings.selectedVehicleId;
    const jeep = getJeepById(vehicleId);
    const isFull = input.tripType === "full";
    const clampedSabit = isFull ? Math.min(3, Math.max(0, Math.round(input.sabitCount))) : 0;
    const startLoad = isFull
      ? jeep.capacity + clampedSabit
      : Math.min(jeep.capacity, Math.max(0, Math.round(input.customPassengerCount)));

    const rawTrip: Record<string, unknown> = {
      id: `trip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      status: "active",
      vehicleId: jeep.id,
      vehicleName: jeep.name,
      vehicleCapacity: jeep.capacity,
      routeId: input.routeId,
      direction: input.direction,
      origin: input.origin,
      destination: input.destination,
      originStop: input.originStop,
      destinationStop: input.destinationStop,
      tripType: input.tripType,
      basePassengerLoad: isFull ? jeep.capacity : null,
      sabitCount: clampedSabit,
      passengerLoad: startLoad,
      currentPassengerLoad: startLoad,
      endingPassengerLoad: null,
      stopLogs: [],
      startingCash: input.startingCash,
      startingCoins: input.startingCoins,
      startingExp: input.startingExp,
      startingReputation: input.startingReputation,
      staff: input.staff,
      startedAt: Date.now()
    };

    const normalized = normalizeTripRecord(rawTrip);
    if (!normalized) return null;

    if (get().idbAvailable) {
      await db.activeTrip.put({ key: "current", trip: normalized, updatedAt: Date.now() });
    }
    set({ activeTrip: normalized });
    return normalized;
  },

  logCustomStop: async (stop, routeStations) => {
    const trip = get().activeTrip;
    if (!trip || trip.tripType !== "custom") return false;

    const stopIndex = routeStations.findIndex((item) => item.name === stop.name);
    const lastLoggedIndex = trip.stopLogs.reduce(
      (highest, item) => Math.max(highest, routeStations.findIndex((st) => st.name === item.name)),
      -1
    );
    if (stopIndex <= lastLoggedIndex) return false;
    if (trip.stopLogs.some((item) => item.name === stop.name)) return false;

    const updatedTrip: TripRecord = {
      ...trip,
      stopLogs: [
        ...trip.stopLogs,
        {
          name: stop.name,
          label: stop.label,
          code: stop.code,
          reachedAt: Date.now(),
          passengerLoad: trip.currentPassengerLoad
        }
      ]
    };

    if (get().idbAvailable) {
      await db.activeTrip.put({ key: "current", trip: updatedTrip, updatedAt: Date.now() });
    }
    set({ activeTrip: updatedTrip });
    return true;
  },

  undoLastCustomStop: async () => {
    const trip = get().activeTrip;
    if (!trip || trip.tripType !== "custom" || trip.stopLogs.length === 0) return null;
    const removed = trip.stopLogs[trip.stopLogs.length - 1];
    const updatedTrip: TripRecord = {
      ...trip,
      stopLogs: trip.stopLogs.slice(0, -1)
    };
    if (get().idbAvailable) {
      await db.activeTrip.put({ key: "current", trip: updatedTrip, updatedAt: Date.now() });
    }
    set({ activeTrip: updatedTrip });
    return removed.label || removed.name;
  },

  adjustActiveCustomPassengers: async (delta) => {
    const trip = get().activeTrip;
    if (!trip || trip.tripType !== "custom") return;
    const cap = trip.vehicleCapacity || 18;
    const curr = trip.currentPassengerLoad ?? trip.passengerLoad ?? cap;
    const next = Math.min(cap, Math.max(0, curr + delta));
    if (next === curr) return;

    const updatedTrip: TripRecord = { ...trip, currentPassengerLoad: next };
    if (get().idbAvailable) {
      await db.activeTrip.put({ key: "current", trip: updatedTrip, updatedAt: Date.now() });
    }
    set({ activeTrip: updatedTrip });
  },

  completeActiveTrip: async (input) => {
    const trip = get().activeTrip;
    if (!trip) return null;

    const endedAt = Date.now();
    const stopLogs = [...trip.stopLogs];
    if (trip.tripType === "custom" && !stopLogs.some((s) => s.name === trip.destinationStop)) {
      stopLogs.push({
        name: trip.destinationStop,
        label: input.finalDestinationMeta?.label ?? trip.destination,
        code: input.finalDestinationMeta?.code ?? "",
        reachedAt: endedAt,
        passengerLoad: trip.currentPassengerLoad
      });
    }

    const completed = normalizeTripRecord({
      ...trip,
      status: "completed",
      endedAt,
      durationMs: Math.max(1000, endedAt - trip.startedAt),
      endingCash: input.endingCash,
      endingCoins: input.endingCoins,
      endingExp: trip.startingExp === null ? null : input.endingExp,
      endingReputation: trip.startingReputation === null ? null : input.endingReputation,
      endingPassengerLoad: trip.currentPassengerLoad,
      stopLogs,
      staff: input.staff
    });

    if (!completed) return null;

    const prevStats = get().playerStats;
    const nextStats: PlayerStats = {
      cash: input.endingCash,
      coins: input.endingCoins,
      exp: completed.endingExp ?? prevStats.exp,
      reputation: completed.endingReputation ?? prevStats.reputation,
      updatedAt: endedAt,
      source: "trip"
    };

    const snapshot: StatSnapshot = {
      id: `snap_trip_${completed.id}`,
      recordedAt: endedAt,
      source: "trip",
      tripId: completed.id,
      cash: nextStats.cash,
      coins: nextStats.coins,
      exp: completed.endingExp,
      reputation: completed.endingReputation
    };

    if (get().idbAvailable) {
      await db.transaction("rw", [db.trips, db.activeTrip, db.playerStats, db.statSnapshots], async () => {
        await db.trips.put(completed);
        await db.activeTrip.put({ key: "current", trip: null, updatedAt: endedAt });
        await db.playerStats.put({ key: "current", stats: nextStats });
        await db.statSnapshots.put(snapshot);
      });
    }

    set((s) => ({
      trips: [completed, ...s.trips].sort((a, b) => b.startedAt - a.startedAt),
      activeTrip: null,
      playerStats: nextStats,
      statSnapshots: [...s.statSnapshots, snapshot]
    }));

    return completed;
  },

  cancelActiveTrip: async () => {
    if (get().idbAvailable) {
      await db.activeTrip.put({ key: "current", trip: null, updatedAt: Date.now() });
    }
    set({ activeTrip: null });
  },

  editTrip: async (tripId, patch) => {
    const existing = get().trips.find((t) => t.id === tripId);
    if (!existing) return null;
    const jeep = getJeepById(patch.vehicleId);

    const updatedRaw: Record<string, unknown> = {
      ...existing,
      origin: patch.origin.trim() || existing.origin,
      destination: patch.destination.trim() || existing.destination,
      originStop: patch.originStop.trim() || existing.originStop,
      destinationStop: patch.destinationStop.trim() || existing.destinationStop,
      vehicleId: jeep.id,
      vehicleName: jeep.name,
      vehicleCapacity: jeep.capacity,
      startingCash: patch.startingCash,
      endingCash: patch.endingCash,
      startingCoins: patch.startingCoins,
      endingCoins: patch.endingCoins,
      startingExp: patch.startingExp,
      endingExp: patch.endingExp,
      startingReputation: patch.startingReputation,
      endingReputation: patch.endingReputation,
      staff: patch.staff
    };

    if (existing.tripType === "full") {
      updatedRaw.basePassengerLoad = jeep.capacity;
      updatedRaw.passengerLoad = jeep.capacity + existing.sabitCount;
      updatedRaw.currentPassengerLoad = jeep.capacity + existing.sabitCount;
      updatedRaw.endingPassengerLoad = jeep.capacity + existing.sabitCount;
    } else if (existing.tripType === "custom") {
      updatedRaw.passengerLoad = Math.min(jeep.capacity, existing.passengerLoad ?? jeep.capacity);
      updatedRaw.currentPassengerLoad = Math.min(
        jeep.capacity,
        existing.currentPassengerLoad ?? existing.endingPassengerLoad ?? jeep.capacity
      );
      updatedRaw.endingPassengerLoad = updatedRaw.currentPassengerLoad;
      updatedRaw.stopLogs = existing.stopLogs.map((s) => ({
        ...s,
        passengerLoad: s.passengerLoad === null ? null : Math.min(jeep.capacity, s.passengerLoad)
      }));
    }

    const normalized = normalizeTripRecord(updatedRaw);
    if (!normalized) return null;

    const nextTrips = get()
      .trips.map((t) => (t.id === tripId ? normalized : t))
      .sort((a, b) => b.startedAt - a.startedAt);

    // Properly reconcile latest playerStats across all trips by endedAt!
    const nextStats = reconcilePlayerStatsFromTrips(nextTrips, get().playerStats);

    if (get().idbAvailable) {
      await db.transaction("rw", [db.trips, db.playerStats], async () => {
        await db.trips.put(normalized);
        await db.playerStats.put({ key: "current", stats: nextStats });
      });
    }

    set({ trips: nextTrips, playerStats: nextStats });
    return normalized;
  },

  deleteTrip: async (tripId) => {
    const nextTrips = get().trips.filter((t) => t.id !== tripId);
    const nextStats = reconcilePlayerStatsFromTrips(nextTrips, get().playerStats);

    if (get().idbAvailable) {
      await db.transaction("rw", [db.trips, db.playerStats, db.statSnapshots], async () => {
        await db.trips.delete(tripId);
        await db.playerStats.put({ key: "current", stats: nextStats });
        await db.statSnapshots.where("tripId").equals(tripId).delete();
      });
    }

    set((s) => ({
      trips: nextTrips,
      playerStats: nextStats,
      statSnapshots: s.statSnapshots.filter((snap) => snap.tripId !== tripId)
    }));
  },

  updateManualPlayerStats: async (nextValues) => {
    const now = Date.now();
    const nextStats: PlayerStats = {
      cash: nextValues.cash,
      coins: nextValues.coins,
      exp: nextValues.exp,
      reputation: nextValues.reputation,
      updatedAt: now,
      source: "manual"
    };

    const snapshot: StatSnapshot = {
      id: `snap_manual_${now}`,
      recordedAt: now,
      source: "manual",
      tripId: null,
      cash: nextValues.cash,
      coins: nextValues.coins,
      exp: nextValues.exp,
      reputation: nextValues.reputation
    };

    if (get().idbAvailable) {
      await db.transaction("rw", [db.playerStats, db.statSnapshots], async () => {
        await db.playerStats.put({ key: "current", stats: nextStats });
        await db.statSnapshots.put(snapshot);
      });
    }

    set((s) => ({
      playerStats: nextStats,
      statSnapshots: [...s.statSnapshots, snapshot]
    }));
  },

  createCurrentBackupEnvelope: () => {
    const tripsState = get();
    const fareState = useFareStore.getState();
    const settingsState = useSettingsStore.getState();
    const shortcutsState = useShortcutsStore.getState();

    return buildV2BackupEnvelope({
      selectedVehicleId: settingsState.settings.selectedVehicleId,
      playerStats: tripsState.playerStats,
      statSnapshots: tripsState.statSnapshots,
      activeTrip: tripsState.activeTrip,
      trips: tripsState.trips,
      fareMatrix: fareState.isCustomized ? fareState.fareMatrix : null,
      preferences: {
        fareGuide: {
          lineKey: fareState.activeLineKey,
          isReverse: fareState.isReverse,
          fareMode: fareState.fareMode,
          passengerCount: fareState.passengerCount
        },
        settings: settingsState.settings as unknown as Record<string, unknown>,
        shortcuts: shortcutsState.bindings
      }
    });
  },

  applyBackupMerge: async (preview, options) => {
    const current = get();
    const currentVehicleId = useSettingsStore.getState().settings.selectedVehicleId;

    const merged = mergeBackupData({
      existingTrips: current.trips,
      existingPlayerStats: current.playerStats,
      existingSnapshots: current.statSnapshots,
      existingActiveTrip: current.activeTrip,
      existingVehicleId: currentVehicleId,
      incoming: preview,
      keepExistingVehicle: options?.keepExistingVehicle ?? true
    });

    if (current.idbAvailable) {
      await db.transaction(
        "rw",
        [db.trips, db.activeTrip, db.playerStats, db.statSnapshots],
        async () => {
          if (merged.trips.length > 0) await db.trips.bulkPut(merged.trips);
          await db.activeTrip.put({
            key: "current",
            trip: merged.activeTrip,
            updatedAt: Date.now()
          });
          await db.playerStats.put({ key: "current", stats: merged.playerStats });
          if (merged.statSnapshots.length > 0) await db.statSnapshots.bulkPut(merged.statSnapshots);
        }
      );
    }

    if (!options?.keepExistingVehicle) {
      useSettingsStore.getState().selectVehicle(merged.selectedVehicleId);
    }
    if (options?.applyFareMatrix && preview.fareMatrix) {
      await useFareStore.getState().saveFareMatrix(preview.fareMatrix);
    }

    set({
      trips: merged.trips,
      playerStats: merged.playerStats,
      statSnapshots: merged.statSnapshots,
      activeTrip: merged.activeTrip,
      corruptRecovery: null
    });

    return {
      addedCount: merged.addedCount,
      skippedDuplicates: merged.skippedDuplicates
    };
  },

  applyBackupReplace: async (preview, options) => {
    const current = get();

    // Always capture an automatic local safety backup before destructive replace!
    if (current.idbAvailable && (current.trips.length > 0 || current.activeTrip)) {
      const safetyEnvelope = current.createCurrentBackupEnvelope();
      await saveSafetySnapshot(
        `Before Replace Import (${preview.filename})`,
        JSON.stringify(safetyEnvelope),
        current.trips.length
      );
    }

    if (current.idbAvailable) {
      await db.transaction(
        "rw",
        [db.trips, db.activeTrip, db.playerStats, db.statSnapshots],
        async () => {
          await db.trips.clear();
          if (preview.trips.length > 0) await db.trips.bulkPut(preview.trips);
          await db.activeTrip.put({
            key: "current",
            trip: preview.activeTrip,
            updatedAt: Date.now()
          });
          await db.playerStats.put({ key: "current", stats: preview.playerStats });
          await db.statSnapshots.clear();
          if (preview.statSnapshots.length > 0) {
            await db.statSnapshots.bulkPut(preview.statSnapshots);
          }
        }
      );
    }

    useSettingsStore.getState().selectVehicle(preview.selectedVehicleId);

    if (preview.preferences?.fareGuide) {
      const fg = preview.preferences.fareGuide;
      const fareStore = useFareStore.getState();
      if (fg.lineKey) fareStore.setLine(fg.lineKey);
      if (typeof fg.isReverse === "boolean" && fg.isReverse !== fareStore.isReverse) {
        fareStore.toggleDirection();
      }
      if (fg.fareMode) fareStore.setFareMode(fg.fareMode);
      if (fg.passengerCount) fareStore.setPassengerCount(fg.passengerCount);
    }

    if (preview.preferences?.shortcuts) {
      useShortcutsStore.getState().importBindings(preview.preferences.shortcuts);
    }

    if (options?.applyFareMatrix !== false && preview.fareMatrix) {
      await useFareStore.getState().saveFareMatrix(preview.fareMatrix);
    }

    await get().refreshSafetyBackups();
    set({
      trips: preview.trips,
      activeTrip: preview.activeTrip,
      playerStats: preview.playerStats,
      statSnapshots: preview.statSnapshots,
      corruptRecovery: null
    });
  },

  restoreSafetySnapshotById: async (snapshotId) => {
    const snap = get().safetyBackups.find((b) => b.id === snapshotId);
    if (!snap) return false;
    const parsed = parseAndPreviewBackup(snap.payloadJson, `snapshot-${snap.id}.json`, get().trips);
    if (!parsed.ok) return false;
    await get().applyBackupReplace(parsed, { applyFareMatrix: Boolean(parsed.fareMatrix) });
    return true;
  },

  clearAllTripHistory: async () => {
    const current = get();
    if (current.idbAvailable && (current.trips.length > 0 || current.activeTrip)) {
      const envelope = current.createCurrentBackupEnvelope();
      await saveSafetySnapshot(
        "Before Clear All Trip History",
        JSON.stringify(envelope),
        current.trips.length
      );
    }

    const nextStats = reconcilePlayerStatsFromTrips([], current.playerStats);

    if (current.idbAvailable) {
      await db.transaction(
        "rw",
        [db.trips, db.activeTrip, db.playerStats, db.statSnapshots],
        async () => {
          await db.trips.clear();
          await db.activeTrip.put({ key: "current", trip: null, updatedAt: Date.now() });
          await db.playerStats.put({ key: "current", stats: nextStats });
          await db.statSnapshots.clear();
        }
      );
    }

    await get().refreshSafetyBackups();
    set({
      trips: [],
      activeTrip: null,
      playerStats: nextStats,
      statSnapshots: [],
      corruptRecovery: null
    });
  },

  salvageCorruptLegacyData: async () => {
    const recovery = get().corruptRecovery;
    if (!recovery) {
      return { ok: false, salvagedCount: 0, message: "No damaged data pending recovery." };
    }

    const result = attemptCorruptPayloadSalvage(recovery.raw);
    if (!result.ok || result.trips.length === 0) {
      return {
        ok: false,
        salvagedCount: 0,
        message: result.error ?? "Unable to salvage damaged local trip data."
      };
    }

    const nextStats = reconcilePlayerStatsFromTrips(result.trips, get().playerStats);
    if (get().idbAvailable) {
      await db.transaction("rw", [db.trips, db.playerStats], async () => {
        await db.trips.bulkPut(result.trips);
        await db.playerStats.put({ key: "current", stats: nextStats });
      });
    }

    set({
      trips: [...result.trips, ...get().trips].sort((a, b) => b.startedAt - a.startedAt),
      playerStats: nextStats,
      corruptRecovery: null
    });

    return {
      ok: true,
      salvagedCount: result.trips.length,
      message: `Recovered ${result.trips.length} trip record(s) via ${result.method} salvage.`
    };
  },

  dismissCorruptRecovery: () => set({ corruptRecovery: null })
}));
