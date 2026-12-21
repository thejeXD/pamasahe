import { create } from "zustand";
import { LS_KEYS, readValidatedStorage, writeJsonStorage } from "@/db/localStorageAdapter";
import { db, saveSafetySnapshot } from "@/db/pamasaheDb";
import { cloneDefaultFareMatrix, DEFAULT_FARE_MATRIX } from "@/domain/routes/defaultFareMatrix";
import {
  computeFareMatrixDiff,
  getBoardingStops,
  getRouteByLineDirection,
  getValidDropOffStops,
  resolveValidStopsForRoute,
  validateFareMatrixConfig
} from "@/domain/routes/fareEngine";
import type { FareMatrixConfig } from "@/domain/routes/routeTypes";
import { FareMatrixConfigSchema } from "@/schemas/fareMatrix.schema";
import { FareGuidePrefsSchema } from "@/schemas/settings.schema";

export type FareMode = "quick" | "from-stop" | "all";

interface FareStoreState {
  fareMatrix: FareMatrixConfig;
  isCustomized: boolean;
  activeLineKey: string;
  isReverse: boolean;
  boardingStop: string | null;
  dropOffStop: string | null;
  fareMode: FareMode;
  passengerCount: number;
  matrixSelectionNotice: boolean;

  hydrate: (idbAvailable: boolean) => Promise<void>;
  setLine: (lineKey: string) => void;
  toggleDirection: () => void;
  setBoardingStop: (stopName: string) => void;
  setDropOffStop: (stopName: string) => void;
  cycleBoardingStop: (delta: 1 | -1) => void;
  cycleDropOffStop: (delta: 1 | -1) => void;
  setFareMode: (mode: FareMode) => void;
  setPassengerCount: (count: number) => void;
  setTerminalToTerminal: () => void;
  selectPair: (origin: string, destination: string, fromMatrix?: boolean) => void;
  dismissMatrixNotice: () => void;
  saveFareMatrix: (nextConfig: FareMatrixConfig) => Promise<{ ok: boolean; errors?: string[] }>;
  restoreDefaultFareMatrix: () => Promise<void>;
  restoreSingleRouteDefaults: (routeId: string) => Promise<void>;
}

function persistFarePrefs(state: {
  activeLineKey: string;
  isReverse: boolean;
  boardingStop: string | null;
  fareMode: FareMode;
  passengerCount: number;
}): void {
  // Intentionally do NOT persist dropOffStop (preserves v4 UX contract!)
  writeJsonStorage(LS_KEYS.FARE_PREFS, {
    lineKey: state.activeLineKey,
    isReverse: state.isReverse,
    boardingStop: state.boardingStop,
    fareMode: state.fareMode,
    passengerCount: state.passengerCount
  });
}

