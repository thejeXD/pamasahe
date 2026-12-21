import { create } from "zustand";
import {
  LS_KEYS,
  readValidatedStorage,
  safeSetRaw,
  writeJsonStorage
} from "@/db/localStorageAdapter";
import { DEFAULT_VEHICLE_ID, JEEPS } from "@/domain/vehicles/jeeps";
import {
  GeneralSettingsSchema,
  LegalAckSchema,
  type GeneralSettings,
  type LegalAckState
} from "@/schemas/settings.schema";

const DEFAULT_SETTINGS: GeneralSettings = GeneralSettingsSchema.parse({});
const DEFAULT_LEGAL: LegalAckState = LegalAckSchema.parse({});
export const CURRENT_NOTICE_VERSION = "2.0";

interface SettingsStoreState {
  settings: GeneralSettings;
  legal: LegalAckState;
  hydrate: () => void;
  updateSettings: (patch: Partial<GeneralSettings>) => void;
  selectVehicle: (vehicleId: string) => void;
  acknowledgeFirstVisit: () => void;
  acknowledgeTripsPrivacy: () => void;
  markBackupExported: () => void;
  resetSettings: () => void;
}

export const useSettingsStore = create<SettingsStoreState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  legal: DEFAULT_LEGAL,

  hydrate: () => {
    const settings = readValidatedStorage(LS_KEYS.SETTINGS, GeneralSettingsSchema, DEFAULT_SETTINGS);
    const legal = readValidatedStorage(LS_KEYS.LEGAL, LegalAckSchema, DEFAULT_LEGAL);
    // Validate vehicle ID still exists
    const validVehicle = JEEPS.some((j) => j.id === settings.selectedVehicleId)
      ? settings.selectedVehicleId
      : DEFAULT_VEHICLE_ID;

    set({
      settings: { ...settings, selectedVehicleId: validVehicle },
      legal
    });
  },

  updateSettings: (patch) => {
    const next = GeneralSettingsSchema.parse({ ...get().settings, ...patch });
    writeJsonStorage(LS_KEYS.SETTINGS, next);
    set({ settings: next });
  },

  selectVehicle: (vehicleId) => {
    if (!JEEPS.some((j) => j.id === vehicleId)) return;
    get().updateSettings({
      selectedVehicleId: vehicleId,
      hasCompletedVehicleSetup: true
    });
  },

  acknowledgeFirstVisit: () => {
    const next: LegalAckState = {
      ...get().legal,
      firstVisitAcknowledged: true,
      noticeVersion: CURRENT_NOTICE_VERSION
    };
    writeJsonStorage(LS_KEYS.LEGAL, next);
    // Keep legacy keys mirrored for transparency/downgrade safety
    safeSetRaw(LS_KEYS.LEGACY_NOTICE_ACK, "true");
    safeSetRaw(LS_KEYS.LEGACY_NOTICE_VERSION, CURRENT_NOTICE_VERSION);
    set({ legal: next });
  },

  acknowledgeTripsPrivacy: () => {
    const next: LegalAckState = {
      ...get().legal,
      tripsPrivacyAcknowledged: true
    };
    writeJsonStorage(LS_KEYS.LEGAL, next);
    safeSetRaw(LS_KEYS.LEGACY_TRIPS_PRIVACY_ACK, "true");
    set({ legal: next });
  },

  markBackupExported: () => {
    get().updateSettings({ lastBackupExportedAt: Date.now() });
  },

  resetSettings: () => {
    const fresh = GeneralSettingsSchema.parse({
      hasCompletedVehicleSetup: get().settings.hasCompletedVehicleSetup,
      selectedVehicleId: get().settings.selectedVehicleId
    });
    writeJsonStorage(LS_KEYS.SETTINGS, fresh);
    set({ settings: fresh });
  }
}));
