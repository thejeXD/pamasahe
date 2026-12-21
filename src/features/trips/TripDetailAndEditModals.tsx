import { useEffect, useState } from "react";
import { ArrowRight, Clock, MapPin, Pencil, Save, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Badge, FieldInput, FieldSelect } from "@/components/ui/primitives";
import { getRouteByLineDirection } from "@/domain/routes/fareEngine";
import {
  formatDateShort,
  formatDuration,
  formatSignedCurrency,
  formatSignedNumber,
  formatTime,
  parseOptionalNonNegativeInt,
  parseRequiredNonNegativeInt
} from "@/domain/trips/tripMath";
import type { StaffBasis, StaffEntry, TripRecord } from "@/domain/trips/tripTypes";
import { JEEPS } from "@/domain/vehicles/jeeps";
import { cn } from "@/lib/cn";
import { useFareStore } from "@/stores/useFareStore";
import { useTripsStore } from "@/stores/useTripsStore";
import { useUiStore } from "@/stores/useUiStore";

export function TripDetailModal({
  trip,
  onClose,
  onEdit,
  onDelete
}: {
  trip: TripRecord | null;
  onClose: () => void;
  onEdit?: (trip: TripRecord) => void;
  onDelete?: (trip: TripRecord) => void;
}) {
  if (!trip) return null;
  const serial = String(trip.id).replace(/\D/g, "").slice(-4).padStart(4, "0");

  return (
    <Dialog open={Boolean(trip)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent maxWidthClass="max-w-2xl">
        <DialogHeader
          kicker={`TRIP RECORD #${serial} • ${formatDateShort(trip.startedAt)}`}
          title={`${trip.origin} ➔ ${trip.destination}`}
          subtitle={`${trip.vehicleName} (Cap ${trip.vehicleCapacity}) · ${trip.tripType ? trip.tripType.toUpperCase() : "LEGACY"}`}
        />
        <DialogBody>
          {/* Key numbers grid */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="border border-line bg-paper p-3">
              <span className="block text-[9px] font-extrabold text-muted">WALLET CHANGE</span>
              <strong
                className={cn(
                  "mt-0.5 block font-mono text-lg font-extrabold",
                  (trip.walletChange ?? 0) >= 0 ? "text-success" : "text-discount"
                )}
              >
                {formatSignedCurrency(trip.walletChange)}
              </strong>
              <span className="font-mono text-[10px] text-muted">
                ₱{trip.startingCash.toLocaleString()} → ₱{(trip.endingCash ?? 0).toLocaleString()}
              </span>
            </div>

            <div className="border border-line bg-paper p-3">
              <span className="block text-[9px] font-extrabold text-muted">ADJUSTED NET</span>
              <strong
                className={cn(
                  "mt-0.5 block font-mono text-lg font-extrabold",
                  (trip.adjustedNet ?? 0) >= 0 ? "text-success" : "text-discount"
                )}
              >
                {formatSignedCurrency(trip.adjustedNet)}
              </strong>
              <span className="font-mono text-[10px] text-muted">
                Staff −₱{trip.staffExpenses.toLocaleString()}
              </span>
            </div>

            <div className="border border-line bg-paper p-3">
              <span className="block text-[9px] font-extrabold text-muted">COINS DELTA</span>
              <strong className="mt-0.5 block font-mono text-lg font-extrabold text-brand">
                {formatSignedNumber(trip.coinDelta)}
              </strong>
              <span className="font-mono text-[10px] text-muted">
                {trip.startingCoins} → {trip.endingCoins ?? 0}
              </span>
            </div>

            <div className="border border-line bg-paper p-3">
              <span className="block text-[9px] font-extrabold text-muted">DURATION</span>
              <strong className="mt-0.5 block font-mono text-lg font-extrabold text-ink">
                {formatDuration(trip.durationMs)}
              </strong>
              <span className="font-mono text-[10px] text-muted">
                {formatTime(trip.startedAt)} → {formatTime(trip.endedAt)}
              </span>
            </div>
          </div>

          {/* Operational & Optional Stats */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="border border-line bg-paper p-3.5 text-xs">
              <h4 className="mb-2 flex items-center gap-1.5 font-signboard text-sm font-extrabold text-brand">
                <Users className="size-3.5" /> PASSENGER &amp; ROUTE DETAILS
              </h4>
              <div className="space-y-1.5 text-muted">
                <div className="flex justify-between">
                  <span>Operation Mode</span>
                  <strong className="text-ink uppercase">{trip.tripType ?? "Legacy"}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Starting Load</span>
                  <strong className="font-mono text-ink">
                    {trip.passengerLoad !== null ? `${trip.passengerLoad} pax` : "Not tracked"}
                  </strong>
                </div>
                {trip.tripType === "full" && (
                  <div className="flex justify-between">
                    <span>Sabit Count</span>
                    <strong className="font-mono text-ink">+{trip.sabitCount}</strong>
                  </div>
                )}
                {trip.tripType === "custom" && (
                  <div className="flex justify-between">
                    <span>Ending Onboard</span>
                    <strong className="font-mono text-ink">
                      {trip.endingPassengerLoad ?? "—"} pax
                    </strong>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Corridor</span>
                  <strong className="text-ink uppercase">
                    {trip.routeId} ({trip.direction})
                  </strong>
                </div>
              </div>
            </div>

            <div className="border border-line bg-paper p-3.5 text-xs">
              <h4 className="mb-2 flex items-center gap-1.5 font-signboard text-sm font-extrabold text-brand">
                <Clock className="size-3.5" /> PROGRESSION &amp; HIRED STAFF
              </h4>
              <div className="space-y-1.5 text-muted">
                <div className="flex justify-between">
                  <span>EXP Observed</span>
                  <strong className="font-mono text-ink">
                    {trip.expDelta !== null
                      ? `${formatSignedNumber(trip.expDelta)} (${trip.startingExp} → ${trip.endingExp})`
                      : "Not tracked"}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Reputation Observed</span>
                  <strong className="font-mono text-ink">
                    {trip.reputationDelta !== null
                      ? `${formatSignedNumber(trip.reputationDelta)} (${trip.startingReputation} → ${trip.endingReputation})`
                      : "Not tracked"}
                  </strong>
                </div>
                {trip.staff.length === 0 ? (
                  <div className="flex justify-between">
                    <span>Hired Help</span>
                    <span className="text-muted">None</span>
                  </div>
                ) : (
                  trip.staff.map((s) => (
                    <div key={s.type} className="border-t border-line pt-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-ink capitalize">
                          {s.type} ({s.basis})
                        </span>
                        <strong className="font-mono text-discount">
                          −₱{s.payment.toLocaleString()}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between text-[10px]">
                        <span>{s.note || "No note"}</span>
                        <Badge variant={s.alreadyDeducted ? "cream" : "warning"}>
                          {s.alreadyDeducted ? "ALREADY IN CASH" : "DEDUCTED FROM NET"}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Custom Stop Logs Timeline */}
          {trip.stopLogs.length > 0 && (
            <div className="border border-line bg-paper p-3.5">
              <h4 className="mb-2.5 flex items-center gap-1.5 font-signboard text-sm font-extrabold text-brand">
                <MapPin className="size-3.5" /> LOGGED STOP TIMELINE ({trip.stopLogs.length})
              </h4>
              <div className="flex flex-wrap items-center gap-2">
                {trip.stopLogs.map((stop, idx) => (
                  <div key={stop.name} className="flex items-center gap-1.5">
                    <div className="border border-line bg-cream px-2.5 py-1.5 text-xs">
                      <span className="mr-1.5 bg-brand px-1 py-0.5 font-mono text-[9px] font-extrabold text-white">
                        {stop.code || "ST"}
                      </span>
                      <strong className="text-ink">{stop.label}</strong>
                      <span className="ml-1.5 text-[10px] text-muted">
                        {stop.passengerLoad !== null ? `${stop.passengerLoad} pax · ` : ""}
                        {formatTime(stop.reachedAt)}
                      </span>
                    </div>
                    {idx < trip.stopLogs.length - 1 && (
                      <ArrowRight className="size-3.5 text-muted" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <div className="flex gap-2">
            {onEdit && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onEdit(trip);
                }}
              >
                <Pencil className="size-3.5" />
                <span>EDIT RECORD</span>
              </Button>
            )}
            {onDelete && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  onClose();
                  onDelete(trip);
                }}
              >
                <Trash2 className="size-3.5" />
                <span>DELETE</span>
              </Button>
            )}
          </div>
          <Button variant="primary" size="sm" onClick={onClose}>
            CLOSE
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function EditTripModal({
  trip,
  onClose
}: {
  trip: TripRecord | null;
  onClose: () => void;
}) {
  const fareMatrix = useFareStore((s) => s.fareMatrix);
  const editTrip = useTripsStore((s) => s.editTrip);
  const addToast = useUiStore((s) => s.addToast);

  const [originStop, setOriginStop] = useState("");
  const [destStop, setDestStop] = useState("");
  const [vehicleId, setVehicleId] = useState(JEEPS[0].id);
  const [startCash, setStartCash] = useState("");
  const [endCash, setEndCash] = useState("");
  const [startCoins, setStartCoins] = useState("");
  const [endCoins, setEndCoins] = useState("");
  const [startExp, setStartExp] = useState("");
  const [endExp, setEndExp] = useState("");
  const [startRep, setStartRep] = useState("");
  const [endRep, setEndRep] = useState("");

  const [condPay, setCondPay] = useState("");
  const [condBasis, setCondBasis] = useState<StaffBasis>("per-trip");
  const [condNote, setCondNote] = useState("");
  const [condDeducted, setCondDeducted] = useState(false);

  const [barkPay, setBarkPay] = useState("");
  const [barkBasis, setBarkBasis] = useState<StaffBasis>("per-trip");
  const [barkNote, setBarkNote] = useState("");
  const [barkDeducted, setBarkDeducted] = useState(false);

  useEffect(() => {
    if (!trip) return;
    setOriginStop(trip.originStop || trip.origin);
    setDestStop(trip.destinationStop || trip.destination);
    setVehicleId(trip.vehicleId);
    setStartCash(String(trip.startingCash));
    setEndCash(String(trip.endingCash ?? trip.startingCash));
    setStartCoins(String(trip.startingCoins));
    setEndCoins(String(trip.endingCoins ?? trip.startingCoins));
    setStartExp(trip.startingExp !== null ? String(trip.startingExp) : "");
    setEndExp(trip.endingExp !== null ? String(trip.endingExp) : "");
    setStartRep(trip.startingReputation !== null ? String(trip.startingReputation) : "");
    setEndRep(trip.endingReputation !== null ? String(trip.endingReputation) : "");

    const cond = trip.staff.find((s) => s.type === "conductor");
    const bark = trip.staff.find((s) => s.type === "barker");
    setCondPay(cond ? String(cond.payment) : "");
    setCondBasis(cond?.basis ?? "per-trip");
    setCondNote(cond?.note ?? "");
    setCondDeducted(cond?.alreadyDeducted === true);

    setBarkPay(bark ? String(bark.payment) : "");
    setBarkBasis(bark?.basis ?? "per-trip");
    setBarkNote(bark?.note ?? "");
    setBarkDeducted(bark?.alreadyDeducted === true);
  }, [trip]);

  if (!trip) return null;

  const route = getRouteByLineDirection(fareMatrix, trip.routeId, trip.direction);
  const stationOptions = route.stations;

  const handleSave = async () => {
    const sCash = parseRequiredNonNegativeInt(startCash);
    const eCash = parseRequiredNonNegativeInt(endCash);
    const sCoins = parseRequiredNonNegativeInt(startCoins);
    const eCoins = parseRequiredNonNegativeInt(endCoins);
    if ([sCash, eCash, sCoins, eCoins].some((v) => v === null)) {
      addToast("Cash and Coins are required when correcting a trip.", "error", 6000);
      return;
    }

    const sExp = parseOptionalNonNegativeInt(startExp);
    const eExp = parseOptionalNonNegativeInt(endExp);
    const sRep = parseOptionalNonNegativeInt(startRep);
    const eRep = parseOptionalNonNegativeInt(endRep);
    if ((sExp === null) !== (eExp === null) || (sRep === null) !== (eRep === null)) {
      addToast("Enter both starting and ending values for optional stats, or leave both blank.", "error", 6000);
      return;
    }

    const staff: StaffEntry[] = [];
    const cPay = parseOptionalNonNegativeInt(condPay);
    const bPay = parseOptionalNonNegativeInt(barkPay);
    if (cPay !== null) {
      staff.push({
        type: "conductor",
        payment: cPay,
        basis: condBasis,
        note: condNote.trim(),
        alreadyDeducted: condDeducted
      });
    }
    if (bPay !== null) {
      staff.push({
        type: "barker",
        payment: bPay,
        basis: barkBasis,
        note: barkNote.trim(),
        alreadyDeducted: barkDeducted
      });
    }

    const originMeta = stationOptions.find((s) => s.name === originStop);
    const destMeta = stationOptions.find((s) => s.name === destStop);

    await editTrip(trip.id, {
      origin: originMeta?.label ?? originStop,
      destination: destMeta?.label ?? destStop,
      originStop,
      destinationStop: destStop,
      vehicleId,
      startingCash: sCash!,
      endingCash: eCash!,
      startingCoins: sCoins!,
      endingCoins: eCoins!,
      startingExp: sExp,
      endingExp: eExp,
      startingReputation: sRep,
      endingReputation: eRep,
      staff
    });

    addToast("Trip record updated and metrics recalculated.", "success");
    onClose();
  };

  return (
    <Dialog open={Boolean(trip)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent maxWidthClass="max-w-xl">
        <DialogHeader
          kicker="LOGBOOK CORRECTION"
          title="EDIT TRIP RECORD"
          subtitle="UPDATE STOPS, WALLET VALUES, OR STAFF FEES"
        />
        <DialogBody>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold text-muted">ORIGIN STOP</span>
              {stationOptions.some((s) => s.name === originStop) ? (
                <FieldSelect value={originStop} onChange={(e) => setOriginStop(e.target.value)}>
                  {stationOptions.map((st) => (
                    <option key={st.name} value={st.name}>
                      {st.code} · {st.label}
                    </option>
                  ))}
                </FieldSelect>
              ) : (
                <FieldInput value={originStop} onChange={(e) => setOriginStop(e.target.value)} />
              )}
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold text-muted">DESTINATION STOP</span>
              {stationOptions.some((s) => s.name === destStop) ? (
                <FieldSelect value={destStop} onChange={(e) => setDestStop(e.target.value)}>
                  {stationOptions.map((st) => (
                    <option key={st.name} value={st.name}>
                      {st.code} · {st.label}
                    </option>
                  ))}
                </FieldSelect>
              ) : (
                <FieldInput value={destStop} onChange={(e) => setDestStop(e.target.value)} />
              )}
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-extrabold text-muted">VEHICLE (JEEP)</span>
            <FieldSelect value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
              {JEEPS.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.name} (Cap {j.capacity})
                </option>
              ))}
            </FieldSelect>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold text-muted">STARTING CASH</span>
              <FieldInput type="number" min={0} value={startCash} onChange={(e) => setStartCash(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold text-muted">ENDING CASH</span>
              <FieldInput type="number" min={0} value={endCash} onChange={(e) => setEndCash(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold text-muted">STARTING COINS</span>
              <FieldInput type="number" min={0} value={startCoins} onChange={(e) => setStartCoins(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold text-muted">ENDING COINS</span>
              <FieldInput type="number" min={0} value={endCoins} onChange={(e) => setEndCoins(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold text-muted">STARTING EXP</span>
              <FieldInput type="number" min={0} value={startExp} onChange={(e) => setStartExp(e.target.value)} placeholder="Untracked" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold text-muted">ENDING EXP</span>
              <FieldInput type="number" min={0} value={endExp} onChange={(e) => setEndExp(e.target.value)} placeholder="Untracked" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold text-muted">STARTING REPUTATION</span>
              <FieldInput type="number" min={0} value={startRep} onChange={(e) => setStartRep(e.target.value)} placeholder="Untracked" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold text-muted">ENDING REPUTATION</span>
              <FieldInput type="number" min={0} value={endRep} onChange={(e) => setEndRep(e.target.value)} placeholder="Untracked" />
            </label>
          </div>

          {/* Staff Edit */}
          <div className="grid grid-cols-1 gap-3 border-t border-line pt-3 sm:grid-cols-2">
            <div className="space-y-2 border border-line bg-paper p-3">
              <span className="block text-[10px] font-extrabold text-brand">CONDUCTOR FEE</span>
              <FieldInput type="number" min={0} value={condPay} onChange={(e) => setCondPay(e.target.value)} placeholder="Blank = none" />
              <FieldSelect value={condBasis} onChange={(e) => setCondBasis(e.target.value as StaffBasis)}>
                <option value="per-trip">Per Trip</option>
                <option value="per-term">Per Term</option>
                <option value="custom">Custom</option>
              </FieldSelect>
              <FieldInput value={condNote} onChange={(e) => setCondNote(e.target.value)} placeholder="Optional note" />
              <label className="flex items-center gap-2 text-[10px] font-bold text-muted">
                <input type="checkbox" checked={condDeducted} onChange={(e) => setCondDeducted(e.target.checked)} className="accent-brand" />
                Already reflected in ending Cash
              </label>
            </div>

            <div className="space-y-2 border border-line bg-paper p-3">
              <span className="block text-[10px] font-extrabold text-brand">BARKER FEE</span>
              <FieldInput type="number" min={0} value={barkPay} onChange={(e) => setBarkPay(e.target.value)} placeholder="Blank = none" />
              <FieldSelect value={barkBasis} onChange={(e) => setBarkBasis(e.target.value as StaffBasis)}>
                <option value="per-trip">Per Trip</option>
                <option value="per-term">Per Term</option>
                <option value="custom">Custom</option>
              </FieldSelect>
              <FieldInput value={barkNote} onChange={(e) => setBarkNote(e.target.value)} placeholder="Optional note" />
              <label className="flex items-center gap-2 text-[10px] font-bold text-muted">
                <input type="checkbox" checked={barkDeducted} onChange={(e) => setBarkDeducted(e.target.checked)} className="accent-brand" />
                Already reflected in ending Cash
              </label>
            </div>
          </div>

          <Button variant="primary" size="lg" className="w-full" onClick={handleSave}>
            <Save className="size-4" />
            <span>SAVE CORRECTIONS</span>
          </Button>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteTripConfirmModal({
  trip,
  onClose
}: {
  trip: TripRecord | null;
  onClose: () => void;
}) {
  const deleteTrip = useTripsStore((s) => s.deleteTrip);
  const addToast = useUiStore((s) => s.addToast);

  if (!trip) return null;

  const handleConfirm = async () => {
    await deleteTrip(trip.id);
    addToast("Trip deleted. Overview and analytics recalculated.", "success");
    onClose();
  };

  return (
    <Dialog open={Boolean(trip)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent maxWidthClass="max-w-md">
        <DialogHeader
          kicker="DEVICE-LOCAL REMOVAL"
          title="DELETE TRIP RECORD?"
          subtitle="RECALCULATES OVERVIEW & HISTORY"
        />
        <DialogBody>
          <div className="border-l-4 border-discount bg-paper p-3.5">
            <strong className="font-signboard block text-lg font-extrabold text-ink">
              {trip.origin} → {trip.destination}
            </strong>
            <span className="text-xs text-muted">
              {formatDateShort(trip.startedAt)} · {formatTime(trip.startedAt)} ·{" "}
              {formatDuration(trip.durationMs)}
            </span>
          </div>
          <p className="text-xs text-muted">
            Deleting this trip removes it from IndexedDB on this device and updates your latest player
            stats if it was the most recent trip.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="lg" onClick={onClose}>
              KEEP RECORD
            </Button>
            <Button variant="dangerSolid" size="lg" onClick={handleConfirm}>
              DELETE TRIP
            </Button>
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
