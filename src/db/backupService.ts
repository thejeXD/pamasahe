import type { FareMatrixConfig } from "@/domain/routes/routeTypes";
import {
  detectImportDuplicates,
  normalizeTripRecord,
  type DuplicateAnalysis
} from "@/domain/trips/tripMath";
import type { PlayerStats, StatSnapshot, TripRecord } from "@/domain/trips/tripTypes";
import { getJeepById } from "@/domain/vehicles/jeeps";
import {
  AnyBackupEnvelopeProbeSchema,
  BACKUP_APP_ID,
  BACKUP_SCHEMA_VERSION,
  type V2BackupEnvelope
} from "@/schemas/backup.schema";
import { FareMatrixConfigSchema } from "@/schemas/fareMatrix.schema";
import { StatSnapshotSchema } from "@/schemas/trip.schema";
import { migrateLegacyTripsObject } from "./legacyMigrator";

export interface ParsedBackupPreview {
  ok: true;
  filename: string;
  sourceVersion: number;
  currentVersion: number;
  exportedAt: string | null;
  selectedVehicleId: string;
  playerStats: PlayerStats;
  statSnapshots: StatSnapshot[];
  activeTrip: TripRecord | null;
  trips: TripRecord[];
  fareMatrix: FareMatrixConfig | null;
  preferences: {
    fareGuide?: {
      lineKey?: string;
      isReverse?: boolean;
      fareMode?: "quick" | "from-stop" | "all";
      passengerCount?: number;
    };
    settings?: Record<string, unknown>;
    shortcuts?: Record<string, string>;
  };
  invalidRecordsCount: number;
  duplicates: DuplicateAnalysis;
}

export interface ParsedBackupError {
  ok: false;
  error: string;
}

export type BackupParseResult = ParsedBackupPreview | ParsedBackupError;

export function buildV2BackupEnvelope(params: {
  selectedVehicleId: string;
  playerStats: PlayerStats;
  statSnapshots: StatSnapshot[];
  activeTrip: TripRecord | null;
  trips: TripRecord[];
  fareMatrix: FareMatrixConfig | null;
  preferences?: V2BackupEnvelope["preferences"];
}): V2BackupEnvelope {
  const jeep = getJeepById(params.selectedVehicleId);
  return {
    app: BACKUP_APP_ID,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    selectedVehicle: {
      id: jeep.id,
      name: jeep.name,
      capacity: jeep.capacity
    },
    playerStats: params.playerStats,
    statSnapshots: params.statSnapshots,
    activeTrip: params.activeTrip,
    trips: params.trips,
    fareMatrix: params.fareMatrix,
    preferences: params.preferences
  };
}

