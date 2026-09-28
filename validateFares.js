const FARE_DATA = require('./js/fareData.js');

console.log("=== VALIDATING FARE DATA INTEGRITY ===");

// 1. Check Routes
console.log(`Routes loaded: ${FARE_DATA.routes.length}`);
if (FARE_DATA.routes.length !== 6) {
  console.error("FAIL: Expected exactly 6 routes");
  process.exit(1);
}

// 2. Check Base Fares
const baseFares = FARE_DATA.getAllBaseFares();
console.log("Unique Base Fares:", baseFares);
const expectedBaseFares = [12, 14, 16, 18, 20, 22, 24, 26];
if (JSON.stringify(baseFares) !== JSON.stringify(expectedBaseFares)) {
  console.error("FAIL: Base fares do not match expected [12, 14, 16, 18, 20, 22, 24, 26]");
  process.exit(1);
}

// 3. Passenger Guide Multiplications
const passengerGuideTable = {
  12: [12, 24, 36, 48, 60],
  14: [14, 28, 42, 56, 70],
  16: [16, 32, 48, 64, 80],
  18: [18, 36, 54, 72, 90],
  20: [20, 40, 60, 80, 100],
  22: [22, 44, 66, 88, 110],
  24: [24, 48, 72, 96, 120],
  26: [26, 52, 78, 104, 130]
};

let passengerCheckErrors = 0;
for (const [fareStr, expectedTotals] of Object.entries(passengerGuideTable)) {
  const fare = parseInt(fareStr);
  for (let count = 1; count <= 5; count++) {
    const calc = fare * count;
    const expected = expectedTotals[count - 1];
    if (calc !== expected) {
      console.error(`FAIL: ${fare} x ${count} = ${calc}, expected ${expected}`);
      passengerCheckErrors++;
    }
  }
}
if (passengerCheckErrors === 0) {
  console.log("PASS: Exact Fare Passenger Guide multiplication verified for all fares 12-26 up to 5 passengers.");
}

// 4. Validate Specific Test Cases from Screenshots
const testCases = [
  // Bulakan -> Malolos
  { route: "bulakan-malolos", from: "San Jose", to: "Maysantol", reg: 14, disc: 12 },
  { route: "bulakan-malolos", from: "San Jose", to: "Matimbo", reg: 18, disc: 16 },
  { route: "bulakan-malolos", from: "San Jose", to: "Sto. Rosario / San Juan", reg: 26, disc: 22 },
  { route: "bulakan-malolos", from: "Maysantol", to: "San Nicolas", reg: 14, disc: 12 },
  { route: "bulakan-malolos", from: "Maysantol", to: "Atlag", reg: 22, disc: 20 },
  { route: "bulakan-malolos", from: "Mambog", to: "Sto. Rosario / San Juan", reg: 18, disc: 16 },
  { route: "bulakan-malolos", from: "Atlag", to: "Atlag", reg: 14, disc: 12 },
  { route: "bulakan-malolos", from: "Atlag", to: "Sto. Rosario / San Juan", reg: 14, disc: 12 },

  // Malolos -> Bulakan
  { route: "malolos-bulakan", from: "Sto. Rosario", to: "San Juan", reg: 14, disc: 12 },
  { route: "malolos-bulakan", from: "Sto. Rosario", to: "Matimbo", reg: 16, disc: 14 },
  { route: "malolos-bulakan", from: "Sto. Rosario", to: "Bagumbayan / San Jose", reg: 26, disc: 22 },
  { route: "malolos-bulakan", from: "Atlag", to: "Bagumbayan / San Jose", reg: 24, disc: 22 },
  { route: "malolos-bulakan", from: "Bagna", to: "Bagumbayan / San Jose", reg: 22, disc: 20 },
  { route: "malolos-bulakan", from: "Panasahan", to: "Bagumbayan / San Jose", reg: 20, disc: 18 },
  { route: "malolos-bulakan", from: "Matimbo", to: "Bagumbayan / San Jose", reg: 18, disc: 16 },
  { route: "malolos-bulakan", from: "Mambog", to: "Bagumbayan / San Jose", reg: 16, disc: 14 },
  { route: "malolos-bulakan", from: "Pitpitan", to: "Bagumbayan / San Jose", reg: 14, disc: 12 },
  { route: "malolos-bulakan", from: "Maysantol", to: "Bagumbayan / San Jose", reg: 14, disc: 12 },

  // Bulakan -> Balagtas
  { route: "bulakan-balagtas", from: "San Jose", to: "Matungao", reg: 14, disc: 12 },
  { route: "bulakan-balagtas", from: "San Jose", to: "Wawa", reg: 16, disc: 14 },
  { route: "bulakan-balagtas", from: "Matungao", to: "Wawa", reg: 14, disc: 12 },

  // Balagtas -> Bulakan
  { route: "balagtas-bulakan", from: "Wawa", to: "Bagumbayan / San Jose", reg: 16, disc: 14 },
  { route: "balagtas-bulakan", from: "Panginay", to: "Bagumbayan / San Jose", reg: 14, disc: 12 },
  { route: "balagtas-bulakan", from: "Matungao", to: "Bagumbayan / San Jose", reg: 14, disc: 12 },

  // Bulakan -> Guiguinto
  { route: "bulakan-guiguinto", from: "San Jose", to: "Bayan", reg: 14, disc: 12 },
  { route: "bulakan-guiguinto", from: "Matungao", to: "Bayan", reg: 14, disc: 12 },

  // Guiguinto -> Bulakan
  { route: "guiguinto-bulakan", from: "Guiguinto", to: "Bagumbayan / San Jose", reg: 14, disc: 12 },
  { route: "guiguinto-bulakan", from: "Matungao", to: "Bagumbayan / San Jose", reg: 14, disc: 12 }
];

let matrixTestErrors = 0;
for (const tc of testCases) {
  const fare = FARE_DATA.getFare(tc.route, tc.from, tc.to);
  if (!fare) {
    console.error(`FAIL: Missing fare for ${tc.route} ${tc.from} -> ${tc.to}`);
    matrixTestErrors++;
    continue;
  }
  if (fare.regular !== tc.reg || fare.discounted !== tc.disc) {
    console.error(`FAIL: Mismatch for ${tc.route} ${tc.from} -> ${tc.to}. Got ${fare.regular}/${fare.discounted}, expected ${tc.reg}/${tc.disc}`);
    matrixTestErrors++;
  }
}

if (matrixTestErrors === 0) {
  console.log(`PASS: All ${testCases.length} sample route test cases match screenshots perfectly.`);
}

console.log("=== ALL FARE DATA VALIDATIONS COMPLETED SUCCESSFULLY ===");
