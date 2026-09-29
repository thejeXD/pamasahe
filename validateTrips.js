const TripsStorage = require("./js/tripsStorage.js");
const TripsManager = require("./js/tripsManager.js");
const fs = require("fs");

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
assert(loaded.ok && loaded.migrated, "v1 local data should migrate to v5");
assert(loaded.state.trips.length === 1, "legacy trip should be preserved");
assert(loaded.state.trips[0].startingExp === null, "migration must not fabricate EXP");
assert(Array.isArray(loaded.state.trips[0].staff) && loaded.state.trips[0].staff.length === 0, "migration must add empty staff records");
assert(loaded.state.trips[0].tripType === null && loaded.state.trips[0].stopLogs.length === 0 && loaded.state.trips[0].passengerLoad === null, "migration must not fabricate historical route operations or passenger loads");

const withStaff = TripsStorage.normalizeTrip({
  ...legacyTrip,
  id: "staff-both-unpaid",
  startingExp: 24200,
  endingExp: 24860,
  startingReputation: 1155,
  endingReputation: 1240,
  staff: [
    { type: "conductor", payment: 1500, basis: "per-term", alreadyDeducted: false },
    { type: "barker", payment: 500, basis: "per-trip", alreadyDeducted: false }
  ]
});
assert(withStaff.staffExpenses === 2000, "both staff costs should total correctly");
assert(withStaff.adjustedNet === 4000, "unpaid staff should be deducted from wallet change");
assert(withStaff.expDelta === 660 && withStaff.reputationDelta === 85, "optional stats should calculate observed deltas");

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

const fullRoute = TripsStorage.normalizeTrip({ ...legacyTrip, id: "full-route", tripType: "full", basePassengerLoad: 18, sabitCount: 3 });
assert(fullRoute.passengerLoad === 21 && fullRoute.sabitCount === 3, "full routes should calculate capacity plus up to three sabit");
assert(fullRoute.currentPassengerLoad === 21 && fullRoute.endingPassengerLoad === 21, "full-route passenger load should remain fixed for P2P history");
TripsManager.JEEPS.forEach((jeep, index) => {
  const normalized = TripsStorage.normalizeTrip({ ...legacyTrip, id: `jeep-capacity-${index}`, vehicleId: jeep.id, vehicleCapacity: jeep.capacity, tripType: "full", basePassengerLoad: jeep.capacity, sabitCount: 0 });
  assert(normalized.passengerLoad === jeep.capacity, `${jeep.name} full-route load should use its selected preset capacity`);
});
const originalDocument = global.document;
const loadElements = {
  fullRouteLoadCard: { hidden: false },
  customRouteLoadCard: { hidden: true },
  fullRoutePassengerLoad: { textContent: "" },
  fullRouteCapacityNote: { textContent: "" },
  tripSabitCount: { value: "0" },
  customRoutePassengerLoad: { textContent: "" },
  customPassengerCount: { textContent: "" },
  customRouteCapacityNote: { textContent: "" },
  btnCustomPassengerMinus: { disabled: false },
  btnCustomPassengerPlus: { disabled: false }
};
global.document = { getElementById(id) { return loadElements[id] || null; } };
const loadManagerState = TripsManager.state;
TripsManager.tripType = "full";
TripsManager.JEEPS.forEach(jeep => {
  TripsManager.state = { ...loadManagerState, selectedVehicleId: jeep.id };
  TripsManager.sabitCount = 0;
  TripsManager.renderTripLoadSetup();
  assert(loadElements.fullRoutePassengerLoad.textContent === `${jeep.capacity} PASSENGERS`, `${jeep.name} capacity should render in the Full Route UI`);
});
TripsManager.state = { ...loadManagerState, selectedVehicleId: TripsManager.JEEPS[1].id };
loadElements.tripSabitCount.value = "3";
TripsManager.updateSabitFromControls();
assert(TripsManager.sabitCount === 3 && loadElements.fullRoutePassengerLoad.textContent === `${TripsManager.JEEPS[1].capacity + 3} PASSENGERS`, "always-enabled sabit selection should update the selected jeep capacity total");
TripsManager.state = loadManagerState;
global.document = originalDocument;
const clampedFullRoute = TripsStorage.normalizeTrip({ ...legacyTrip, id: "full-route-clamped", tripType: "full", basePassengerLoad: 18, sabitCount: 99 });
assert(clampedFullRoute.passengerLoad === 21 && clampedFullRoute.sabitCount === 3, "sabit should never exceed the three-passenger limit");
const customTripOne = TripsStorage.normalizeTrip({
  ...legacyTrip,
  id: "custom-one",
  tripType: "custom",
  passengerLoad: 18,
  currentPassengerLoad: 12,
  stopLogs: [
    { name: "Pitpitan", label: "Pitpitan", code: "PP", reachedAt: 20000, passengerLoad: 14 },
    { name: "Matimbo", label: "Matimbo", code: "MT", reachedAt: 40000 }
  ]
});
assert(customTripOne.passengerLoad === 18 && customTripOne.endingPassengerLoad === 12, "custom routes should preserve adjustable starting and ending passenger loads");
assert(customTripOne.stopLogs[0].passengerLoad === 14, "custom stop logs should preserve the onboard count at that stop");
const customTripTwo = TripsStorage.normalizeTrip({
  ...legacyTrip,
  id: "custom-two",
  tripType: "custom",
  durationMs: 120000,
  endedAt: 121000,
  stopLogs: [{ name: "Pitpitan", label: "Pitpitan", code: "PP", reachedAt: 60000 }]
});
const operationStats = TripsManager.calculateStats([customTripOne, customTripTwo]);
assert(operationStats.avgDurationMs === 90000, "average driving time should use completed trip durations");
assert(operationStats.topCustomStop?.name === "Pitpitan" && operationStats.topCustomStop.count === 2, "most logged custom stop should be calculated from explicit stop logs");
const dedupedStops = TripsStorage.normalizeTrip({ ...legacyTrip, id: "deduped-stops", tripType: "custom", stopLogs: [
  { name: "Pitpitan", label: "Pitpitan", code: "PP", reachedAt: 20000 },
  { name: "Pitpitan", label: "Pitpitan", code: "PP", reachedAt: 30000 }
] });
assert(dedupedStops.stopLogs.length === 1, "duplicate stop taps should not create duplicate trip stops");

