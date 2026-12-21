import type {
  PlayerStats,
  StaffBasis,
  StaffEntry,
  StopLog,
  TripRecord,
  TripSummaryStats
} from "./tripTypes";

export const MIN_RATE_DURATION_MS = 3 * 60 * 1000; // 3 minutes minimum for observed hourly rate

export function parseRequiredNonNegativeInt(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : null;
}

export function parseOptionalNonNegativeInt(value: unknown): number | null {
  return parseRequiredNonNegativeInt(value);
}

export function normalizeStaff(staff: unknown): StaffEntry[] {
  if (!Array.isArray(staff)) return [];
  return staff
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) &&
        typeof item === "object" &&
        (item.type === "conductor" || item.type === "barker")
    )
    .map((item) => {
      const basis: StaffBasis =
        item.basis === "per-trip" || item.basis === "per-term" || item.basis === "custom"
          ? item.basis
          : "per-trip";
      return {
        type: item.type as "conductor" | "barker",
        payment: parseRequiredNonNegativeInt(item.payment) ?? 0,
        basis,
        note: typeof item.note === "string" ? item.note.slice(0, 240) : "",
        alreadyDeducted: item.alreadyDeducted === true
      };
    });
}

export function normalizeStopLogs(stopLogs: unknown): StopLog[] {
  if (!Array.isArray(stopLogs)) return [];
  const seen = new Set<string>();
  const result: StopLog[] = [];

  for (const raw of stopLogs) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Record<string, unknown>;
    if (typeof item.name !== "string" || !item.name.trim()) continue;
    const name = item.name.trim().slice(0, 100);
    const reachedAt = Number(item.reachedAt);
    if (!Number.isFinite(reachedAt) || seen.has(name)) continue;
    seen.add(name);
    result.push({
      name,
      label:
        typeof item.label === "string" && item.label.trim()
          ? item.label.trim().slice(0, 100)
          : name,
      code: typeof item.code === "string" ? item.code.trim().slice(0, 8) : "",
      reachedAt,
      passengerLoad: parseOptionalNonNegativeInt(item.passengerLoad)
    });
  }

  return result;
}

