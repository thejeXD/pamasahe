import { z } from "zod";
import { FareMatrixConfigSchema } from "./fareMatrix.schema";
import { PlayerStatsSchema, StatSnapshotSchema, TripRecordSchema } from "./trip.schema";

export const BACKUP_SCHEMA_VERSION = 6;
export const BACKUP_APP_ID = "pamasahe";

export const V2BackupEnvelopeSchema = z.object({
  app: z.literal(BACKUP_APP_ID),
  schemaVersion: z.literal(BACKUP_SCHEMA_VERSION),
  exportedAt: z.string(),
  selectedVehicle: z.object({
    id: z.string().min(1),
    name: z.string().optional(),
    capacity: z.number().optional()
  }),
  playerStats: PlayerStatsSchema,
  statSnapshots: z.array(StatSnapshotSchema).default([]),
  activeTrip: TripRecordSchema.nullable(),
  trips: z.array(TripRecordSchema),
  fareMatrix: FareMatrixConfigSchema.nullable().optional(),
  preferences: z
    .object({
      fareGuide: z
        .object({
          lineKey: z.string().optional(),
          isReverse: z.boolean().optional(),
          fareMode: z.enum(["quick", "from-stop", "all"]).optional(),
          passengerCount: z.number().int().min(1).max(5).optional()
        })
        .optional(),
      settings: z.record(z.string(), z.unknown()).optional(),
      shortcuts: z.record(z.string(), z.string()).optional()
    })
    .optional()
});

export type V2BackupEnvelope = z.infer<typeof V2BackupEnvelopeSchema>;

/**
 * Loose structural probe used before running v1->v6 migration on incoming JSON backups.
 */
export const AnyBackupEnvelopeProbeSchema = z
  .object({
    app: z.string().optional(),
    schemaVersion: z.coerce.number().optional(),
    version: z.coerce.number().optional(),
    exportedAt: z.string().optional(),
    trips: z.array(z.unknown()).optional(),
    activeTrip: z.unknown().optional(),
    playerStats: z.unknown().optional(),
    statSnapshots: z.array(z.unknown()).optional(),
    currentWallet: z.unknown().optional(),
    selectedVehicle: z.unknown().optional(),
    selectedVehicleId: z.string().optional(),
    fareMatrix: z.unknown().optional(),
    preferences: z.record(z.string(), z.unknown()).optional()
  })
  .passthrough();