global.window = { TransitBoard: { lines: { malolos: { forward: { stations: [
  { name: "San Jose", label: "San Jose", code: "SJ" },
  { name: "Maysantol", label: "Maysantol", code: "MY" },
  { name: "San Nicolas", label: "San Nicolas", code: "SN" },
  { name: "Pitpitan", label: "Pitpitan", code: "PP" }
] } } } } };
const routeSegment = TripsManager.getTripRouteStations({ routeId: "malolos", direction: "forward", originStop: "San Jose", destinationStop: "Pitpitan" });
assert(routeSegment.map(stop => stop.name).join(",") === "Maysantol,San Nicolas,Pitpitan", "custom stop logger should follow route order within the chosen segment");
const operationManagerState = TripsManager.state;
const originalSaveState = TripsManager.saveState;
const originalRenderActiveCustomStops = TripsManager.renderActiveCustomStops;
const originalShowToast = TripsManager.showToast;
TripsManager.state = { ...operationManagerState, activeTrip: { routeId: "malolos", direction: "forward", originStop: "San Jose", destinationStop: "Pitpitan", tripType: "custom", stopLogs: [] } };
TripsManager.saveState = () => true;
TripsManager.renderActiveCustomStops = () => {};
TripsManager.showToast = () => {};
TripsManager.logCustomStop("Pitpitan");
TripsManager.logCustomStop("Maysantol");
assert(TripsManager.state.activeTrip.stopLogs.length === 1 && TripsManager.state.activeTrip.stopLogs[0].name === "Pitpitan", "custom stop logging should not move backward after a later stop is recorded");
TripsManager.undoLastCustomStop();
assert(TripsManager.state.activeTrip.stopLogs.length === 0, "the most recent custom stop should be undoable while driving");
TripsManager.state = operationManagerState;
TripsManager.saveState = originalSaveState;
TripsManager.renderActiveCustomStops = originalRenderActiveCustomStops;
TripsManager.showToast = originalShowToast;