export function normalizeTripRecord(
  record: Record<string, unknown> | null | undefined,
  index = 0
): TripRecord | null {
  if (!record || typeof record !== "object") return null;

  const isActive = record.status === "active";
  const startedAt = Number(record.startedAt);
  const endedAt = isActive ? null : Number(record.endedAt);
  const startingCash = parseRequiredNonNegativeInt(record.startingCash);
  const startingCoins = parseRequiredNonNegativeInt(record.startingCoins);

  if (!Number.isFinite(startedAt) || startingCash === null || startingCoins === null) {
    return null;
  }
  if (!isActive && !Number.isFinite(endedAt)) {
    return null;
  }

  const endingCash = isActive ? null : parseRequiredNonNegativeInt(record.endingCash);
  const endingCoins = isActive ? null : parseRequiredNonNegativeInt(record.endingCoins);
  if (!isActive && (endingCash === null || endingCoins === null)) {
    return null;
  }

  const staff = normalizeStaff(record.staff);
  const walletChange = endingCash === null ? null : endingCash - startingCash;
  const coinDelta = endingCoins === null ? null : endingCoins - startingCoins;
  const staffExpenses = staff.reduce((sum, item) => sum + item.payment, 0);
  const unreflectedExpenses = staff
    .filter((item) => !item.alreadyDeducted)
    .reduce((sum, item) => sum + item.payment, 0);

  const startExp = parseOptionalNonNegativeInt(record.startingExp ?? record.expStart);
  const endExp = parseOptionalNonNegativeInt(record.endingExp ?? record.expEnd);
  const startRep = parseOptionalNonNegativeInt(record.startingReputation ?? record.reputationStart);
  const endRep = parseOptionalNonNegativeInt(record.endingReputation ?? record.reputationEnd);

  const tripType =
    record.tripType === "full" || record.tripType === "custom" ? record.tripType : null;
  const vehicleCapacity = parseOptionalNonNegativeInt(record.vehicleCapacity) ?? 18;
  const sabitCount =
    tripType === "full"
      ? Math.min(3, Math.max(0, Math.round(Number(record.sabitCount) || 0)))
      : 0;
  const basePassengerLoad =
    tripType === "full"
      ? parseRequiredNonNegativeInt(record.basePassengerLoad ?? record.vehicleCapacity)
      : null;

  const customStartLoad = parseOptionalNonNegativeInt(record.passengerLoad);
  const passengerLoad =
    tripType === "full"
      ? basePassengerLoad === null
        ? null
        : basePassengerLoad + sabitCount
      : tripType === "custom" && customStartLoad !== null
        ? Math.min(vehicleCapacity, customStartLoad)
        : null;

  const customCurrentLoad = parseOptionalNonNegativeInt(
    record.currentPassengerLoad ?? record.endingPassengerLoad ?? passengerLoad
  );
  const currentPassengerLoad =
    tripType === "full"
      ? passengerLoad
      : tripType === "custom" && customCurrentLoad !== null
        ? Math.min(vehicleCapacity, customCurrentLoad)
        : null;

  const endingPassengerLoad = isActive ? null : currentPassengerLoad;
  const stopLogs = tripType === "custom" ? normalizeStopLogs(record.stopLogs) : [];

  const origin = typeof record.origin === "string" && record.origin.trim() ? record.origin.trim() : "Origin";
  const destination =
    typeof record.destination === "string" && record.destination.trim()
      ? record.destination.trim()
      : "Destination";

  const durationMs =
    endedAt === null
      ? null
      : Math.max(1000, Number(record.durationMs) || Math.max(1000, endedAt - startedAt));

  return {
    id:
      typeof record.id === "string" && record.id.trim()
        ? record.id.trim()
        : `migrated_${startedAt}_${index}`,
    status: isActive ? "active" : "completed",
    vehicleId:
      typeof record.vehicleId === "string" && record.vehicleId.trim()
        ? record.vehicleId.trim()
        : "sarao-custombuilt-m2",
    vehicleName:
      typeof record.vehicleName === "string" && record.vehicleName.trim()
        ? record.vehicleName.trim()
        : "Sarao Custombuilt Model 2",
    vehicleCapacity,
    routeId:
      typeof record.routeId === "string" && record.routeId.trim()
        ? record.routeId.trim()
        : "malolos",
    direction: record.direction === "reverse" ? "reverse" : "forward",
    origin,
    destination,
    originStop:
      typeof record.originStop === "string" && record.originStop.trim()
        ? record.originStop.trim()
        : origin,
    destinationStop:
      typeof record.destinationStop === "string" && record.destinationStop.trim()
        ? record.destinationStop.trim()
        : destination,
    tripType,
    basePassengerLoad,
    sabitCount,
    passengerLoad,
    currentPassengerLoad,
    endingPassengerLoad,
    stopLogs,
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
    startingReputation: startRep,
    endingReputation: startRep === null ? null : endRep,
    reputationDelta: startRep === null || endRep === null ? null : endRep - startRep,
    staff,
    staffExpenses,
    unreflectedExpenses,
    adjustedNet: walletChange === null ? null : walletChange - unreflectedExpenses,
    startedAt,
    endedAt,
    durationMs
  };
}

