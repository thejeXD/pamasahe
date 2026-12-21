import { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, ArrowRight, ChevronDown, Minus, Plus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldInput, FieldSelect, SignboardCard } from "@/components/ui/primitives";
import { getRouteByLineDirection } from "@/domain/routes/fareEngine";
import type { DirectionKey, StationMeta } from "@/domain/routes/routeTypes";
import { parseOptionalNonNegativeInt, parseRequiredNonNegativeInt } from "@/domain/trips/tripMath";
import type { StaffBasis, StaffEntry } from "@/domain/trips/tripTypes";
import { getJeepById } from "@/domain/vehicles/jeeps";
import { StopPickerModal } from "@/features/fare-guide/StopPickerModal";
import { cn } from "@/lib/cn";
import { useFareStore } from "@/stores/useFareStore";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useTripsStore } from "@/stores/useTripsStore";
import { useUiStore } from "@/stores/useUiStore";

export function StartTripPanel() {
  const fareMatrix = useFareStore((s) => s.fareMatrix);
  const fareLineKey = useFareStore((s) => s.activeLineKey);
  const fareIsReverse = useFareStore((s) => s.isReverse);

  const selectedVehicleId = useSettingsStore((s) => s.settings.selectedVehicleId);
  const jeep = getJeepById(selectedVehicleId);

  const playerStats = useTripsStore((s) => s.playerStats);
  const startTrip = useTripsStore((s) => s.startTrip);
  const addToast = useUiStore((s) => s.addToast);

  const [routeKey, setRouteKey] = useState(`${fareLineKey}|${fareIsReverse ? "reverse" : "forward"}`);
  const [tripType, setTripType] = useState<"full" | "custom">("full");
  const [sabitCount, setSabitCount] = useState(0);
  const [customPassengers, setCustomPassengers] = useState(jeep.capacity);

  const [customOriginName, setCustomOriginName] = useState<string | null>(null);
  const [customDestName, setCustomDestName] = useState<string | null>(null);
  const [pickerKind, setPickerKind] = useState<"origin" | "destination" | null>(null);

  const [startCash, setStartCash] = useState(
    playerStats.cash !== null ? String(playerStats.cash) : ""
  );
  const [startCoins, setStartCoins] = useState(
    playerStats.coins !== null ? String(playerStats.coins) : ""
  );
  const [startExp, setStartExp] = useState(
    playerStats.exp !== null ? String(playerStats.exp) : ""
  );
  const [startRep, setStartRep] = useState(
    playerStats.reputation !== null ? String(playerStats.reputation) : ""
  );

  // Hired Help state
  const [hasConductor, setHasConductor] = useState(false);
  const [conductorPay, setConductorPay] = useState("");
  const [conductorBasis, setConductorBasis] = useState<StaffBasis>("per-trip");
  const [conductorNote, setConductorNote] = useState("");

  const [hasBarker, setHasBarker] = useState(false);
  const [barkerPay, setBarkerPay] = useState("");
  const [barkerBasis, setBarkerBasis] = useState<StaffBasis>("per-trip");
  const [barkerNote, setBarkerNote] = useState("");

  // Sync custom passenger cap when jeep changes
  useEffect(() => {
    setCustomPassengers((prev) => Math.min(jeep.capacity, prev > 0 ? prev : jeep.capacity));
  }, [jeep.capacity]);

  // Pre-fill blank inputs from updated playerStats
  useEffect(() => {
    setStartCash((prev) => (prev === "" && playerStats.cash !== null ? String(playerStats.cash) : prev));
    setStartCoins((prev) =>
      prev === "" && playerStats.coins !== null ? String(playerStats.coins) : prev
    );
    setStartExp((prev) => (prev === "" && playerStats.exp !== null ? String(playerStats.exp) : prev));
    setStartRep((prev) =>
      prev === "" && playerStats.reputation !== null ? String(playerStats.reputation) : prev
    );
  }, [playerStats]);

  const [lineKey, direction] = routeKey.split("|") as [string, DirectionKey];
  const activeRoute = useMemo(
    () => getRouteByLineDirection(fareMatrix, lineKey, direction),
    [fareMatrix, lineKey, direction]
  );

  const stations = activeRoute.stations;
  const resolvedStops = useMemo(() => {
    if (stations.length < 2) {
      const only = stations[0] ?? { name: "Origin", label: "Origin", code: "OR" };
      return {
        origin: only,
        destination: only,
        originDisplay: only.label,
        destDisplay: only.label,
        validOrigins: stations,
        validDestinations: stations
      };
    }

    if (tripType === "full") {
      const origin = stations[0];
      const destination = stations[stations.length - 1];
      return {
        origin,
        destination,
        originDisplay: activeRoute.originDisplay,
        destDisplay: `${activeRoute.destDisplay} / ${destination.label}`,
        validOrigins: [origin],
        validDestinations: [destination]
      };
    }

    const validOrigins = stations.slice(0, -1);
    const origin = validOrigins.find((s) => s.name === customOriginName) ?? validOrigins[0];
    const originIdx = stations.findIndex((s) => s.name === origin.name);
    const validDestinations = stations.slice(originIdx + 1);
    const destination =
      validDestinations.find((s) => s.name === customDestName) ??
      validDestinations[validDestinations.length - 1];

    return {
      origin,
      destination,
      originDisplay: origin.label,
      destDisplay: destination.label,
      validOrigins,
      validDestinations
    };
  }, [stations, tripType, activeRoute, customOriginName, customDestName]);

  const routeOptions = useMemo(() => {
    const opts: Array<{ value: string; label: string }> = [];
    for (const line of fareMatrix.lines) {
      const fwd = getRouteByLineDirection(fareMatrix, line.id, "forward");
      const rev = getRouteByLineDirection(fareMatrix, line.id, "reverse");
      opts.push({
        value: `${line.id}|forward`,
        label: `${line.name}: ${fwd.originDisplay} ➔ ${fwd.destDisplay}`
      });
      opts.push({
        value: `${line.id}|reverse`,
        label: `${line.name}: ${rev.originDisplay} ➔ ${rev.destDisplay}`
      });
    }
    return opts;
  }, [fareMatrix]);

  const handleReverse = () => {
    const nextDir: DirectionKey = direction === "forward" ? "reverse" : "forward";
    setRouteKey(`${lineKey}|${nextDir}`);
    const oldOrigin = customOriginName;
    setCustomOriginName(customDestName);
    setCustomDestName(oldOrigin);
  };

  const handlePickStop = (stop: StationMeta) => {
    if (pickerKind === "origin") {
      setCustomOriginName(stop.name);
      const idx = stations.findIndex((s) => s.name === stop.name);
      const validDests = stations.slice(idx + 1);
      if (!validDests.some((s) => s.name === customDestName)) {
        setCustomDestName(validDests[validDests.length - 1]?.name ?? null);
      }
    } else if (pickerKind === "destination") {
      setCustomDestName(stop.name);
    }
  };

  const staffCostPreview =
    (hasConductor ? parseRequiredNonNegativeInt(conductorPay) ?? 0 : 0) +
    (hasBarker ? parseRequiredNonNegativeInt(barkerPay) ?? 0 : 0);

  const cashNumPreview = parseRequiredNonNegativeInt(startCash);

  const handleStart = async () => {
    const parsedCash = parseRequiredNonNegativeInt(startCash);
    const parsedCoins = parseRequiredNonNegativeInt(startCoins);
    const parsedExp = parseOptionalNonNegativeInt(startExp);
    const parsedRep = parseOptionalNonNegativeInt(startRep);

    if (parsedCash === null || parsedCoins === null) {
      addToast("Enter valid starting Cash and Coins before starting your biyahe.", "error", 6000);
      return;
    }
    if ((startExp.trim() !== "" && parsedExp === null) || (startRep.trim() !== "" && parsedRep === null)) {
      addToast("Optional EXP and Reputation must be valid non-negative numbers.", "error", 6000);
      return;
    }

    const staff: StaffEntry[] = [];
    if (hasConductor) {
      const pay = parseRequiredNonNegativeInt(conductorPay);
      if (pay === null) {
        addToast("Enter the conductor payment, or disable hired conductor.", "error", 6000);
        return;
      }
      staff.push({
        type: "conductor",
        payment: pay,
        basis: conductorBasis,
        note: conductorNote.trim(),
        alreadyDeducted: false
      });
    }
    if (hasBarker) {
      const pay = parseRequiredNonNegativeInt(barkerPay);
      if (pay === null) {
        addToast("Enter the barker payment, or disable hired barker.", "error", 6000);
        return;
      }
      staff.push({
        type: "barker",
        payment: pay,
        basis: barkerBasis,
        note: barkerNote.trim(),
        alreadyDeducted: false
      });
    }

    const created = await startTrip({
      routeId: lineKey,
      direction,
      origin: resolvedStops.originDisplay,
      destination: resolvedStops.destDisplay,
      originStop: resolvedStops.origin.name,
      destinationStop: resolvedStops.destination.name,
      tripType,
      sabitCount,
      customPassengerCount: customPassengers,
      startingCash: parsedCash,
      startingCoins: parsedCoins,
      startingExp: parsedExp,
      startingReputation: parsedRep,
      staff
    });

    if (created) {
      setHasConductor(false);
      setHasBarker(false);
      setConductorPay("");
      setBarkerPay("");
      setConductorNote("");
      setBarkerNote("");
      setSabitCount(0);
      addToast("Biyahe started! Live timer running.", "success");
    }
  };

  return (
    <>
      <SignboardCard accentColor="var(--color-brand)" rivets>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-cream-deep/80 px-4 py-3">
          <h2 className="font-signboard border-l-[3px] border-kalsada pl-2 text-lg font-extrabold tracking-[0.07em] text-brand">
            START NEW BIYAHE
          </h2>
          <span className="bg-asphalt px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-kalsada">
            {jeep.shortTag} · CAP {jeep.capacity}
          </span>
        </div>

        <div className="flex flex-col gap-4 bg-paper p-4">
          {/* Route Selector */}
          <label className="flex flex-col gap-1.5">
            <span className="text-[10px] font-extrabold tracking-[0.12em] text-muted">
              TRANSIT CORRIDOR &amp; DIRECTION
            </span>
            <FieldSelect
              aria-label="Transit route"
              value={routeKey}
              onChange={(e) => {
                setRouteKey(e.target.value);
                setCustomOriginName(null);
                setCustomDestName(null);
              }}
            >
              {routeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </FieldSelect>
          </label>

          {/* Trip Type */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-extrabold tracking-[0.12em] text-muted">
              TRIP OPERATION TYPE
            </span>
            <div className="grid grid-cols-2 border border-asphalt/30 bg-cream">
              {(["full", "custom"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setTripType(mode);
                    if (mode === "custom") setCustomPassengers(jeep.capacity);
                  }}
                  className={cn(
                    "min-h-10 border-r border-line text-[10px] font-extrabold tracking-[0.12em] transition last:border-r-0",
                    tripType === mode
                      ? "bg-brand text-white shadow-[inset_0_-3px_0_var(--color-kalsada)]"
                      : "text-muted hover:text-ink"
                  )}
                >
                  {mode === "full" ? "FULL ROUTE (P2P)" : "CUSTOM STOPS"}
                </button>
              ))}
            </div>
          </div>

          {/* Load / Sabit Card */}
          {tripType === "full" ? (
            <div className="border border-brand bg-sky-50/70">
              <div className="flex items-center justify-between gap-2 border-b border-line p-3">
                <div>
                  <span className="block text-[9px] font-extrabold tracking-widest text-muted">
                    AUTOMATIC FULL LOAD
                  </span>
                  <strong className="font-signboard text-xl font-extrabold text-brand-strong">
                    {jeep.capacity + sabitCount} PASSENGERS
                  </strong>
                </div>
                <span className="text-right text-[10px] font-bold text-muted">
                  {sabitCount > 0
                    ? `Capacity ${jeep.capacity} + ${sabitCount} sabit`
                    : `Jeep capacity ${jeep.capacity}`}
                </span>
              </div>
              <div className="grid grid-cols-1 items-center gap-2.5 p-3 sm:grid-cols-[9.5rem_minmax(0,1fr)]">
                <label className="flex flex-col gap-1">
                  <span className="text-[9px] font-extrabold tracking-wider text-muted">
                    SABIT COUNT (0–3)
                  </span>
                  <FieldSelect
                    aria-label="Sabit count"
                    value={String(sabitCount)}
                    onChange={(e) => setSabitCount(Math.min(3, Math.max(0, Number(e.target.value) || 0)))}
                    className="border-brand font-extrabold text-brand"
                  >
                    <option value="0">NONE (0)</option>
                    <option value="1">+1 SABIT</option>
                    <option value="2">+2 SABIT</option>
                    <option value="3">+3 SABIT</option>
                  </FieldSelect>
                </label>
                <p className="text-[11px] leading-relaxed text-muted">
                  Full routes load your selected jeep’s preset capacity automatically. Add up to 3 sabit
                  only when applicable.
                </p>
              </div>
            </div>
          ) : (
            <div className="border border-brand bg-sky-50/70">
              <div className="flex items-center justify-between gap-2 border-b border-line p-3">
                <div>
                  <span className="block text-[9px] font-extrabold tracking-widest text-muted">
                    STARTING PASSENGERS
                  </span>
                  <strong className="font-signboard text-xl font-extrabold text-brand-strong">
                    {customPassengers} PASSENGER{customPassengers === 1 ? "" : "S"}
                  </strong>
                </div>
                <span className="text-right text-[10px] font-bold text-muted">
                  Max capacity {jeep.capacity}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 p-3">
                <span className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-wider text-muted">
                  <Users className="size-3.5" />
                  ADJUST BEFORE DEPARTURE
                </span>
                <div className="grid grid-cols-[2.5rem_3.75rem_2.5rem] border border-brand bg-paper">
                  <button
                    type="button"
                    aria-label="Remove one starting passenger"
                    disabled={customPassengers <= 0}
                    onClick={() => setCustomPassengers((n) => Math.max(0, n - 1))}
                    className="grid min-h-10 place-items-center bg-cream text-brand hover:bg-brand hover:text-white disabled:opacity-40"
                  >
                    <Minus className="size-4" />
                  </button>
                  <strong className="grid min-h-10 place-items-center border-x border-line font-mono text-base font-extrabold text-ink">
                    {customPassengers}
                  </strong>
                  <button
                    type="button"
                    aria-label="Add one starting passenger"
                    disabled={customPassengers >= jeep.capacity}
                    onClick={() => setCustomPassengers((n) => Math.min(jeep.capacity, n + 1))}
                    className="grid min-h-10 place-items-center bg-cream text-brand hover:bg-brand hover:text-white disabled:opacity-40"
                  >
                    <Plus className="size-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Origin & Destination Stop Fields */}
          <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <span className="mb-1 block text-[10px] font-extrabold tracking-wider text-muted">
                FROM (SAKAYAN)
              </span>
              <button
                type="button"
                disabled={tripType === "full"}
                onClick={() => setPickerKind("origin")}
                className="grid min-h-11 w-full grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-2 border border-line bg-cream px-2 text-left transition hover:border-brand disabled:cursor-default disabled:opacity-85"
              >
                <span className="grid size-7 place-items-center bg-brand font-mono text-[9px] font-extrabold text-white">
                  {resolvedStops.origin.code}
                </span>
                <strong className="truncate text-xs font-extrabold text-ink">
                  {resolvedStops.originDisplay}
                </strong>
                {tripType === "custom" && <ChevronDown className="size-3.5 text-muted" />}
              </button>
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={handleReverse}
              title="Swap direction"
              aria-label="Swap direction"
              className="self-center sm:self-auto"
            >
              <ArrowLeftRight className="size-4" />
            </Button>

            <div className="flex-1">
              <span className="mb-1 block text-[10px] font-extrabold tracking-wider text-muted">
                TO (BABAAN)
              </span>
              <button
                type="button"
                disabled={tripType === "full"}
                onClick={() => setPickerKind("destination")}
                className="grid min-h-11 w-full grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-2 border border-line bg-cream px-2 text-left transition hover:border-brand disabled:cursor-default disabled:opacity-85"
              >
                <span className="grid size-7 place-items-center bg-brand font-mono text-[9px] font-extrabold text-white">
                  {resolvedStops.destination.code}
                </span>
                <strong className="truncate text-xs font-extrabold text-ink">
                  {resolvedStops.destDisplay}
                </strong>
                {tripType === "custom" && <ChevronDown className="size-3.5 text-muted" />}
              </button>
            </div>
          </div>

          {/* Starting Wallet & Optional Stats */}
          <div className="border border-line bg-cream">
            <div className="border-b border-line bg-cream-deep/80 px-3 py-2">
              <span className="block text-[10px] font-extrabold tracking-[0.12em] text-brand">
                STARTING PLAYER STATS
              </span>
              <span className="text-[10px] text-muted">
                Baseline in-game values before departure.
              </span>
            </div>

            <div className="grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <label className="flex flex-col gap-1 p-3">
                <span className="flex items-center justify-between text-[10px] font-extrabold tracking-wider text-muted">
                  <span>CASH *</span>
                  <span className="font-mono text-brand">
                    {cashNumPreview !== null ? `₱${cashNumPreview.toLocaleString()}` : "—"}
                  </span>
                </span>
                <FieldInput
                  type="number"
                  min={0}
                  step={10}
                  value={startCash}
                  onChange={(e) => setStartCash(e.target.value)}
                  placeholder="130000"
                  required
                />
              </label>

              <label className="flex flex-col gap-1 p-3">
                <span className="text-[10px] font-extrabold tracking-wider text-muted">
                  COINS *
                </span>
                <FieldInput
                  type="number"
                  min={0}
                  step={1}
                  value={startCoins}
                  onChange={(e) => setStartCoins(e.target.value)}
                  placeholder="640"
                  required
                />
              </label>

              <label className="flex flex-col gap-1 border-t border-line p-3">
                <span className="text-[10px] font-extrabold tracking-wider text-muted">
                  EXP (OPTIONAL)
                </span>
                <FieldInput
                  type="number"
                  min={0}
                  step={1}
                  value={startExp}
                  onChange={(e) => setStartExp(e.target.value)}
                  placeholder="Optional"
                />
              </label>

              <label className="flex flex-col gap-1 border-t border-line p-3">
                <span className="text-[10px] font-extrabold tracking-wider text-muted">
                  REPUTATION (OPTIONAL)
                </span>
                <FieldInput
                  type="number"
                  min={0}
                  step={1}
                  value={startRep}
                  onChange={(e) => setStartRep(e.target.value)}
                  placeholder="Optional"
                />
              </label>
            </div>
          </div>

          {/* Hired Help Progressive Disclosure */}
          <details className="border border-line bg-cream">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between bg-cream-deep/70 px-3 text-[10px] font-extrabold tracking-[0.12em] text-brand">
              <span>HIRED HELP (CONDUCTOR / BARKER)</span>
              <span className="bg-brand px-2 py-0.5 text-[9px] text-white">
                {staffCostPreview > 0 ? `₱${staffCostPreview.toLocaleString()}` : "OPTIONAL"}
              </span>
            </summary>

            <div className="flex flex-col gap-3 border-t border-line bg-paper p-3">
              {/* Conductor */}
              <label className="flex min-h-10 cursor-pointer items-center gap-2.5 border border-line bg-cream px-3 text-xs font-extrabold text-ink">
                <input
                  type="checkbox"
                  checked={hasConductor}
                  onChange={(e) => setHasConductor(e.target.checked)}
                  className="size-4 accent-brand"
                />
                <span>I hired a Conductor</span>
              </label>

              {hasConductor && (
                <div className="flex flex-col gap-2 border-l-[3px] border-brand bg-sky-50/70 p-3">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <label className="flex flex-col gap-1 text-[9px] font-extrabold text-muted">
                      <span>PAYMENT (₱)</span>
                      <FieldInput
                        type="number"
                        min={0}
                        value={conductorPay}
                        onChange={(e) => setConductorPay(e.target.value)}
                        placeholder="0"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[9px] font-extrabold text-muted">
                      <span>PAYMENT BASIS</span>
                      <FieldSelect
                        value={conductorBasis}
                        onChange={(e) => setConductorBasis(e.target.value as StaffBasis)}
                      >
                        <option value="per-trip">Per Trip</option>
                        <option value="per-term">Per Term</option>
                        <option value="custom">Custom</option>
                      </FieldSelect>
                    </label>
                  </div>
                  <label className="flex flex-col gap-1 text-[9px] font-extrabold text-muted">
                    <span>OPTIONAL NOTE</span>
                    <FieldInput
                      type="text"
                      maxLength={240}
                      value={conductorNote}
                      onChange={(e) => setConductorNote(e.target.value)}
                      placeholder="Community arrangement"
                    />
                  </label>
                </div>
              )}

              {/* Barker */}
              <label className="flex min-h-10 cursor-pointer items-center gap-2.5 border border-line bg-cream px-3 text-xs font-extrabold text-ink">
                <input
                  type="checkbox"
                  checked={hasBarker}
                  onChange={(e) => setHasBarker(e.target.checked)}
                  className="size-4 accent-brand"
                />
                <span>I hired a Barker</span>
              </label>

              {hasBarker && (
                <div className="flex flex-col gap-2 border-l-[3px] border-brand bg-sky-50/70 p-3">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <label className="flex flex-col gap-1 text-[9px] font-extrabold text-muted">
                      <span>PAYMENT (₱)</span>
                      <FieldInput
                        type="number"
                        min={0}
                        value={barkerPay}
                        onChange={(e) => setBarkerPay(e.target.value)}
                        placeholder="0"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[9px] font-extrabold text-muted">
                      <span>PAYMENT BASIS</span>
                      <FieldSelect
                        value={barkerBasis}
                        onChange={(e) => setBarkerBasis(e.target.value as StaffBasis)}
                      >
                        <option value="per-trip">Per Trip</option>
                        <option value="per-term">Per Term</option>
                        <option value="custom">Custom</option>
                      </FieldSelect>
                    </label>
                  </div>
                  <label className="flex flex-col gap-1 text-[9px] font-extrabold text-muted">
                    <span>OPTIONAL NOTE</span>
                    <FieldInput
                      type="text"
                      maxLength={240}
                      value={barkerNote}
                      onChange={(e) => setBarkerNote(e.target.value)}
                      placeholder="Community arrangement"
                    />
                  </label>
                </div>
              )}

              <div className="flex items-center justify-between border-y border-line py-2 text-[10px] font-extrabold text-muted">
                <span>TOTAL HIRED HELP COST</span>
                <strong className="font-mono text-base text-brand">
                  ₱{staffCostPreview.toLocaleString()}
                </strong>
              </div>
              <p className="text-[10px] text-muted">
                Staff rates are entered by you. PAMASAHE never assumes an official conductor or barker fee.
              </p>
            </div>
          </details>

          <Button variant="primary" size="lg" className="w-full" onClick={handleStart}>
            <span>START BIYAHE</span>
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </SignboardCard>

      <StopPickerModal
        open={pickerKind !== null}
        onOpenChange={(open) => !open && setPickerKind(null)}
        title={pickerKind === "origin" ? "SELECT TRIP START" : "SELECT TRIP END"}
        stops={pickerKind === "origin" ? resolvedStops.validOrigins : resolvedStops.validDestinations}
        selectedStopName={
          pickerKind === "origin" ? resolvedStops.origin.name : resolvedStops.destination.name
        }
        onSelect={handlePickStop}
      />
    </>
  );
}