const backup = TripsStorage.createBackup({ ...loaded.state, trips: [withStaff] }, { fareGuide: { lineKey: "malolos" } });
assert(backup.app === "pamasahe" && backup.schemaVersion === 5, "export should be a versioned Pamasahe backup");
const parsedBackup = TripsStorage.parseBackup(JSON.stringify(backup), "test.json");
assert(parsedBackup.ok && parsedBackup.state.trips.length === 1, "valid backup should preview successfully");
assert(!TripsStorage.parseBackup("{bad json").ok, "corrupted backup should be rejected");
assert(!TripsStorage.parseBackup(JSON.stringify({ app: "other", trips: [] })).ok, "foreign backup should be rejected");
assert(!TripsStorage.parseBackup(JSON.stringify({ app: "pamasahe", schemaVersion: 99, trips: [] })).ok, "newer unsupported backups should be rejected");

const merged = TripsStorage.restore({ ...loaded.state, trips: [withStaff] }, { ...loaded.state, trips: [withStaff, alreadyPaid] }, "merge");
assert(merged.trips.length === 2, "merge should remove duplicate stable trip IDs");
const duplicateValidation = TripsStorage.validateState({ ...loaded.state, trips: [withStaff, withStaff] });
assert(duplicateValidation.state.trips.length === 1 && duplicateValidation.invalidRecords.length === 1, "stored duplicate trip IDs should be discarded safely");
const replaced = TripsStorage.restore(loaded.state, { ...loaded.state, trips: [alreadyPaid] }, "replace");
assert(replaced.trips.length === 1 && replaced.trips[0].id === "staff-paid", "replace should use validated incoming records");

assert(TripsManager.readRequiredNumber({ value: "" }) === null, "blank required wallet values must not silently become zero");
assert(TripsManager.readRequiredNumber({ value: "0" }) === 0, "explicit zero should remain distinguishable from blank");
assert(TripsManager.readOptionalNumber({ value: "" }) === null, "blank optional stats should remain null");

const activeTrip = TripsStorage.normalizeTrip({
  ...legacyTrip,
  id: "active-trip",
  status: "active",
  endedAt: null,
  endingCash: null,
  endingCoins: null
});
assert(activeTrip.status === "active" && activeTrip.endedAt === null, "active trips should remain resumable after normalization");

const now = Date.now();
const recentMalolos = TripsStorage.normalizeTrip({ ...legacyTrip, id: "recent-malolos", startedAt: now - 30 * 60000, endedAt: now - 29 * 60000 });
const twoHourBalagtas = TripsStorage.normalizeTrip({ ...legacyTrip, id: "two-hour-balagtas", routeId: "balagtas", vehicleId: "patok", startedAt: now - 2 * 3600000, endedAt: now - 2 * 3600000 + 60000 });
const oldMalolos = TripsStorage.normalizeTrip({ ...legacyTrip, id: "old-malolos", startedAt: now - 8 * 86400000, endedAt: now - 8 * 86400000 + 60000 });
const priorManagerState = TripsManager.state;
TripsManager.state = { ...priorManagerState, trips: [recentMalolos, twoHourBalagtas, oldMalolos], currentFilter: "1h", filterRoute: "all", filterJeep: "all" };
assert(TripsManager.getFilteredTrips().length === 1, "one-hour filter should include only recent trips");
TripsManager.state.currentFilter = "3h";
assert(TripsManager.getFilteredTrips().length === 2, "three-hour filter should include recent trips");
TripsManager.state.currentFilter = "all";
TripsManager.state.filterRoute = "malolos";
assert(TripsManager.getFilteredTrips().length === 2, "route filter should restrict summary and history data");
TripsManager.state.filterRoute = "all";
TripsManager.state.filterJeep = "patok";
assert(TripsManager.getFilteredTrips().length === 1, "vehicle filter should restrict summary and history data");
TripsManager.state = priorManagerState;

