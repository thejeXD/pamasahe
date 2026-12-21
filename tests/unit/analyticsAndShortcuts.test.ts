import { describe, expect, it } from "vitest";
import { buildAnalyticsReport } from "@/domain/analytics/analyticsEngine";
import { createDefaultShortcutBindings } from "@/domain/shortcuts/defaultShortcuts";
import {
  detectShortcutConflicts,
  eventToShortcutCombo,
  isEditableEventTarget,
  isReservedBrowserCombo
} from "@/domain/shortcuts/shortcutEngine";
import { normalizeTripRecord } from "@/domain/trips/tripMath";

describe("Analytics Engine (Zero Fabricated Metrics)", () => {
  const now = new Date("2026-12-21T15:00:00Z").getTime();

  const trip1 = normalizeTripRecord({
    id: "t-1",
    vehicleId: "sarao-custombuilt-m2",
    vehicleName: "Sarao Custombuilt Model 2",
    vehicleCapacity: 18,
    routeId: "malolos",
    direction: "forward",
    origin: "San Jose",
    destination: "Malolos",
    tripType: "full",
    basePassengerLoad: 18,
    sabitCount: 2,
    startingCash: 10000,
    endingCash: 10500,
    startingCoins: 100,
    endingCoins: 110,
    startingExp: 500,
    endingExp: 620,
    startingReputation: 50,
    endingReputation: 55,
    staff: [{ type: "conductor", payment: 100, basis: "per-trip", alreadyDeducted: false }],
    startedAt: now - 3 * 3_600_000,
    endedAt: now - 2.5 * 3_600_000,
    durationMs: 1_800_000,
    status: "completed"
  })!;

  const trip2 = normalizeTripRecord({
    id: "t-2",
    vehicleId: "df-devera-long",
    vehicleName: "DF Devera Long Model",
    vehicleCapacity: 32,
    routeId: "balagtas",
    direction: "reverse",
    origin: "Wawa",
    destination: "San Jose",
    tripType: "custom",
    passengerLoad: 24,
    currentPassengerLoad: 10,
    stopLogs: [
      { name: "Panginay", label: "Panginay", code: "PG", reachedAt: now - 2 * 3_600_000, passengerLoad: 18 }
    ],
    startingCash: 10500,
    endingCash: 11200,
    startingCoins: 110,
    endingCoins: 115,
    staff: [{ type: "barker", payment: 50, basis: "per-trip", alreadyDeducted: true }],
    startedAt: now - 2.2 * 3_600_000,
    endedAt: now - 1.7 * 3_600_000,
    durationMs: 1_800_000,
    status: "completed"
  })!;

  const prevPeriodTrip = normalizeTripRecord({
    id: "t-prev",
    vehicleId: "sarao-custombuilt-m2",
    vehicleName: "Sarao Custombuilt Model 2",
    vehicleCapacity: 18,
    routeId: "malolos",
    direction: "forward",
    origin: "San Jose",
    destination: "Malolos",
    tripType: "full",
    basePassengerLoad: 18,
    sabitCount: 0,
    startingCash: 9000,
    endingCash: 9400,
    startingCoins: 90,
    endingCoins: 95,
    staff: [],
    startedAt: now - 9 * 86_400_000,
    endedAt: now - 9 * 86_400_000 + 1_200_000,
    durationMs: 1_200_000,
    status: "completed"
  })!;

  it("aggregates earnings, expenses, routes, vehicles, stops, progression, and period comparison purely from stored trips", () => {
    const report = buildAnalyticsReport(
      [trip1, trip2, prevPeriodTrip],
      [],
      {
        rangePreset: "7d",
        routeId: "all",
        direction: "all",
        vehicleId: "all",
        tripType: "all",
        comparePrevious: true
      },
      now
    );

    expect(report.summary.totalTrips).toBe(2);
    expect(report.summary.totalCash).toBe(1200);
    expect(report.summary.totalStaffExpenses).toBe(150);
    expect(report.summary.adjustedNet).toBe(1100); // barker was alreadyDeducted
    expect(report.summary.cashPerHour).toBe(1200); // 1200 over 1.0 hour exact
    expect(report.summary.totalSabit).toBe(2);

    // Period comparison compares against prevPeriodTrip (₱400 in previous 7 days)
    expect(report.comparison?.totalCash.previous).toBe(400);
    expect(report.comparison?.totalCash.delta).toBe(800);
    expect(report.comparison?.totalCash.percentChange).toBe(200);

    // Only trip1 had EXP/Rep tracked — must NOT fabricate a point for trip2
    expect(report.expProgression).toHaveLength(1);
    expect(report.expProgression[0].value).toBe(620);
    expect(report.reputationProgression).toHaveLength(1);

    expect(report.routePerformance).toHaveLength(2);
    expect(report.vehiclePerformance).toHaveLength(2);
    expect(report.stopActivity).toEqual([
      expect.objectContaining({ name: "Panginay", count: 1, avgOnboard: 18 })
    ]);
  });

  it("handles empty datasets cleanly with zero NaN or fabricated metrics", () => {
    const report = buildAnalyticsReport(
      [],
      [],
      {
        rangePreset: "7d",
        routeId: "all",
        direction: "all",
        vehicleId: "all",
        tripType: "all",
        comparePrevious: true
      },
      now
    );

    expect(report.summary.totalTrips).toBe(0);
    expect(report.summary.cashPerHour).toBeNull();
    expect(report.summary.expChange).toBeNull();
    expect(report.summary.totalPassengers).toBeNull();
    expect(report.timeSeries).toEqual([]);
  });
});

describe("Keyboard Shortcut Engine", () => {
  it("normalizes combos, blocks reserved browser hotkeys, detects conflicts, and protects editable inputs", () => {
    expect(
      eventToShortcutCombo({
        key: "r",
        code: "KeyR",
        ctrlKey: false,
        altKey: false,
        shiftKey: false,
        metaKey: false
      })
    ).toBe("R");

    expect(
      eventToShortcutCombo({
        key: "1",
        code: "Digit1",
        ctrlKey: false,
        altKey: true,
        shiftKey: false,
        metaKey: false
      })
    ).toBe("Alt+1");

    expect(isReservedBrowserCombo("Ctrl+R")).toBe(true);
    expect(isReservedBrowserCombo("F5")).toBe(true);
    expect(isReservedBrowserCombo("Alt+1")).toBe(false);

    const defaults = createDefaultShortcutBindings();
    expect(Object.keys(detectShortcutConflicts(defaults))).toHaveLength(0);

    const conflicting = { ...defaults, "route.balagtas": defaults["route.malolos"] };
    const conflicts = detectShortcutConflicts(conflicting);
    expect(conflicts["Alt+1"]).toEqual(["route.malolos", "route.balagtas"]);

    const input = document.createElement("input");
    const div = document.createElement("div");
    expect(isEditableEventTarget(input)).toBe(true);
    expect(isEditableEventTarget(div)).toBe(false);
  });
});