export function calculateTripSummary(trips: TripRecord[]): TripSummaryStats {
  const completed = trips.filter((t) => t.status === "completed");
  const totalTrips = completed.length;

  let totalCash = 0;
  let netCoins = 0;
  let totalStaffExpenses = 0;
  let conductorExpenses = 0;
  let barkerExpenses = 0;
  let unreflectedExpenses = 0;
  let adjustedNet = 0;
  let expChange = 0;
  let expTrackedCount = 0;
  let reputationChange = 0;
  let reputationTrackedCount = 0;
  let totalDurationMs = 0;
  let totalPassengersSum = 0;
  let passengerTrackedTrips = 0;
  let totalSabit = 0;
  let fullRouteTrips = 0;
  let customTrips = 0;

  const customStopCounts = new Map<string, { name: string; label: string; count: number }>();

  for (const trip of completed) {
    totalCash += trip.walletChange ?? trip.cashDelta ?? 0;
    netCoins += trip.coinDelta ?? 0;
    totalStaffExpenses += trip.staffExpenses ?? 0;
    unreflectedExpenses += trip.unreflectedExpenses ?? 0;
    adjustedNet += trip.adjustedNet ?? trip.walletChange ?? 0;

    for (const item of trip.staff) {
      if (item.type === "conductor") conductorExpenses += item.payment;
      if (item.type === "barker") barkerExpenses += item.payment;
    }

    if (trip.expDelta !== null && trip.expDelta !== undefined) {
      expChange += trip.expDelta;
      expTrackedCount += 1;
    }
    if (trip.reputationDelta !== null && trip.reputationDelta !== undefined) {
      reputationChange += trip.reputationDelta;
      reputationTrackedCount += 1;
    }

    totalDurationMs += trip.durationMs ?? 0;

    if (trip.tripType === "full") {
      fullRouteTrips += 1;
      totalSabit += trip.sabitCount || 0;
    } else if (trip.tripType === "custom") {
      customTrips += 1;
      for (const stop of trip.stopLogs) {
        const entry = customStopCounts.get(stop.name) ?? {
          name: stop.name,
          label: stop.label || stop.name,
          count: 0
        };
        entry.count += 1;
        customStopCounts.set(stop.name, entry);
      }
    }

    if (trip.passengerLoad !== null && trip.passengerLoad !== undefined) {
      totalPassengersSum += trip.passengerLoad;
      passengerTrackedTrips += 1;
    }
  }

  const avgCash = totalTrips > 0 ? Math.round(totalCash / totalTrips) : 0;
  const avgAdjustedNet = totalTrips > 0 ? Math.round(adjustedNet / totalTrips) : 0;
  const avgDurationMs = totalTrips > 0 ? Math.round(totalDurationMs / totalTrips) : 0;

  const hasEnoughDuration = totalDurationMs >= MIN_RATE_DURATION_MS;
  const totalDrivingHours = totalDurationMs / 3_600_000;
  const cashPerHour = hasEnoughDuration ? Math.round(totalCash / totalDrivingHours) : null;
  const adjustedNetPerHour = hasEnoughDuration ? Math.round(adjustedNet / totalDrivingHours) : null;

  const topCustomStop =
    Array.from(customStopCounts.values()).sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label)
    )[0] ?? null;

  return {
    totalTrips,
    totalCash,
    netCoins,
    totalStaffExpenses,
    conductorExpenses,
    barkerExpenses,
    unreflectedExpenses,
    adjustedNet,
    expChange: expTrackedCount > 0 ? expChange : null,
    expTrackedCount,
    reputationChange: reputationTrackedCount > 0 ? reputationChange : null,
    reputationTrackedCount,
    totalDurationMs,
    avgDurationMs,
    avgCash,
    avgAdjustedNet,
    cashPerHour,
    adjustedNetPerHour,
    insufficientDurationForRate: totalTrips > 0 && !hasEnoughDuration,
    topCustomStop,
    totalPassengers: passengerTrackedTrips > 0 ? totalPassengersSum : null,
    passengerTrackedTrips,
    totalSabit,
    fullRouteTrips,
    customTrips
  };
}

