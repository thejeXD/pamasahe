import { z } from "zod";

export const StationMetaSchema = z.object({
  name: z.string().min(1).max(100),
  code: z.string().min(1).max(8),
  label: z.string().min(1).max(100),
  isTerminal: z.boolean().optional(),
  sub: z.string().max(80).optional()
});

export const FarePairSchema = z.object({
  regular: z.number().finite().positive().max(100000),
  discounted: z.number().finite().positive().max(100000)
});

export const RouteDirectionConfigSchema = z.object({
  routeId: z.string().min(1),
  lineKey: z.string().min(1),
  direction: z.enum(["forward", "reverse"]),
  name: z.string().min(1),
  shortName: z.string().min(1),
  fromTown: z.string().min(1),
  toTown: z.string().min(1),
  reverseRouteId: z.string().min(1),
  directionLabel: z.string().min(1),
  originTerminal: z.string().min(1),
  originDisplay: z.string().min(1),
  originCode: z.string().min(1),
  destTerminal: z.string().min(1),
  destDisplay: z.string().min(1),
  destCode: z.string().min(1),
  defaultDestination: z.string().min(1),
  stations: z.array(StationMetaSchema).min(1),
  origins: z.array(z.string().min(1)),
  destinations: z.array(z.string().min(1)),
  matrix: z.record(z.string(), z.record(z.string(), FarePairSchema))
});

export const CorridorLineConfigSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1).max(6),
  name: z.string().min(1),
  corridorLabel: z.string().min(1),
  colorToken: z.string().min(1),
  colorHex: z.string().min(4),
  forwardRouteId: z.string().min(1),
  reverseRouteId: z.string().min(1)
});

export const FareMatrixConfigSchema = z.object({
  schemaVersion: z.number().int().positive(),
  updatedAt: z.number().nullable(),
  lines: z.array(CorridorLineConfigSchema).min(1),
  routes: z.array(RouteDirectionConfigSchema).min(1)
});
