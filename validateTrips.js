const TripsStorage = require("./js/tripsStorage.js");
const TripsManager = require("./js/tripsManager.js");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const memory = {};
global.localStorage = {
  getItem(key) { return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null; },
  setItem(key, value) { memory[key] = value; }
};

const legacyTrip = {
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

memory.pamasahe_trips_data_v1 = JSON.stringify({
  version: 1,
  selectedVehicleId: "sarao-custombuilt-m2",
  currentWallet: { cash: 136000, coins: 590 },
  trips: [legacyTrip]
});

const loaded = TripsStorage.load();
assert(loaded.ok && loaded.migrated, "v1 local data should migrate to v3");
assert(loaded.state.trips.length === 1, "legacy trip should be preserved");
assert(loaded.state.trips[0].startingExp === null, "migration must not fabricate EXP");
assert(Array.isArray(loaded.state.trips[0].staff) && loaded.state.trips[0].staff.length === 0, "migration must add empty staff records");

const withStaff = TripsStorage.normalizeTrip({
  ...legacyTrip,
  id: "staff-both-unpaid",
  startingExp: 24200,
  endingExp: 24860,
  startingReputation: 1155,
  endingReputation: 1240,
  passengerCount: 5,
  staff: [
    { type: "conductor", payment: 1500, basis: "per-term", alreadyDeducted: false },
    { type: "barker", payment: 500, basis: "per-trip", alreadyDeducted: false }
  ]
});
assert(withStaff.staffExpenses === 2000, "both staff costs should total correctly");
assert(withStaff.adjustedNet === 4000, "unpaid staff should be deducted from wallet change");
assert(withStaff.expDelta === 660 && withStaff.reputationDelta === 85, "optional stats should calculate observed deltas");
assert(withStaff.passengerCount === 5, "passenger count should persist from 1 to 5");

const alreadyPaid = TripsStorage.normalizeTrip({
  ...legacyTrip,
  id: "staff-paid",
  staff: [{ type: "conductor", payment: 1500, basis: "per-trip", alreadyDeducted: true }]
});
assert(alreadyPaid.adjustedNet === 6000, "already-paid staff must not be double-deducted");

const conductorOnly = TripsStorage.normalizeTrip({ ...legacyTrip, id: "conductor", staff: [{ type: "conductor", payment: 300, alreadyDeducted: false }] });
const barkerOnly = TripsStorage.normalizeTrip({ ...legacyTrip, id: "barker", staff: [{ type: "barker", payment: 200, alreadyDeducted: false }] });
const noStaff = TripsStorage.normalizeTrip({ ...legacyTrip, id: "none", staff: [] });
assert(conductorOnly.adjustedNet === 5700, "conductor-only calculation should work");
assert(barkerOnly.adjustedNet === 5800, "barker-only calculation should work");
assert(noStaff.adjustedNet === 6000, "no-staff calculation should preserve wallet change");

const aggregate = TripsManager.calculateStats([withStaff, alreadyPaid, conductorOnly, barkerOnly, noStaff]);
assert(aggregate.totalTrips === 5, "analytics should count completed trips");
assert(aggregate.totalStaffExpenses === 4000, "analytics should total all recorded staff expenses");
assert(aggregate.conductorExpenses === 3300 && aggregate.barkerExpenses === 700, "analytics should split staff types");
assert(aggregate.expChange === 660 && aggregate.reputationChange === 85, "analytics should total optional tracked stats only");

const backup = TripsStorage.createBackup({ ...loaded.state, trips: [withStaff] }, { fareGuide: { lineKey: "malolos" } });
assert(backup.app === "pamasahe" && backup.schemaVersion === 3, "export should be a versioned Pamasahe backup");
const parsedBackup = TripsStorage.parseBackup(JSON.stringify(backup), "test.json");
assert(parsedBackup.ok && parsedBackup.state.trips.length === 1, "valid backup should preview successfully");
assert(!TripsStorage.parseBackup("{bad json").ok, "corrupted backup should be rejected");
assert(!TripsStorage.parseBackup(JSON.stringify({ app: "other", trips: [] })).ok, "foreign backup should be rejected");

const merged = TripsStorage.restore({ ...loaded.state, trips: [withStaff] }, { ...loaded.state, trips: [withStaff, alreadyPaid] }, "merge");
assert(merged.trips.length === 2, "merge should remove duplicate stable trip IDs");
const duplicateValidation = TripsStorage.validateState({ ...loaded.state, trips: [withStaff, withStaff] });
assert(duplicateValidation.state.trips.length === 1 && duplicateValidation.invalidRecords.length === 1, "stored duplicate trip IDs should be discarded safely");
const replaced = TripsStorage.restore(loaded.state, { ...loaded.state, trips: [alreadyPaid] }, "replace");
assert(replaced.trips.length === 1 && replaced.trips[0].id === "staff-paid", "replace should use validated incoming records");

assert(TripsManager.readRequiredNumber({ value: "" }) === null, "blank required wallet values must not silently become zero");
assert(TripsManager.readRequiredNumber({ value: "0" }) === 0, "explicit zero should remain distinguishable from blank");
assert(TripsManager.readOptionalNumber({ value: "" }) === null, "blank optional stats should remain null");

const goodStorage = global.localStorage;
global.localStorage = { getItem() { return null; }, setItem() { throw new Error("quota"); } };
assert(!TripsStorage.save(loaded.state).ok, "storage write failures should be reported");
global.localStorage = goodStorage;

console.log("PASS: My Trips v1→v3 migration preserves historical records without fabricated stats.");
console.log("PASS: Required/optional stat validation keeps blank values distinct from zero.");
console.log("PASS: Conductor, Barker, combined, no-staff, and already-paid expense calculations are correct.");
console.log("PASS: Player analytics, versioned backup validation, merge, replace, corruption, and write failures are covered.");
