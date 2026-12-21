import type { TripFilterCriteria, TripRecord } from "./tripTypes";

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
const SESSION_GAP_MS = 2 * HOUR_MS;
const SESSION_RECENCY_LIMIT_MS = 6 * HOUR_MS;

export function filterTrips(
  trips: TripRecord[],
  criteria: TripFilterCriteria,
  now = Date.now()
): TripRecord[] {
  // Always work on a descending chronological copy by startedAt
  let list = [...trips]
    .filter((t) => t.status === "completed")
    .sort((a, b) => b.startedAt - a.startedAt);

  const todayMidnight = new Date(now);
  todayMidnight.setHours(0, 0, 0, 0);
  const todayStart = todayMidnight.getTime();

  switch (criteria.timePreset) {
    case "today":
      list = list.filter((t) => t.startedAt >= todayStart);
      break;
    case "1h":
      list = list.filter((t) => t.startedAt >= now - HOUR_MS);
      break;
    case "3h":
      list = list.filter((t) => t.startedAt >= now - 3 * HOUR_MS);
      break;
    case "24h":
      list = list.filter((t) => t.startedAt >= now - DAY_MS);
      break;
    case "7d":
      list = list.filter((t) => t.startedAt >= now - 7 * DAY_MS);
      break;
    case "30d":
      list = list.filter((t) => t.startedAt >= now - 30 * DAY_MS);
      break;
    case "session": {
      if (list.length > 0) {
        const latestEnd = list[0].endedAt ?? list[0].startedAt;
        // If most recent trip was > 6 hours ago, active session is empty rather than showing stale weeks-old trips
        if (now - latestEnd > SESSION_RECENCY_LIMIT_MS) {
          list = [];
        } else {
          const sessionTrips: TripRecord[] = [];
          for (let i = 0; i < list.length; i++) {
            sessionTrips.push(list[i]);
            if (i < list.length - 1) {
              const prevEnd = list[i + 1].endedAt ?? list[i + 1].startedAt;
              const gap = list[i].startedAt - prevEnd;
              if (gap > SESSION_GAP_MS) break;
            }
          }
          list = sessionTrips;
        }
      }
      break;
    }
    case "custom": {
      if (criteria.customRange) {
        const { from, to } = criteria.customRange;
        list = list.filter((t) => t.startedAt >= from && t.startedAt <= to);
      }
      break;
    }
    case "all":
    default:
      break;
  }

  if (criteria.routeId && criteria.routeId !== "all") {
    list = list.filter((t) => t.routeId === criteria.routeId);
  }

  if (criteria.direction && criteria.direction !== "all") {
    list = list.filter((t) => t.direction === criteria.direction);
  }

  if (criteria.vehicleId && criteria.vehicleId !== "all") {
    list = list.filter((t) => t.vehicleId === criteria.vehicleId);
  }

  if (criteria.tripType && criteria.tripType !== "all") {
    list = list.filter((t) => t.tripType === criteria.tripType);
  }

  return list;
}

export function getTimePresetLabel(preset: TripFilterCriteria["timePreset"]): string {
  switch (preset) {
    case "today":
      return "TODAY";
    case "session":
      return "ACTIVE SESSION";
    case "1h":
      return "LAST 1 HOUR";
    case "3h":
      return "LAST 3 HOURS";
    case "24h":
      return "LAST 24 HOURS";
    case "7d":
      return "LAST 7 DAYS";
    case "30d":
      return "LAST 30 DAYS";
    case "custom":
      return "CUSTOM RANGE";
    case "all":
    default:
      return "ALL TIME";
  }
}
