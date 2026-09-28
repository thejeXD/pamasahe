const FARE_DATA = require("./js/fareData.js");
global.FARE_DATA = FARE_DATA;
const TransitBoard = require("./js/transitBoard.js");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

let pricedPairs = 0;

assert(TransitBoard.fareMode === "quick", "Quick Lookup should be the first-run default fare mode");

TransitBoard.activeLineKey = "malolos";
TransitBoard.isReverse = false;
TransitBoard.boardingStop = null;
TransitBoard.dropOffStop = null;
TransitBoard.passengerCount = 3;
TransitBoard.ensureValidStops();
const quickPreview = { innerHTML: "" };
TransitBoard.renderQuickLookupMode(quickPreview);
assert(quickPreview.innerHTML.includes('data-stop-select="boarding"'), "Quick Lookup should expose a boarding dropdown");
assert(quickPreview.innerHTML.includes('data-stop-select="dropoff"'), "Quick Lookup should expose a drop-off dropdown");
assert(quickPreview.innerHTML.includes('data-passenger-count="5"'), "Quick Lookup should expose direct passenger choices");
assert(quickPreview.innerHTML.includes("₱78") && quickPreview.innerHTML.includes("₱66"), "Quick Lookup should multiply the selected fare for three passengers");

const fromStopPreview = { innerHTML: "" };
TransitBoard.renderFromStopMode(fromStopPreview);
assert(fromStopPreview.innerHTML.includes('data-stop-select="boarding"'), "From a Stop should expose a boarding dropdown");
assert(fromStopPreview.innerHTML.includes('data-passenger-count="5"'), "From a Stop should expose direct passenger choices");
assert(fromStopPreview.innerHTML.includes('data-drop-off='), "From a Stop should expose one-tap fare rows");

const allFaresPreview = { innerHTML: "" };
TransitBoard.renderAllFaresMode(allFaresPreview);
assert(!/<details class="fare-origin-group[^"]*"(?! open)>/.test(allFaresPreview.innerHTML), "Every All Fares origin column should render open");
assert(allFaresPreview.innerHTML.includes("REG ×3"), "All Fares should label multiplied passenger totals");

for (const lineKey of Object.keys(TransitBoard.lines)) {
  for (const isReverse of [false, true]) {
    TransitBoard.activeLineKey = lineKey;
    TransitBoard.isReverse = isReverse;
    TransitBoard.boardingStop = null;
    TransitBoard.dropOffStop = null;
    TransitBoard.ensureValidStops();

    const routeId = TransitBoard.getCurrentDirectionData().routeId;
    const boardingStops = TransitBoard.getBoardingStops();
    assert(boardingStops.length > 0, `${routeId}: expected at least one priced boarding stop`);

    for (const boarding of boardingStops) {
      const dropOffs = TransitBoard.getValidDropOffStops(boarding.name);
      for (const dropOff of dropOffs) {
        assert(dropOff.name !== boarding.name, `${routeId}: same-stop journey exposed for ${boarding.name}`);
        assert(FARE_DATA.getFare(routeId, boarding.name, dropOff.name), `${routeId}: unpriced pair ${boarding.name} -> ${dropOff.name}`);
        pricedPairs += 1;
      }
    }

    assert(TransitBoard.getSelectedFare(), `${routeId}: default terminal selection must resolve to a fare`);
  }
}

TransitBoard.activeLineKey = "malolos";
TransitBoard.isReverse = true;
TransitBoard.boardingStop = "Matimbo";
TransitBoard.dropOffStop = "Maysantol";
TransitBoard.ensureValidStops();
const intermediateFare = TransitBoard.getSelectedFare();
assert(intermediateFare?.regular === 16 && intermediateFare?.discounted === 14, "Matimbo -> Maysantol must use the current matrix values");

const stored = {};
global.localStorage = {
  setItem(key, value) { stored[key] = value; },
  getItem(key) { return stored[key] || null; }
};
TransitBoard.fareMode = "quick";
TransitBoard.saveState();
const persisted = JSON.parse(stored[TransitBoard.STORAGE_KEY]);
assert(persisted.boardingStop === "Matimbo", "Last boarding stop should be remembered");
assert(persisted.fareMode === "quick", "Explicit fare mode should be remembered");
assert(persisted.passengerCount === 3, "Passenger count should be remembered");
assert(!Object.prototype.hasOwnProperty.call(persisted, "dropOffStop"), "Drop-off must not be persisted as stale state");

console.log(`PASS: Fare UX state validated across ${FARE_DATA.routes.length} directions and ${pricedPairs} priced intermediate journeys.`);
console.log("PASS: Quick Lookup and From a Stop use route-aware dropdowns and shared passenger totals.");
console.log("PASS: All Fares origin columns render open with multiplied fare labels.");
console.log("PASS: Matimbo -> Maysantol resolves from the unchanged current dataset.");
console.log("PASS: Local preferences persist mode/boarding without persisting drop-off.");
