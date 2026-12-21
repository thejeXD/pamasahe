import type { z } from "zod";

export const LS_KEYS = {
  // V2 structured lightweight keys
  FARE_PREFS: "pamasahe:v2:fare-prefs",
  SETTINGS: "pamasahe:v2:settings",
  SHORTCUTS: "pamasahe:v2:shortcuts",
  LEGAL: "pamasahe:v2:legal",
  MIGRATION: "pamasahe:v2:migration",

  // Legacy keys (preserved read-only for zero-data-loss migration & backwards compat)
  LEGACY_TRIPS_V5: "pamasahe_trips_data_v5",
  LEGACY_TRIPS_FALLBACKS: [
    "pamasahe_trips_data_v4",
    "pamasahe_trips_data_v3",
    "pamasahe_trips_data_v2",
    "pamasahe_trips_data_v1"
  ],
  LEGACY_BOARD_V3: "pamasahe_transit_board_v3",
  LEGACY_BOARD_V2: "pamasahe_transit_board_v2",
  LEGACY_NOTICE_ACK: "pamasahe_notice_acknowledged",
  LEGACY_NOTICE_VERSION: "pamasahe_notice_version",
  LEGACY_TRIPS_PRIVACY_ACK: "pamasahe_trips_privacy_acknowledged"
} as const;

export function safeGetRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSetRaw(key: string, value: string): { ok: boolean; error?: unknown } {
  try {
    window.localStorage.setItem(key, value);
    return { ok: true };
  } catch (error) {
    return { ok: false, error };
  }
}

export function safeRemoveRaw(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

export function readValidatedStorage<T>(
  key: string,
  schema: z.ZodType<T>,
  fallback: T
): T {
  const raw = safeGetRaw(key);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    const result = schema.safeParse(parsed);
    return result.success ? result.data : fallback;
  } catch {
    return fallback;
  }
}

export function writeJsonStorage(key: string, value: unknown): { ok: boolean; error?: unknown } {
  try {
    const serialized = JSON.stringify(value);
    return safeSetRaw(key, serialized);
  } catch (error) {
    return { ok: false, error };
  }
}