export function parseAndPreviewBackup(
  text: string,
  filename: string,
  existingTrips: TripRecord[]
): BackupParseResult {
  let rawParsed: unknown;
  try {
    rawParsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "This file is not valid JSON and could not be read." };
  }

  const probe = AnyBackupEnvelopeProbeSchema.safeParse(rawParsed);
  if (!probe.success) {
    return { ok: false, error: "This file does not match a valid PAMASAHE backup structure." };
  }

  const data = probe.data;
  const appLower = typeof data.app === "string" ? data.app.toLowerCase() : "";
  const isLegacyAccepted = Array.isArray(data.trips) && (appLower === "pamasahe" || Boolean(data.version));

  if (appLower !== BACKUP_APP_ID && !isLegacyAccepted) {
    return { ok: false, error: "This is not a PAMASAHE backup file." };
  }

  const sourceVersion = Number(data.schemaVersion ?? data.version ?? 1);
  if (!Number.isFinite(sourceVersion) || sourceVersion < 1) {
    return { ok: false, error: "Backup schema version is invalid." };
  }
  if (sourceVersion > BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Backup schema v${sourceVersion} is newer than this version of PAMASAHE supports (v${BACKUP_SCHEMA_VERSION}).`
    };
  }

  try {
    const migrated = migrateLegacyTripsObject(data as Record<string, unknown>, sourceVersion);

    let fareMatrix: FareMatrixConfig | null = null;
    if (data.fareMatrix) {
      const matrixParsed = FareMatrixConfigSchema.safeParse(data.fareMatrix);
      if (matrixParsed.success) {
        fareMatrix = matrixParsed.data;
      }
    }

    const statSnapshots: StatSnapshot[] = [];
    if (Array.isArray(data.statSnapshots)) {
      for (const item of data.statSnapshots) {
        const res = StatSnapshotSchema.safeParse(item);
        if (res.success) statSnapshots.push(res.data);
      }
    }

    const duplicates = detectImportDuplicates(existingTrips, migrated.trips);

    return {
      ok: true,
      filename,
      sourceVersion,
      currentVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: typeof data.exportedAt === "string" ? data.exportedAt : null,
      selectedVehicleId: migrated.selectedVehicleId,
      playerStats: migrated.playerStats,
      statSnapshots,
      activeTrip: migrated.activeTrip,
      trips: migrated.trips,
      fareMatrix,
      preferences: (data.preferences as ParsedBackupPreview["preferences"]) ?? {},
      invalidRecordsCount: migrated.invalidRecords.length,
      duplicates
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Some backup records could not be validated."
    };
  }
}

export function mergeBackupData(params: {
  existingTrips: TripRecord[];
  existingPlayerStats: PlayerStats;
  existingSnapshots: StatSnapshot[];
  existingActiveTrip: TripRecord | null;
  existingVehicleId: string;
  incoming: ParsedBackupPreview;
  keepExistingVehicle?: boolean;
}): {
  trips: TripRecord[];
  playerStats: PlayerStats;
  statSnapshots: StatSnapshot[];
  activeTrip: TripRecord | null;
  selectedVehicleId: string;
  addedCount: number;
  skippedDuplicates: number;
} {
  const dedupe = detectImportDuplicates(params.existingTrips, params.incoming.trips);
  const mergedTrips = [...params.existingTrips, ...dedupe.uniqueIncoming].sort(
    (a, b) => b.startedAt - a.startedAt
  );

  // Merge statSnapshots uniquely by id
  const snapMap = new Map<string, StatSnapshot>();
  for (const s of params.existingSnapshots) snapMap.set(s.id, s);
  for (const s of params.incoming.statSnapshots) {
    if (!snapMap.has(s.id)) snapMap.set(s.id, s);
  }
  const mergedSnapshots = Array.from(snapMap.values()).sort((a, b) => a.recordedAt - b.recordedAt);

  // Pick newest playerStats by updatedAt
  const statsCandidates = [params.existingPlayerStats, params.incoming.playerStats].filter(
    (s) => s.updatedAt !== null
  );
  statsCandidates.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  const mergedStats = statsCandidates[0] ?? params.existingPlayerStats;

  // Never silently clobber an active trip in progress; adopt incoming only if none active
  const activeTrip = params.existingActiveTrip ?? params.incoming.activeTrip;

  return {
    trips: mergedTrips,
    playerStats: mergedStats,
    statSnapshots: mergedSnapshots,
    activeTrip,
    selectedVehicleId: params.keepExistingVehicle
      ? params.existingVehicleId
      : params.incoming.selectedVehicleId || params.existingVehicleId,
    addedCount: dedupe.uniqueIncoming.length,
    skippedDuplicates: dedupe.exactIdDuplicates.length + dedupe.semanticDuplicates.length
  };
}

/**
 * Real partial JSON salvage for damaged localStorage payloads.
 * Unlike v4's recover() which blindly re-ran JSON.parse() on broken text,
 * this attempts: (1) direct parse + salvage valid trip entries, OR (2) balanced-brace
 * object scanning inside a truncated JSON string to rescue intact TripRecord objects.
 */
export function attemptCorruptPayloadSalvage(raw: string): {
  ok: boolean;
  trips: TripRecord[];
  method: "strict" | "partial-scan" | "failed";
  error?: string;
} {
  if (!raw || !raw.trim()) {
    return { ok: false, trips: [], method: "failed", error: "No raw data available to salvage." };
  }

  // Attempt 1: Valid JSON with partial schema corruption
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const migrated = migrateLegacyTripsObject(parsed);
    if (migrated.trips.length > 0) {
      return { ok: true, trips: migrated.trips, method: "strict" };
    }
  } catch {
    // Fall through to partial object scanner
  }

  // Attempt 2: Scan for intact JSON trip objects inside a truncated/damaged payload
  const salvaged: TripRecord[] = [];
  const seenIds = new Set<string>();
  const marker = /"startedAt"\s*:\s*\d+/g;
  let match: RegExpExecArray | null;

  while ((match = marker.exec(raw)) !== null) {
    // Walk backwards to nearest opening '{' at depth 0
    let startIdx = -1;
    let depth = 0;
    for (let i = match.index; i >= 0; i--) {
      if (raw[i] === "}") depth++;
      else if (raw[i] === "{") {
        if (depth === 0) {
          startIdx = i;
          break;
        }
        depth--;
      }
    }
    if (startIdx === -1) continue;

    // Walk forward to matching '}'
    let endIdx = -1;
    depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = startIdx; i < raw.length; i++) {
      const ch = raw[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === "\\" && inString) {
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        continue;
      }
      if (inString) continue;
      if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          endIdx = i;
          break;
        }
      }
    }
    if (endIdx === -1) continue;

    try {
      const obj = JSON.parse(raw.slice(startIdx, endIdx + 1)) as Record<string, unknown>;
      const normalized = normalizeTripRecord(obj, salvaged.length);
      if (normalized && normalized.status === "completed" && !seenIds.has(normalized.id)) {
        seenIds.add(normalized.id);
        salvaged.push(normalized);
      }
    } catch {
      // skip malformed fragment
    }
  }

  if (salvaged.length > 0) {
    salvaged.sort((a, b) => b.startedAt - a.startedAt);
    return { ok: true, trips: salvaged, method: "partial-scan" };
  }

  return {
    ok: false,
    trips: [],
    method: "failed",
    error: "Could not automatically salvage trip records. Download the raw backup before resetting."
  };
}

export function triggerJsonDownload(filename: string, data: unknown): void {
  const jsonStr = typeof data === "string" ? data : JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
