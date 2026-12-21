import { z } from "zod";
import { SHORTCUT_DEFINITIONS } from "@/domain/shortcuts/defaultShortcuts";

export const FareGuidePrefsSchema = z.object({
  lineKey: z.string().min(1).default("malolos"),
  isReverse: z.boolean().default(false),
  boardingStop: z.string().nullable().default(null),
  fareMode: z.enum(["quick", "from-stop", "all"]).default("quick"),
  passengerCount: z.number().int().min(1).max(5).default(1)
});

export type FareGuidePrefs = z.infer<typeof FareGuidePrefsSchema>;

export const GeneralSettingsSchema = z.object({
  selectedVehicleId: z.string().min(1).default("sarao-custombuilt-m2"),
  hasCompletedVehicleSetup: z.boolean().default(false),
  defaultLandingSection: z.enum(["home", "fares", "trips"]).default("home"),
  hasCustomLandingSection: z.boolean().default(false),
  defaultFareMode: z.enum(["quick", "from-stop", "all"]).default("quick"),
  defaultPassengerCount: z.number().int().min(1).max(5).default(1),
  density: z.enum(["comfortable", "compact"]).default("comfortable"),
  showShortcutHints: z.boolean().default(true),
  confirmBeforeCancelTrip: z.boolean().default(true),
  autoBackupBeforeDestructive: z.boolean().default(true),
  lastBackupExportedAt: z.number().nullable().default(null)
});

export type GeneralSettings = z.infer<typeof GeneralSettingsSchema>;

export const LegalAckSchema = z.object({
  firstVisitAcknowledged: z.boolean().default(false),
  noticeVersion: z.string().default("2.0"),
  tripsPrivacyAcknowledged: z.boolean().default(false)
});

export type LegalAckState = z.infer<typeof LegalAckSchema>;

const shortcutActionIds = SHORTCUT_DEFINITIONS.map((d) => d.id);

export const ShortcutsStorageSchema = z.object({
  version: z.number().int().default(1),
  enabled: z.boolean().default(true),
  bindings: z.record(z.string(), z.string()).transform((raw) => {
    const filtered: Record<string, string> = {};
    for (const id of shortcutActionIds) {
      if (typeof raw[id] === "string") {
        filtered[id] = raw[id];
      }
    }
    return filtered;
  })
});

export const MigrationMarkerSchema = z.object({
  version: z.number().int(),
  migratedAt: z.number(),
  sourceKey: z.string().nullable(),
  migratedTripCount: z.number().int().min(0)
});

export type MigrationMarker = z.infer<typeof MigrationMarkerSchema>;