const goodStorage = global.localStorage;
global.localStorage = { getItem() { return null; }, setItem() { throw new Error("quota"); } };
assert(!TripsStorage.save(loaded.state).ok, "storage write failures should be reported");
global.localStorage = goodStorage;

const persistedState = { ...loaded.state, trips: [withStaff], playerStats: { cash: 136000, coins: 590, exp: 24860, reputation: 1240, updatedAt: 61000, source: "trip" } };
assert(TripsStorage.save(persistedState).ok, "valid state should persist");
delete memory.pamasahe_trips_data_v1;
const refreshed = TripsStorage.load();
assert(refreshed.ok && refreshed.state.trips[0].adjustedNet === 4000, "saved v5 state should survive a refresh/load cycle");

const healthyRaw = memory[TripsStorage.STORAGE_KEY];
memory[TripsStorage.STORAGE_KEY] = "{corrupted";
const corruptLoad = TripsStorage.load();
assert(!corruptLoad.ok && corruptLoad.recoverable, "corrupted local data should surface a recoverable error instead of crashing");
memory[TripsStorage.STORAGE_KEY] = healthyRaw;

const markup = fs.readFileSync("./index.html", "utf8");
const managerSource = fs.readFileSync("./js/tripsManager.js", "utf8");
const fareSource = fs.readFileSync("./js/transitBoard.js", "utf8");
assert(fareSource.includes('data-passenger-count="${count}"'), "Fare Guide should retain its direct passenger selector");
assert(!markup.includes("data-trip-passengers") && !markup.includes("data-edit-passengers"), "My Trips should not ask for passenger count");
assert(markup.includes('id="tripSabitCount"') && markup.includes('<option value="0">NONE</option>') && markup.includes('id="fullRoutePassengerLoad"'), "full routes should expose an always-enabled native sabit selector");
assert(markup.includes('id="customPassengerCount"') && markup.includes('id="btnCustomPassengerMinus"') && markup.includes('id="btnActivePassengerPlus"'), "custom routes should support passenger add/remove before and during a trip");
assert(managerSource.includes('getElementById("tripSabitCount")?.addEventListener("change"') && managerSource.includes("updateSabitFromControls()"), "sabit count should have a direct native change handler");
assert(!markup.includes('id="tripHasSabit"') && !markup.includes('id="tripSabitCount" class="form-select" disabled'), "sabit selection must not be gated behind another control");
assert(markup.includes('id="activeCustomStopButtons"') && managerSource.includes("logCustomStop(stopName)"), "custom trips should provide one-tap active stop logging");
assert(markup.includes('id="metricAvgDrivingTime"') && markup.includes('id="metricTopCustomStop"'), "driving average and custom-stop analytics should exist");
assert(markup.includes('id="tripHasConductor"') && markup.includes('id="tripHasBarker"'), "both hired-help choices should exist");
assert(markup.includes('id="manualStatsExp"') && markup.includes('id="manualStatsReputation"'), "manual optional stat editing should exist");
assert(markup.includes('id="importPreviewPanel"'), "restore must show a preview before applying data");
assert(!/\b(?:alert|confirm)\s*\(/.test(managerSource), "trip workflows must use in-app confirmations instead of browser dialogs");

console.log("PASS: My Trips v1 to v5 migration preserves historical records without fabricated stats, stops, or passenger loads.");
console.log("PASS: Required/optional stat validation keeps blank values distinct from zero.");
console.log("PASS: Conductor, Barker, combined, no-staff, and already-paid expense calculations are correct.");
console.log("PASS: Player analytics, versioned backup validation, merge, replace, corruption, and write failures are covered.");
console.log("PASS: Fare Guide totals remain separate from My Trips operational load tracking.");
console.log("PASS: Full-route capacity/sabit loads, adjustable custom loads, and stop analytics are correct.");
console.log("PASS: v5 localStorage data survives reload and corrupted local JSON fails safely.");
console.log("PASS: Time, route, and vehicle filters are covered; active trips remain resumable.");