export function reconcilePlayerStatsFromTrips(
  trips: TripRecord[],
  currentStats: PlayerStats
): PlayerStats {
  if (currentStats.source && currentStats.source !== "trip") {
    return currentStats;
  }

  const completed = [...trips]
    .filter((t) => t.status === "completed")
    .sort((a, b) => (b.endedAt ?? b.startedAt) - (a.endedAt ?? a.startedAt));

  const latest = completed[0];
  if (!latest) {
    return {
      cash: null,
      coins: null,
      exp: null,
      reputation: null,
      updatedAt: null,
      source: null
    };
  }

  const latestExp = completed.find((t) => t.endingExp !== null && t.endingExp !== undefined);
  const latestRep = completed.find(
    (t) => t.endingReputation !== null && t.endingReputation !== undefined
  );

  return {
    cash: latest.endingCash,
    coins: latest.endingCoins,
    exp: latestExp?.endingExp ?? null,
    reputation: latestRep?.endingReputation ?? null,
    updatedAt: latest.endedAt ?? latest.startedAt,
    source: "trip"
  };
}

export function isSemanticDuplicate(a: TripRecord, b: TripRecord): boolean {
  if (a.id === b.id) return true;
  const startDiff = Math.abs(a.startedAt - b.startedAt);
  const endDiff = Math.abs((a.endedAt ?? 0) - (b.endedAt ?? 0));
  return (
    startDiff <= 5000 &&
    endDiff <= 5000 &&
    a.routeId === b.routeId &&
    a.direction === b.direction &&
    a.startingCash === b.startingCash &&
    a.endingCash === b.endingCash &&
    a.startingCoins === b.startingCoins &&
    a.endingCoins === b.endingCoins
  );
}

export interface DuplicateAnalysis {
  exactIdDuplicates: TripRecord[];
  semanticDuplicates: TripRecord[];
  uniqueIncoming: TripRecord[];
}

export function detectImportDuplicates(
  existingTrips: TripRecord[],
  incomingTrips: TripRecord[]
): DuplicateAnalysis {
  const existingById = new Set(existingTrips.map((t) => t.id));
  const exactIdDuplicates: TripRecord[] = [];
  const semanticDuplicates: TripRecord[] = [];
  const uniqueIncoming: TripRecord[] = [];

  for (const incoming of incomingTrips) {
    if (existingById.has(incoming.id)) {
      exactIdDuplicates.push(incoming);
      continue;
    }
    if (existingTrips.some((existing) => isSemanticDuplicate(existing, incoming))) {
      semanticDuplicates.push(incoming);
      continue;
    }
    if (uniqueIncoming.some((seen) => isSemanticDuplicate(seen, incoming))) {
      semanticDuplicates.push(incoming);
      continue;
    }
    uniqueIncoming.push(incoming);
  }

  return { exactIdDuplicates, semanticDuplicates, uniqueIncoming };
}

export function formatDuration(ms: number | null | undefined): string {
  const safeMs = Math.max(0, Number(ms) || 0);
  const totalSec = Math.floor(safeMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
  }
  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

export function formatShortDuration(ms: number | null | undefined): string {
  const safeMs = Math.max(0, Number(ms) || 0);
  const totalMin = Math.round(safeMs / 60_000);
  const hours = Math.floor(totalMin / 60);
  const minutes = totalMin % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (totalMin === 0 && safeMs > 0) return `${Math.max(1, Math.round(safeMs / 1000))}s`;
  return `${minutes}m`;
}

export function formatTime(epochMs: number | null | undefined): string {
  if (!epochMs) return "—";
  const d = new Date(epochMs);
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${ampm}`;
}

export function formatDateShort(epochMs: number | null | undefined): string {
  if (!epochMs) return "—";
  return new Date(epochMs).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return `₱${Math.round(value).toLocaleString()}`;
}

export function formatSignedCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const rounded = Math.round(value);
  return `${rounded >= 0 ? "+" : "−"}₱${Math.abs(rounded).toLocaleString()}`;
}

export function formatSignedNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const rounded = Math.round(value);
  return `${rounded >= 0 ? "+" : "−"}${Math.abs(rounded).toLocaleString()}`;
}
