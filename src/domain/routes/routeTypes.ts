export type DirectionKey = "forward" | "reverse";

export interface StationMeta {
  name: string;
  code: string;
  label: string;
  isTerminal?: boolean;
  sub?: string;
}

export interface FarePair {
  regular: number;
  discounted: number;
}

export interface RouteDirectionConfig {
  routeId: string;
  lineKey: string;
  direction: DirectionKey;
  name: string;
  shortName: string;
  fromTown: string;
  toTown: string;
  reverseRouteId: string;
  directionLabel: string;
  originTerminal: string;
  originDisplay: string;
  originCode: string;
  destTerminal: string;
  destDisplay: string;
  destCode: string;
  defaultDestination: string;
  stations: StationMeta[];
  origins: string[];
  destinations: string[];
  matrix: Record<string, Record<string, FarePair>>;
}

export interface CorridorLineConfig {
  id: string;
  code: string;
  name: string;
  corridorLabel: string;
  colorToken: string;
  colorHex: string;
  forwardRouteId: string;
  reverseRouteId: string;
}

export interface FareMatrixConfig {
  schemaVersion: number;
  updatedAt: number | null;
  lines: CorridorLineConfig[];
  routes: RouteDirectionConfig[];
}

export interface FareDiffItem {
  routeId: string;
  routeName: string;
  origin: string;
  destination: string;
  kind: "added" | "modified" | "removed";
  previous?: FarePair;
  next?: FarePair;
}

export interface FareMatrixValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}
