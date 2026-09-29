/**
 * Pamasahe local-first My Trips data service.
 * Owns validation, migration, persistence, backup, restore, and recovery state.
 */
const TripsStorage = {
  APP_ID: "pamasahe",
  SCHEMA_VERSION: 5,
  STORAGE_KEY: "pamasahe_trips_data_v5",
  LEGACY_KEYS: ["pamasahe_trips_data_v4", "pamasahe_trips_data_v3", "pamasahe_trips_data_v2", "pamasahe_trips_data_v1"],
  lastCorruptRaw: null,

  createDefaultState() {
    return {
      version: this.SCHEMA_VERSION,
      selectedVehicleId: "sarao-custombuilt-m2",
      currentWallet: { coins: null, cash: null },
      playerStats: {
        cash: null,
        coins: null,
        exp: null,
        reputation: null,
        updatedAt: null,
        source: null
      },
      activeTrip: null,
      trips: []
    };
  },

  optionalNumber(value) {
    if (value === null || value === undefined || value === "") return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? Math.round(number) : null;
  },

  requiredNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? Math.round(number) : null;
  },

  normalizeStaff(staff) {
    if (!Array.isArray(staff)) return [];
    return staff
      .filter(item => item && ["conductor", "barker"].includes(item.type))
      .map(item => ({
        type: item.type,
        payment: this.requiredNumber(item.payment) ?? 0,
        basis: ["per-trip", "per-term", "custom"].includes(item.basis) ? item.basis : "per-trip",
        note: typeof item.note === "string" ? item.note.slice(0, 240) : "",
        alreadyDeducted: item.alreadyDeducted === true
      }));
  },

  normalizeStopLogs(stopLogs) {
    if (!Array.isArray(stopLogs)) return [];
    const seen = new Set();
    return stopLogs
      .filter(item => item && typeof item.name === "string" && item.name.trim())
      .map(item => ({
        name: item.name.trim().slice(0, 100),
        label: typeof item.label === "string" && item.label.trim() ? item.label.trim().slice(0, 100) : item.name.trim().slice(0, 100),
        code: typeof item.code === "string" ? item.code.trim().slice(0, 8) : "",
        reachedAt: Number(item.reachedAt),
        passengerLoad: this.optionalNumber(item.passengerLoad)
      }))
      .filter(item => {
        if (!Number.isFinite(item.reachedAt) || seen.has(item.name)) return false;
        seen.add(item.name);
        return true;
      });
  },

  normalizeTrip(record, index = 0) {
    if (!record || typeof record !== "object") return null;
    const startedAt = Number(record.startedAt);
    const endedAt = record.status === "active" ? null : Number(record.endedAt);
    const startingCash = this.requiredNumber(record.startingCash);
    const startingCoins = this.requiredNumber(record.startingCoins);
    if (!Number.isFinite(startedAt) || startingCash === null || startingCoins === null) return null;
    if (record.status !== "active" && !Number.isFinite(endedAt)) return null;

    const endingCash = record.status === "active" ? null : this.requiredNumber(record.endingCash);
    const endingCoins = record.status === "active" ? null : this.requiredNumber(record.endingCoins);
    if (record.status !== "active" && (endingCash === null || endingCoins === null)) return null;

    const staff = this.normalizeStaff(record.staff);
    const walletChange = endingCash === null ? null : endingCash - startingCash;
    const coinDelta = endingCoins === null ? null : endingCoins - startingCoins;
    const staffExpenses = staff.reduce((sum, item) => sum + item.payment, 0);
    const unreflectedExpenses = staff.filter(item => !item.alreadyDeducted).reduce((sum, item) => sum + item.payment, 0);

    const startExp = this.optionalNumber(record.startingExp ?? record.expStart);
    const endExp = this.optionalNumber(record.endingExp ?? record.expEnd);
    const startReputation = this.optionalNumber(record.startingReputation ?? record.reputationStart);
    const endReputation = this.optionalNumber(record.endingReputation ?? record.reputationEnd);
    const tripType = ["full", "custom"].includes(record.tripType) ? record.tripType : null;
    const vehicleCapacity = this.optionalNumber(record.vehicleCapacity);
    const sabitCount = tripType === "full" ? Math.min(3, Math.max(0, Math.round(Number(record.sabitCount) || 0))) : 0;
    const basePassengerLoad = tripType === "full" ? this.requiredNumber(record.basePassengerLoad ?? record.vehicleCapacity) : null;
    const customStartLoad = this.optionalNumber(record.passengerLoad);
    const passengerLoad = tripType === "full"
      ? (basePassengerLoad === null ? null : basePassengerLoad + sabitCount)
      : tripType === "custom" && customStartLoad !== null
        ? (vehicleCapacity === null ? customStartLoad : Math.min(vehicleCapacity, customStartLoad))
        : null;
    const customCurrentLoad = this.optionalNumber(record.currentPassengerLoad ?? record.endingPassengerLoad ?? passengerLoad);
    const currentPassengerLoad = tripType === "full"
      ? passengerLoad
      : tripType === "custom" && customCurrentLoad !== null
        ? (vehicleCapacity === null ? customCurrentLoad : Math.min(vehicleCapacity, customCurrentLoad))
        : null;
    const endingPassengerLoad = record.status === "active" ? null : currentPassengerLoad;
    const stopLogs = tripType === "custom" ? this.normalizeStopLogs(record.stopLogs) : [];

    return {
      ...record,
      id: typeof record.id === "string" && record.id ? record.id : `migrated_${startedAt}_${index}`,
      status: record.status === "active" ? "active" : "completed",
      startedAt,
      endedAt,
      durationMs: endedAt === null ? null : Math.max(1000, Number(record.durationMs) || endedAt - startedAt),
      startingCash,
      endingCash,
      walletChange,
      cashDelta: walletChange,
      startingCoins,
      endingCoins,
      coinDelta,
      startingExp: startExp,
      endingExp: startExp === null ? null : endExp,
      expDelta: startExp === null || endExp === null ? null : endExp - startExp,
      startingReputation: startReputation,
      endingReputation: startReputation === null ? null : endReputation,
      reputationDelta: startReputation === null || endReputation === null ? null : endReputation - startReputation,
      tripType,
      basePassengerLoad,
      sabitCount,
      passengerLoad,
      currentPassengerLoad,
      endingPassengerLoad,
      stopLogs,
      staff,
      staffExpenses,
      unreflectedExpenses,
      adjustedNet: walletChange === null ? null : walletChange - unreflectedExpenses
    };
  },

  migrateV1ToV2(data) {
    const wallet = data.currentWallet || {};
    const latestTrip = Array.isArray(data.trips) ? [...data.trips].sort((a, b) => Number(b.endedAt || b.startedAt || 0) - Number(a.endedAt || a.startedAt || 0))[0] : null;
    return {
      ...data,
      version: 2,
      playerStats: data.playerStats || {
        cash: this.optionalNumber(wallet.cash),
        coins: this.optionalNumber(wallet.coins),
        exp: null,
        reputation: null,
        updatedAt: latestTrip ? Number(latestTrip.endedAt || latestTrip.startedAt) : null,
        source: data.trips?.length ? "trip" : null
      },
      trips: Array.isArray(data.trips) ? data.trips.map(trip => ({
        ...trip,
        startingExp: null,
        endingExp: null,
        expDelta: null,
        startingReputation: null,
        endingReputation: null,
        reputationDelta: null
      })) : []
    };
  },

  migrateV2ToV3(data) {
    return {
      ...data,
      version: 3,
      trips: Array.isArray(data.trips) ? data.trips.map(trip => ({
        ...trip,
        staff: Array.isArray(trip.staff) ? trip.staff : []
      })) : []
    };
  },

  migrateV3ToV4(data) {
    const addTripFields = trip => ({
      ...trip,
      tripType: ["full", "custom"].includes(trip?.tripType) ? trip.tripType : null,
      basePassengerLoad: trip?.basePassengerLoad ?? null,
      sabitCount: trip?.sabitCount ?? 0,
      passengerLoad: trip?.passengerLoad ?? null,
      stopLogs: Array.isArray(trip?.stopLogs) ? trip.stopLogs : []
    });
    return {
      ...data,
      version: 4,
      activeTrip: data.activeTrip ? addTripFields(data.activeTrip) : null,
      trips: Array.isArray(data.trips) ? data.trips.map(addTripFields) : []
    };
  },

  migrateV4ToV5(data) {
    const addPassengerFields = trip => ({
      ...trip,
      currentPassengerLoad: trip?.tripType === "full" ? (trip.passengerLoad ?? null) : (trip?.currentPassengerLoad ?? null),
      endingPassengerLoad: trip?.status === "active" ? null : trip?.tripType === "full" ? (trip.passengerLoad ?? null) : (trip?.endingPassengerLoad ?? null),
      stopLogs: Array.isArray(trip?.stopLogs) ? trip.stopLogs.map(stop => ({ ...stop, passengerLoad: stop?.passengerLoad ?? null })) : []
    });
    return {
      ...data,
      version: 5,
      activeTrip: data.activeTrip ? addPassengerFields(data.activeTrip) : null,
      trips: Array.isArray(data.trips) ? data.trips.map(addPassengerFields) : []
    };
  },

  migrate(input, explicitVersion = null) {
    let data = input && typeof input === "object" ? structuredClone(input) : this.createDefaultState();
    let version = Number(explicitVersion ?? data.schemaVersion ?? data.version ?? 1);
    if (version > this.SCHEMA_VERSION) throw new Error(`Backup version v${version} is newer than this app supports.`);
    if (version < 2) data = this.migrateV1ToV2(data);
    if (version < 3) data = this.migrateV2ToV3(data);
    if (version < 4) data = this.migrateV3ToV4(data);
    if (version < 5) data = this.migrateV4ToV5(data);
    data.version = this.SCHEMA_VERSION;
    return data;
  },

  validateState(input) {
    const base = this.createDefaultState();
    const migrated = this.migrate(input);
    const invalidRecords = [];
    const trips = [];
    const seenTripIds = new Set();
    (Array.isArray(migrated.trips) ? migrated.trips : []).forEach((trip, index) => {
      const normalized = this.normalizeTrip(trip, index);
      if (normalized && !seenTripIds.has(normalized.id)) {
        seenTripIds.add(normalized.id);
        trips.push(normalized);
      } else invalidRecords.push(index);
    });
    const activeTrip = migrated.activeTrip ? this.normalizeTrip({ ...migrated.activeTrip, status: "active" }, -1) : null;
    const stats = migrated.playerStats || {};
    const playerStats = {
      cash: this.optionalNumber(stats.cash ?? migrated.currentWallet?.cash),
      coins: this.optionalNumber(stats.coins ?? migrated.currentWallet?.coins),
      exp: this.optionalNumber(stats.exp),
      reputation: this.optionalNumber(stats.reputation),
      updatedAt: Number.isFinite(Number(stats.updatedAt)) ? Number(stats.updatedAt) : null,
      source: ["trip", "manual", "restore"].includes(stats.source) ? stats.source : null
    };

    return {
      state: {
        ...base,
        version: this.SCHEMA_VERSION,
        selectedVehicleId: typeof migrated.selectedVehicleId === "string" ? migrated.selectedVehicleId : base.selectedVehicleId,
        currentWallet: { cash: playerStats.cash, coins: playerStats.coins },
        playerStats,
        activeTrip,
        trips
      },
      invalidRecords
    };
  },

  load() {
    let raw = null;
    let sourceKey = this.STORAGE_KEY;
    try {
      raw = localStorage.getItem(this.STORAGE_KEY);
      if (!raw) {
        for (const key of this.LEGACY_KEYS) {
          const legacy = localStorage.getItem(key);
          if (legacy) {
            raw = legacy;
            sourceKey = key;
            break;
          }
        }
      }
      if (!raw) return { ok: true, state: this.createDefaultState(), migrated: false, invalidRecords: [] };
      const parsed = JSON.parse(raw);
      const result = this.validateState(parsed);
      const migrated = sourceKey !== this.STORAGE_KEY || Number(parsed.version || 1) !== this.SCHEMA_VERSION;
      const migrationSave = migrated ? this.save(result.state) : { ok: true };
      return { ok: true, ...result, migrated, saveError: migrationSave.ok ? null : migrationSave.error };
    } catch (error) {
      this.lastCorruptRaw = raw;
      return { ok: false, state: this.createDefaultState(), error, recoverable: Boolean(raw), invalidRecords: [] };
    }
  },

  save(state) {
    try {
      const validated = this.validateState(state);
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(validated.state));
      return { ok: true, state: validated.state, invalidRecords: validated.invalidRecords };
    } catch (error) {
      return { ok: false, error };
    }
  },

  createBackup(state, preferences = {}) {
    const validated = this.validateState(state).state;
    return {
      app: this.APP_ID,
      schemaVersion: this.SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      preferences,
      playerStats: validated.playerStats,
      selectedVehicle: { id: validated.selectedVehicleId },
      activeTrip: validated.activeTrip,
      trips: validated.trips
    };
  },

  parseBackup(text, filename = "backup.json") {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      return { ok: false, error: "That backup file could not be read." };
    }
    const isLegacy = Array.isArray(parsed?.trips) && (parsed.app === "Pamasahe" || parsed.version);
    if (!parsed || (!isLegacy && parsed.app !== this.APP_ID)) {
      return { ok: false, error: "This is not a Pamasahe backup." };
    }
    const sourceVersion = Number(parsed.schemaVersion ?? parsed.version ?? 1);
    try {
      const candidate = isLegacy ? {
        version: sourceVersion,
        selectedVehicleId: parsed.selectedVehicle?.id,
        currentWallet: parsed.currentWallet,
        playerStats: parsed.playerStats,
        activeTrip: parsed.activeTrip,
        trips: parsed.trips
      } : {
        version: sourceVersion,
        selectedVehicleId: parsed.selectedVehicle?.id,
        playerStats: parsed.playerStats,
        activeTrip: parsed.activeTrip,
        trips: parsed.trips
      };
      const validated = this.validateState(this.migrate(candidate, sourceVersion));
      return {
        ok: true,
        filename,
        sourceVersion,
        currentVersion: this.SCHEMA_VERSION,
        exportedAt: parsed.exportedAt || null,
        preferences: parsed.preferences || {},
        state: validated.state,
        invalidRecords: validated.invalidRecords
      };
    } catch (error) {
      return { ok: false, error: error.message || "Some trip data could not be restored." };
    }
  },

  restore(currentState, backupState, mode = "merge") {
    if (mode === "replace") return this.validateState(backupState).state;
    const existing = this.validateState(currentState).state;
    const incoming = this.validateState(backupState).state;
    const byId = new Map(existing.trips.map(trip => [trip.id, trip]));
    incoming.trips.forEach(trip => {
      if (!byId.has(trip.id)) byId.set(trip.id, trip);
    });
    const latestStats = [existing.playerStats, incoming.playerStats]
      .filter(stats => stats?.updatedAt)
      .sort((a, b) => b.updatedAt - a.updatedAt)[0] || existing.playerStats;
    return {
      ...existing,
      trips: Array.from(byId.values()).sort((a, b) => b.startedAt - a.startedAt),
      playerStats: latestStats,
      currentWallet: { cash: latestStats.cash, coins: latestStats.coins },
      selectedVehicleId: incoming.selectedVehicleId || existing.selectedVehicleId
    };
  },

  recover() {
    if (!this.lastCorruptRaw) return { ok: false, error: "No recoverable local data was found." };
    try {
      const parsed = JSON.parse(this.lastCorruptRaw);
      const result = this.validateState(parsed);
      return { ok: result.state.trips.length > 0, ...result };
    } catch (error) {
      return { ok: false, error: "The damaged local data could not be recovered automatically." };
    }
  }
};

if (typeof window !== "undefined") window.TripsStorage = TripsStorage;
if (typeof module !== "undefined" && module.exports) module.exports = TripsStorage;
