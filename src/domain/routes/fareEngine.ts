import type {
  CorridorLineConfig,
  DirectionKey,
  FareDiffItem,
  FareMatrixConfig,
  FareMatrixValidationResult,
  FarePair,
  RouteDirectionConfig,
  StationMeta
} from "./routeTypes";

export function getLineConfig(config: FareMatrixConfig, lineKey: string): CorridorLineConfig {
  return config.lines.find((line) => line.id === lineKey) ?? config.lines[0];
}

export function getRouteById(config: FareMatrixConfig, routeId: string): RouteDirectionConfig {
  return config.routes.find((route) => route.routeId === routeId) ?? config.routes[0];
}

export function getRouteByLineDirection(
  config: FareMatrixConfig,
  lineKey: string,
  direction: DirectionKey | boolean
): RouteDirectionConfig {
  const dirKey: DirectionKey =
    typeof direction === "boolean" ? (direction ? "reverse" : "forward") : direction;
  const line = getLineConfig(config, lineKey);
  const targetId = dirKey === "reverse" ? line.reverseRouteId : line.forwardRouteId;
  return getRouteById(config, targetId);
}

export function getStationMeta(route: RouteDirectionConfig, stopName: string): StationMeta {
  const normalized = String(stopName || "").trim().toLowerCase();
  const match = route.stations.find(
    (st) => st.name.toLowerCase() === normalized || st.label.toLowerCase() === normalized
  );
  if (match) return match;

  const fallbackCode = String(stopName || "")
    .split(/[\s/]+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();

  return {
    name: stopName,
    label: stopName,
    code: fallbackCode || "ST",
    isTerminal: false
  };
}

/**
 * Determines whether a boarding -> drop-off pair moves forward along the route direction.
 * Used to filter out verbatim same-stop and backward edge cells in directional views
 * (Quick Lookup, From a Stop, All Fares), while preserving them in Full Matrix & Editor.
 */
export function isForwardStopPair(
  route: RouteDirectionConfig,
  origin: string,
  destination: string
): boolean {
  if (!origin || !destination || origin === destination) return false;
  const originIdx = route.stations.findIndex((st) => st.name === origin);
  const destIdx = route.stations.findIndex((st) => st.name === destination);
  if (originIdx !== -1 && destIdx !== -1) {
    return destIdx > originIdx;
  }
  // Custom-added stops outside canonical station list are allowed unless identical
  return true;
}

export function getBoardingStops(route: RouteDirectionConfig): StationMeta[] {
  const ordered = route.origins.length ? route.origins : Object.keys(route.matrix);
  const seen = new Set<string>();
  const result: StationMeta[] = [];

  for (const name of ordered) {
    if (!seen.has(name) && route.matrix[name] && Object.keys(route.matrix[name]).length > 0) {
      seen.add(name);
      result.push(getStationMeta(route, name));
    }
  }
  for (const name of Object.keys(route.matrix)) {
    if (!seen.has(name) && Object.keys(route.matrix[name]).length > 0) {
      seen.add(name);
      result.push(getStationMeta(route, name));
    }
  }
  return result;
}

export function getValidDropOffStops(
  route: RouteDirectionConfig,
  boardingStop: string,
  options: { directionalOnly?: boolean } = { directionalOnly: true }
): StationMeta[] {
  const row = route.matrix[boardingStop];
  if (!row) return [];

  const directionalOnly = options.directionalOnly !== false;
  const destOrder = route.destinations.length ? route.destinations : Object.keys(row);
  const orderedNames = [
    ...destOrder.filter((name) => Boolean(row[name])),
    ...Object.keys(row).filter((name) => !destOrder.includes(name))
  ];

  return orderedNames
    .filter((destName) =>
      directionalOnly ? isForwardStopPair(route, boardingStop, destName) : Boolean(row[destName])
    )
    .map((destName) => getStationMeta(route, destName));
}

export function getFare(
  config: FareMatrixConfig,
  routeId: string,
  origin: string,
  destination: string
): FarePair | null {
  const route = config.routes.find((r) => r.routeId === routeId);
  if (!route) return null;
  return route.matrix[origin]?.[destination] ?? null;
}

export function getMultipliedFare(
  fare: FarePair | null,
  passengerCount: number
): { regular: number; discounted: number } | null {
  if (!fare) return null;
  const pax = Math.min(5, Math.max(1, Math.round(passengerCount)));
  return {
    regular: fare.regular * pax,
    discounted: fare.discounted * pax
  };
}

export function getAllBaseFares(config: FareMatrixConfig): number[] {
  const fares = new Set<number>();
  for (const route of config.routes) {
    for (const destMap of Object.values(route.matrix)) {
      for (const pair of Object.values(destMap)) {
        if (Number.isFinite(pair.regular) && pair.regular > 0) fares.add(pair.regular);
        if (Number.isFinite(pair.discounted) && pair.discounted > 0) fares.add(pair.discounted);
      }
    }
  }
  return Array.from(fares).sort((a, b) => a - b);
}

export function resolveValidStopsForRoute(
  route: RouteDirectionConfig,
  currentBoarding: string | null,
  currentDropOff: string | null,
  resetBoarding = false
): { boardingStop: string | null; dropOffStop: string | null } {
  const boardingStops = getBoardingStops(route);
  const boardingNames = boardingStops.map((s) => s.name);

  let boardingStop = currentBoarding;
  if (resetBoarding || !boardingStop || !boardingNames.includes(boardingStop)) {
    boardingStop = boardingNames.includes(route.originTerminal)
      ? route.originTerminal
      : (boardingNames[0] ?? null);
  }

  if (!boardingStop) return { boardingStop: null, dropOffStop: null };

  const dropOffStops = getValidDropOffStops(route, boardingStop, { directionalOnly: true });
  const dropOffNames = dropOffStops.map((s) => s.name);

  let dropOffStop = currentDropOff;
  if (!dropOffStop || !dropOffNames.includes(dropOffStop)) {
    const preferred = [route.defaultDestination, route.destTerminal].find((name) =>
      dropOffNames.includes(name)
    );
    dropOffStop = preferred ?? dropOffNames[dropOffNames.length - 1] ?? null;
  }

  return { boardingStop, dropOffStop };
}

export function computeFareMatrixDiff(
  baseline: FareMatrixConfig,
  draft: FareMatrixConfig
): FareDiffItem[] {
  const diffs: FareDiffItem[] = [];
  const baseRouteMap = new Map(baseline.routes.map((r) => [r.routeId, r]));

  for (const draftRoute of draft.routes) {
    const baseRoute = baseRouteMap.get(draftRoute.routeId);
    const origins = new Set([
      ...Object.keys(baseRoute?.matrix ?? {}),
      ...Object.keys(draftRoute.matrix)
    ]);

    for (const origin of origins) {
      const baseDests = baseRoute?.matrix[origin] ?? {};
      const draftDests = draftRoute.matrix[origin] ?? {};
      const allDests = new Set([...Object.keys(baseDests), ...Object.keys(draftDests)]);

      for (const destination of allDests) {
        const prev = baseDests[destination];
        const next = draftDests[destination];
        if (!prev && next) {
          diffs.push({
            routeId: draftRoute.routeId,
            routeName: draftRoute.name,
            origin,
            destination,
            kind: "added",
            next
          });
        } else if (prev && !next) {
          diffs.push({
            routeId: draftRoute.routeId,
            routeName: draftRoute.name,
            origin,
            destination,
            kind: "removed",
            previous: prev
          });
        } else if (
          prev &&
          next &&
          (prev.regular !== next.regular || prev.discounted !== next.discounted)
        ) {
          diffs.push({
            routeId: draftRoute.routeId,
            routeName: draftRoute.name,
            origin,
            destination,
            kind: "modified",
            previous: prev,
            next
          });
        }
      }
    }
  }

  return diffs;
}

export function validateFareMatrixConfig(config: FareMatrixConfig): FareMatrixValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!config.routes.length) {
    errors.push("Fare matrix must contain at least one route.");
    return { valid: false, errors, warnings };
  }

  for (const route of config.routes) {
    let pairCount = 0;
    for (const [origin, destMap] of Object.entries(route.matrix)) {
      if (!origin.trim()) {
        errors.push(`${route.name}: Origin stop name cannot be blank.`);
      }
      for (const [destination, pair] of Object.entries(destMap)) {
        pairCount += 1;
        if (!destination.trim()) {
          errors.push(`${route.name}: Destination stop name under ${origin} cannot be blank.`);
        }
        if (!Number.isFinite(pair.regular) || pair.regular <= 0) {
          errors.push(`${route.name} (${origin} → ${destination}): Regular fare must be greater than ₱0.`);
        }
        if (!Number.isFinite(pair.discounted) || pair.discounted <= 0) {
          errors.push(
            `${route.name} (${origin} → ${destination}): Discounted fare must be greater than ₱0.`
          );
        }
        if (pair.discounted > pair.regular) {
          warnings.push(
            `${route.name} (${origin} → ${destination}): Discounted fare (₱${pair.discounted}) exceeds Regular fare (₱${pair.regular}).`
          );
        }
      }
    }
    if (pairCount === 0) {
      errors.push(`${route.name}: Route must keep at least one valid origin-destination fare pair.`);
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function upsertFareEntry(
  config: FareMatrixConfig,
  routeId: string,
  origin: string,
  destination: string,
  pair: FarePair
): FareMatrixConfig {
  const cleanOrigin = origin.trim();
  const cleanDest = destination.trim();
  const next = structuredClone(config);
  const route = next.routes.find((r) => r.routeId === routeId);
  if (!route || !cleanOrigin || !cleanDest) return next;

  if (!route.matrix[cleanOrigin]) {
    route.matrix[cleanOrigin] = {};
  }
  route.matrix[cleanOrigin][cleanDest] = {
    regular: Math.round(pair.regular),
    discounted: Math.round(pair.discounted)
  };

  if (!route.origins.includes(cleanOrigin)) {
    route.origins.push(cleanOrigin);
  }
  if (!route.destinations.includes(cleanDest)) {
    route.destinations.push(cleanDest);
  }
  if (!route.stations.some((st) => st.name === cleanOrigin)) {
    route.stations.push(getStationMeta(route, cleanOrigin));
  }
  if (!route.stations.some((st) => st.name === cleanDest)) {
    route.stations.push(getStationMeta(route, cleanDest));
  }

  next.updatedAt = Date.now();
  return next;
}

export function removeFareEntry(
  config: FareMatrixConfig,
  routeId: string,
  origin: string,
  destination: string
): FareMatrixConfig {
  const next = structuredClone(config);
  const route = next.routes.find((r) => r.routeId === routeId);
  if (!route || !route.matrix[origin]) return next;

  delete route.matrix[origin][destination];
  if (Object.keys(route.matrix[origin]).length === 0) {
    delete route.matrix[origin];
    route.origins = route.origins.filter((o) => o !== origin);
  }

  const stillReferencedDest = Object.values(route.matrix).some((destMap) =>
    Object.prototype.hasOwnProperty.call(destMap, destination)
  );
  if (!stillReferencedDest) {
    route.destinations = route.destinations.filter((d) => d !== destination);
  }

  next.updatedAt = Date.now();
  return next;
}
