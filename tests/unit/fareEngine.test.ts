import { describe, expect, it } from "vitest";
import { cloneDefaultFareMatrix, DEFAULT_FARE_MATRIX } from "@/domain/routes/defaultFareMatrix";
import {
  computeFareMatrixDiff,
  getAllBaseFares,
  getBoardingStops,
  getFare,
  getMultipliedFare,
  getRouteById,
  getRouteByLineDirection,
  getStationMeta,
  getValidDropOffStops,
  removeFareEntry,
  upsertFareEntry,
  validateFareMatrixConfig
} from "@/domain/routes/fareEngine";

describe("Fare Engine & Verbatim Official Fare Matrix Integrity", () => {
  it("loads all 6 directed routes and exact unique base fares [12..26]", () => {
    expect(DEFAULT_FARE_MATRIX.routes).toHaveLength(6);
    expect(getAllBaseFares(DEFAULT_FARE_MATRIX)).toEqual([12, 14, 16, 18, 20, 22, 24, 26]);
  });

  it("matches all 28 official Diesel N Steel screenshot test cases verbatim", () => {
    const testCases = [
      { route: "bulakan-malolos", from: "San Jose", to: "Maysantol", reg: 14, disc: 12 },
      { route: "bulakan-malolos", from: "San Jose", to: "Matimbo", reg: 18, disc: 16 },
      { route: "bulakan-malolos", from: "San Jose", to: "Sto. Rosario / San Juan", reg: 26, disc: 22 },
      { route: "bulakan-malolos", from: "Maysantol", to: "San Nicolas", reg: 14, disc: 12 },
      { route: "bulakan-malolos", from: "Maysantol", to: "Atlag", reg: 22, disc: 20 },
      { route: "bulakan-malolos", from: "Mambog", to: "Sto. Rosario / San Juan", reg: 18, disc: 16 },
      { route: "bulakan-malolos", from: "Atlag", to: "Atlag", reg: 14, disc: 12 },
      { route: "bulakan-malolos", from: "Atlag", to: "Sto. Rosario / San Juan", reg: 14, disc: 12 },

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

      { route: "bulakan-balagtas", from: "San Jose", to: "Matungao", reg: 14, disc: 12 },
      { route: "bulakan-balagtas", from: "San Jose", to: "Wawa", reg: 16, disc: 14 },
      { route: "bulakan-balagtas", from: "Matungao", to: "Wawa", reg: 14, disc: 12 },

      { route: "balagtas-bulakan", from: "Wawa", to: "Bagumbayan / San Jose", reg: 16, disc: 14 },
      { route: "balagtas-bulakan", from: "Panginay", to: "Bagumbayan / San Jose", reg: 14, disc: 12 },
      { route: "balagtas-bulakan", from: "Matungao", to: "Bagumbayan / San Jose", reg: 14, disc: 12 },

      { route: "bulakan-guiguinto", from: "San Jose", to: "Bayan", reg: 14, disc: 12 },
      { route: "bulakan-guiguinto", from: "Matungao", to: "Bayan", reg: 14, disc: 12 },

      { route: "guiguinto-bulakan", from: "Guiguinto", to: "Bagumbayan / San Jose", reg: 14, disc: 12 },
      { route: "guiguinto-bulakan", from: "Matungao", to: "Bagumbayan / San Jose", reg: 14, disc: 12 }
    ];

    for (const tc of testCases) {
      const fare = getFare(DEFAULT_FARE_MATRIX, tc.route, tc.from, tc.to);
      expect(fare, `${tc.route}: ${tc.from} -> ${tc.to}`).toEqual({
        regular: tc.reg,
        discounted: tc.disc
      });
    }
  });

  it("multiplies fares cleanly for 1 to 5 passengers", () => {
    const fare = getFare(DEFAULT_FARE_MATRIX, "bulakan-malolos", "San Jose", "Sto. Rosario / San Juan");
    expect(getMultipliedFare(fare, 3)).toEqual({ regular: 78, discounted: 66 });
    expect(getMultipliedFare(fare, 5)).toEqual({ regular: 130, discounted: 110 });
  });

  it("fixes Guiguinto -> Bulakan physical station sequence and Malolos -> Bulakan San Juan stop", () => {
    const guiguintoRev = getRouteByLineDirection(DEFAULT_FARE_MATRIX, "guiguinto", true);
    expect(guiguintoRev.stations.map((s) => s.name)).toEqual([
      "Guiguinto",
      "Tuktukan Cruz",
      "Matungao",
      "Bagumbayan / San Jose"
    ]);

    const malolosRev = getRouteByLineDirection(DEFAULT_FARE_MATRIX, "malolos", true);
    const sanJuan = getStationMeta(malolosRev, "San Juan");
    const sanJose = getStationMeta(malolosRev, "Bagumbayan / San Jose");
    expect(sanJuan.code).toBe("SJU");
    expect(sanJose.code).toBe("SJ");
    expect(sanJuan.code).not.toBe(sanJose.code);
  });

  it("filters same-stop and backward edge cells in directional mode while keeping them verbatim in full matrix", () => {
    const balagtasFwd = getRouteById(DEFAULT_FARE_MATRIX, "bulakan-balagtas");
    // Verbatim matrix retains Panginay -> Matungao and Panginay -> Panginay
    expect(getFare(DEFAULT_FARE_MATRIX, "bulakan-balagtas", "Panginay", "Matungao")).toEqual({
      regular: 14,
      discounted: 12
    });

    // Directional lookup exposes ONLY Wawa ahead of Panginay
    const directionalDrops = getValidDropOffStops(balagtasFwd, "Panginay", {
      directionalOnly: true
    });
    expect(directionalDrops.map((s) => s.name)).toEqual(["Wawa"]);

    // Non-directional matrix listing exposes all verbatim entries
    const allMatrixDrops = getValidDropOffStops(balagtasFwd, "Panginay", {
      directionalOnly: false
    });
    expect(allMatrixDrops.map((s) => s.name)).toEqual(["Matungao", "Panginay", "Wawa"]);

    // Every corridor/direction must yield priced boarding stops and forward drop-offs
    for (const route of DEFAULT_FARE_MATRIX.routes) {
      const boardings = getBoardingStops(route);
      expect(boardings.length).toBeGreaterThan(0);
      for (const origin of boardings) {
        const drops = getValidDropOffStops(route, origin.name, { directionalOnly: true });
        for (const drop of drops) {
          expect(drop.name).not.toBe(origin.name);
          expect(getFare(DEFAULT_FARE_MATRIX, route.routeId, origin.name, drop.name)).not.toBeNull();
        }
      }
    }
  });

  it("supports editing, adding, removing, validating, and diffing custom fare matrix entries", () => {
    let draft = cloneDefaultFareMatrix();
    draft = upsertFareEntry(draft, "bulakan-malolos", "San Jose", "Matimbo", {
      regular: 20,
      discounted: 17
    });
    draft = upsertFareEntry(draft, "bulakan-malolos", "San Jose", "New Crossing", {
      regular: 30,
      discounted: 25
    });
    draft = removeFareEntry(draft, "bulakan-malolos", "Atlag", "Atlag");

    const diff = computeFareMatrixDiff(DEFAULT_FARE_MATRIX, draft);
    expect(diff).toHaveLength(3);
    expect(diff.map((d) => d.kind).sort()).toEqual(["added", "modified", "removed"]);

    const validation = validateFareMatrixConfig(draft);
    expect(validation.valid).toBe(true);

    // Discount > regular raises a warning, non-positive fare raises an error
    const badDraft = upsertFareEntry(draft, "bulakan-malolos", "San Jose", "Matimbo", {
      regular: 12,
      discounted: 15
    });
    expect(validateFareMatrixConfig(badDraft).warnings.length).toBeGreaterThan(0);

    const invalidDraft = upsertFareEntry(draft, "bulakan-malolos", "San Jose", "Matimbo", {
      regular: 0,
      discounted: 12
    });
    expect(validateFareMatrixConfig(invalidDraft).valid).toBe(false);
  });
});