export const useFareStore = create<FareStoreState>((set, get) => {
  const initialRoute = getRouteByLineDirection(DEFAULT_FARE_MATRIX, "malolos", false);
  const initialStops = resolveValidStopsForRoute(initialRoute, null, null, true);

  return {
    fareMatrix: cloneDefaultFareMatrix(),
    isCustomized: false,
    activeLineKey: "malolos",
    isReverse: false,
    boardingStop: initialStops.boardingStop,
    dropOffStop: initialStops.dropOffStop,
    fareMode: "quick",
    passengerCount: 1,
    matrixSelectionNotice: false,

    hydrate: async (idbAvailable) => {
      let matrix = cloneDefaultFareMatrix();
      let isCustomized = false;

      if (idbAvailable) {
        try {
          const row = await db.fareConfig.get("active");
          if (row?.config) {
            const parsed = FareMatrixConfigSchema.safeParse(row.config);
            if (parsed.success) {
              matrix = parsed.data;
              isCustomized = computeFareMatrixDiff(DEFAULT_FARE_MATRIX, matrix).length > 0;
            }
          }
        } catch {
          // keep default matrix
        }
      }

      const prefs = readValidatedStorage(
        LS_KEYS.FARE_PREFS,
        FareGuidePrefsSchema,
        FareGuidePrefsSchema.parse({})
      );

      const validLineKey = matrix.lines.some((l) => l.id === prefs.lineKey)
        ? prefs.lineKey
        : matrix.lines[0].id;
      const route = getRouteByLineDirection(matrix, validLineKey, prefs.isReverse);
      const stops = resolveValidStopsForRoute(route, prefs.boardingStop, null, false);

      set({
        fareMatrix: matrix,
        isCustomized,
        activeLineKey: validLineKey,
        isReverse: prefs.isReverse,
        boardingStop: stops.boardingStop,
        dropOffStop: stops.dropOffStop,
        fareMode: prefs.fareMode,
        passengerCount: prefs.passengerCount,
        matrixSelectionNotice: false
      });
    },

    setLine: (lineKey) => {
      const { fareMatrix, isReverse, fareMode, passengerCount } = get();
      if (!fareMatrix.lines.some((l) => l.id === lineKey)) return;
      const route = getRouteByLineDirection(fareMatrix, lineKey, isReverse);
      const stops = resolveValidStopsForRoute(route, null, null, true);
      set({
        activeLineKey: lineKey,
        boardingStop: stops.boardingStop,
        dropOffStop: stops.dropOffStop,
        matrixSelectionNotice: false
      });
      persistFarePrefs({
        activeLineKey: lineKey,
        isReverse,
        boardingStop: stops.boardingStop,
        fareMode,
        passengerCount
      });
    },

    toggleDirection: () => {
      const { fareMatrix, activeLineKey, isReverse, fareMode, passengerCount } = get();
      const nextReverse = !isReverse;
      const route = getRouteByLineDirection(fareMatrix, activeLineKey, nextReverse);
      const stops = resolveValidStopsForRoute(route, null, null, true);
      set({
        isReverse: nextReverse,
        boardingStop: stops.boardingStop,
        dropOffStop: stops.dropOffStop,
        matrixSelectionNotice: false
      });
      persistFarePrefs({
        activeLineKey,
        isReverse: nextReverse,
        boardingStop: stops.boardingStop,
        fareMode,
        passengerCount
      });
    },

    setBoardingStop: (stopName) => {
      const { fareMatrix, activeLineKey, isReverse, dropOffStop, fareMode, passengerCount } = get();
      const route = getRouteByLineDirection(fareMatrix, activeLineKey, isReverse);
      const validBoardings = getBoardingStops(route);
      if (!validBoardings.some((s) => s.name === stopName)) return;
      const stops = resolveValidStopsForRoute(route, stopName, dropOffStop, false);
      set({
        boardingStop: stops.boardingStop,
        dropOffStop: stops.dropOffStop,
        matrixSelectionNotice: false
      });
      persistFarePrefs({
        activeLineKey,
        isReverse,
        boardingStop: stops.boardingStop,
        fareMode,
        passengerCount
      });
    },

    setDropOffStop: (stopName) => {
      const { fareMatrix, activeLineKey, isReverse, boardingStop } = get();
      if (!boardingStop) return;
      const route = getRouteByLineDirection(fareMatrix, activeLineKey, isReverse);
      const validDrops = getValidDropOffStops(route, boardingStop, { directionalOnly: true });
      if (!validDrops.some((s) => s.name === stopName)) return;
      set({ dropOffStop: stopName, matrixSelectionNotice: false });
    },

    cycleBoardingStop: (delta) => {
      const { fareMatrix, activeLineKey, isReverse, boardingStop } = get();
      const route = getRouteByLineDirection(fareMatrix, activeLineKey, isReverse);
      const list = getBoardingStops(route);
      if (list.length <= 1) return;
      const currentIdx = Math.max(
        0,
        list.findIndex((s) => s.name === boardingStop)
      );
      const nextIdx = (currentIdx + delta + list.length) % list.length;
      get().setBoardingStop(list[nextIdx].name);
    },

    cycleDropOffStop: (delta) => {
      const { fareMatrix, activeLineKey, isReverse, boardingStop, dropOffStop } = get();
      if (!boardingStop) return;
      const route = getRouteByLineDirection(fareMatrix, activeLineKey, isReverse);
      const list = getValidDropOffStops(route, boardingStop, { directionalOnly: true });
      if (list.length <= 1) return;
      const currentIdx = Math.max(
        0,
        list.findIndex((s) => s.name === dropOffStop)
      );
      const nextIdx = (currentIdx + delta + list.length) % list.length;
      get().setDropOffStop(list[nextIdx].name);
    },

    setFareMode: (mode) => {
      const state = get();
      set({ fareMode: mode });
      persistFarePrefs({ ...state, fareMode: mode });
    },

    setPassengerCount: (count) => {
      const next = Math.min(5, Math.max(1, Math.round(count)));
      const state = get();
      if (next === state.passengerCount) return;
      set({ passengerCount: next });
      persistFarePrefs({ ...state, passengerCount: next });
    },

    setTerminalToTerminal: () => {
      const { fareMatrix, activeLineKey, isReverse, passengerCount } = get();
      const route = getRouteByLineDirection(fareMatrix, activeLineKey, isReverse);
      const stops = resolveValidStopsForRoute(route, null, null, true);
      set({
        boardingStop: stops.boardingStop,
        dropOffStop: stops.dropOffStop,
        fareMode: "quick",
        matrixSelectionNotice: false
      });
      persistFarePrefs({
        activeLineKey,
        isReverse,
        boardingStop: stops.boardingStop,
        fareMode: "quick",
        passengerCount
      });
    },

    selectPair: (origin, destination, fromMatrix = false) => {
      const { fareMatrix, activeLineKey, isReverse, fareMode, passengerCount } = get();
      const route = getRouteByLineDirection(fareMatrix, activeLineKey, isReverse);
      if (!route.matrix[origin]?.[destination]) return;
      set({
        boardingStop: origin,
        dropOffStop: destination,
        matrixSelectionNotice: fromMatrix
      });
      persistFarePrefs({
        activeLineKey,
        isReverse,
        boardingStop: origin,
        fareMode,
        passengerCount
      });
    },

    dismissMatrixNotice: () => set({ matrixSelectionNotice: false }),

    saveFareMatrix: async (nextConfig) => {
      const validation = validateFareMatrixConfig(nextConfig);
      if (!validation.valid) {
        return { ok: false, errors: validation.errors };
      }

      const stamped: FareMatrixConfig = {
        ...structuredClone(nextConfig),
        updatedAt: Date.now()
      };

      const parsed = FareMatrixConfigSchema.safeParse(stamped);
      if (!parsed.success) {
        return {
          ok: false,
          errors: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)
        };
      }

      try {
        await db.fareConfig.put({
          key: "active",
          config: parsed.data,
          updatedAt: Date.now()
        });
      } catch {
        // fallback in-memory if IDB blocked
      }

      const { activeLineKey, isReverse, boardingStop, dropOffStop } = get();
      const route = getRouteByLineDirection(parsed.data, activeLineKey, isReverse);
      const stops = resolveValidStopsForRoute(route, boardingStop, dropOffStop, false);
      const isCustomized = computeFareMatrixDiff(DEFAULT_FARE_MATRIX, parsed.data).length > 0;

      set({
        fareMatrix: parsed.data,
        isCustomized,
        boardingStop: stops.boardingStop,
        dropOffStop: stops.dropOffStop
      });

      return { ok: true };
    },

    restoreDefaultFareMatrix: async () => {
      const current = get().fareMatrix;
      try {
        await saveSafetySnapshot("Before Reset Fare Matrix", JSON.stringify(current), 0);
        await db.fareConfig.delete("active");
      } catch {
        // ignore if IDB unavailable
      }
      const fresh = cloneDefaultFareMatrix();
      const { activeLineKey, isReverse } = get();
      const route = getRouteByLineDirection(fresh, activeLineKey, isReverse);
      const stops = resolveValidStopsForRoute(route, null, null, true);

      set({
        fareMatrix: fresh,
        isCustomized: false,
        boardingStop: stops.boardingStop,
        dropOffStop: stops.dropOffStop,
        matrixSelectionNotice: false
      });
    },

    restoreSingleRouteDefaults: async (routeId) => {
      const defaultRoute = DEFAULT_FARE_MATRIX.routes.find((r) => r.routeId === routeId);
      if (!defaultRoute) return;
      const next = structuredClone(get().fareMatrix);
      const idx = next.routes.findIndex((r) => r.routeId === routeId);
      if (idx === -1) return;
      next.routes[idx] = structuredClone(defaultRoute);
      await get().saveFareMatrix(next);
    }
  };
});
