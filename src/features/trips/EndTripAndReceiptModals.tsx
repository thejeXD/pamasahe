import { useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { FieldInput } from "@/components/ui/primitives";
import { getRouteByLineDirection } from "@/domain/routes/fareEngine";
import {
  formatDuration,
  formatSignedCurrency,
  formatSignedNumber,
  formatTime,
  parseRequiredNonNegativeInt
} from "@/domain/trips/tripMath";
import type { StaffEntry, TripRecord } from "@/domain/trips/tripTypes";
import { cn } from "@/lib/cn";
import { useFareStore } from "@/stores/useFareStore";
import { useTripsStore } from "@/stores/useTripsStore";
import { useUiStore } from "@/stores/useUiStore";

interface EndTripModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trip: TripRecord;
  onCompleted: (completed: TripRecord) => void;
}

export function EndTripModal({ open, onOpenChange, trip, onCompleted }: EndTripModalProps) {
  const fareMatrix = useFareStore((s) => s.fareMatrix);
  const completeActiveTrip = useTripsStore((s) => s.completeActiveTrip);
  const addToast = useUiStore((s) => s.addToast);

  const [endCash, setEndCash] = useState(String(trip.startingCash));
  const [endCoins, setEndCoins] = useState(String(trip.startingCoins));
  const [endExp, setEndExp] = useState(trip.startingExp !== null ? String(trip.startingExp) : "");
  const [endRep, setEndRep] = useState(
    trip.startingReputation !== null ? String(trip.startingReputation) : ""
  );
  const [staffTreatment, setStaffTreatment] = useState<Record<string, "yes" | "no" | undefined>>({});
  const [warningText, setWarningText] = useState<string | null>(null);
  const [warningArmed, setWarningArmed] = useState(false);

  useEffect(() => {
    if (open) {
      setEndCash(String(trip.startingCash));
      setEndCoins(String(trip.startingCoins));
      setEndExp(trip.startingExp !== null ? String(trip.startingExp) : "");
      setEndRep(trip.startingReputation !== null ? String(trip.startingReputation) : "");
      setStaffTreatment({});
      setWarningText(null);
      setWarningArmed(false);
    }
  }, [open, trip]);

  const parsedCash = parseRequiredNonNegativeInt(endCash);
  const parsedCoins = parseRequiredNonNegativeInt(endCoins);
  const parsedExp = trip.startingExp !== null ? parseRequiredNonNegativeInt(endExp) : null;
  const parsedRep = trip.startingReputation !== null ? parseRequiredNonNegativeInt(endRep) : null;

  const cashDelta = parsedCash === null ? null : parsedCash - trip.startingCash;
  const coinDelta = parsedCoins === null ? null : parsedCoins - trip.startingCoins;
  const totalStaffExpenses = trip.staff.reduce((sum, item) => sum + item.payment, 0);

  const treatmentComplete = trip.staff.every((s) => staffTreatment[s.type] === "yes" || staffTreatment[s.type] === "no");
  const unreflectedExpenses = trip.staff.reduce(
    (sum, s) => sum + (staffTreatment[s.type] === "no" ? s.payment : 0),
    0
  );
  const adjustedNet = cashDelta === null || !treatmentComplete ? null : cashDelta - unreflectedExpenses;

  const handleSave = async () => {
    if (parsedCash === null || parsedCoins === null) {
      addToast("Ending Cash and Coins are required.", "error", 6000);
      return;
    }
    if (trip.startingExp !== null && parsedExp === null) {
      addToast("Enter ending EXP to match your tracked starting EXP.", "error", 6000);
      return;
    }
    if (trip.startingReputation !== null && parsedRep === null) {
      addToast("Enter ending Reputation to match your tracked starting Reputation.", "error", 6000);
      return;
    }
    if (!treatmentComplete) {
      addToast("Select whether each hired staff payment was already deducted from Cash.", "error", 6000);
      return;
    }

    const warnings: string[] = [];
    if (parsedCash === 0 && trip.startingCash >= 1000) {
      warnings.push(
        `Ending Cash is ₱0, recording a ₱${trip.startingCash.toLocaleString()} decrease.`
      );
    }
    if (parsedCoins === 0 && trip.startingCoins >= 100) {
      warnings.push(
        `Ending Coins are 0, recording a ${trip.startingCoins.toLocaleString()} decrease.`
      );
    }
    if (warnings.length > 0 && !warningArmed) {
      setWarningText(`${warnings.join(" ")} Is this correct?`);
      setWarningArmed(true);
      return;
    }

    const finalStaff: StaffEntry[] = trip.staff.map((item) => ({
      ...item,
      alreadyDeducted: staffTreatment[item.type] === "yes"
    }));

    const route = getRouteByLineDirection(fareMatrix, trip.routeId, trip.direction);
    const destMeta = route.stations.find((s) => s.name === trip.destinationStop);

    const completed = await completeActiveTrip({
      endingCash: parsedCash,
      endingCoins: parsedCoins,
      endingExp: parsedExp,
      endingReputation: parsedRep,
      staff: finalStaff,
      finalDestinationMeta: destMeta
    });

    if (completed) {
      onOpenChange(false);
      onCompleted(completed);
      addToast("Biyahe completed and saved to local logbook.", "success");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent maxWidthClass="max-w-xl">
        <DialogHeader
          kicker="COMPLETE BIYAHE"
          title="ENTER ENDING STATS"
          subtitle="REVIEW OBSERVED DELTAS BEFORE SAVING"
        />
        <DialogBody>
          <div className="border-l-4 border-brand bg-paper p-3.5">
            <span className="text-[9px] font-extrabold tracking-widest text-muted">
              COMPLETING ROUTE
            </span>
            <strong className="font-signboard block text-lg font-extrabold text-ink">
              {trip.origin} ➔ {trip.destination}
            </strong>
            <div className="mt-1 flex flex-wrap gap-x-3 text-[11px] font-medium text-muted">
              <span>Started {formatTime(trip.startedAt)}</span>
              <span>Elapsed {formatDuration(Date.now() - trip.startedAt)}</span>
              <span>
                Baseline: <strong className="text-ink">₱{trip.startingCash.toLocaleString()}</strong> ·{" "}
                <strong className="text-ink">{trip.startingCoins} Coins</strong>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold tracking-wider text-muted">
                ENDING CASH *
              </span>
              <FieldInput
                type="number"
                min={0}
                step={10}
                value={endCash}
                onChange={(e) => {
                  setEndCash(e.target.value);
                  setWarningArmed(false);
                  setWarningText(null);
                }}
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold tracking-wider text-muted">
                ENDING COINS *
              </span>
              <FieldInput
                type="number"
                min={0}
                step={1}
                value={endCoins}
                onChange={(e) => {
                  setEndCoins(e.target.value);
                  setWarningArmed(false);
                  setWarningText(null);
                }}
              />
            </label>

            {trip.startingExp !== null && (
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-extrabold tracking-wider text-muted">
                  ENDING EXP *
                </span>
                <FieldInput
                  type="number"
                  min={0}
                  value={endExp}
                  onChange={(e) => setEndExp(e.target.value)}
                />
              </label>
            )}

            {trip.startingReputation !== null && (
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-extrabold tracking-wider text-muted">
                  ENDING REPUTATION *
                </span>
                <FieldInput
                  type="number"
                  min={0}
                  value={endRep}
                  onChange={(e) => setEndRep(e.target.value)}
                />
              </label>
            )}
          </div>

          {/* Per-Staff Payment Treatment */}
          {trip.staff.length > 0 && (
            <div className="border border-warning bg-warning-soft p-3.5">
              <h3 className="font-signboard text-sm font-extrabold text-ink">
                HIRED HELP PAYMENT TREATMENT
              </h3>
              <p className="mt-0.5 text-[11px] text-amber-950/80">
                Was each staff fee already deducted from the Ending Cash entered above?
              </p>
              <div className="mt-3 space-y-3">
                {trip.staff.map((item) => (
                  <fieldset key={item.type} className="border-t border-amber-300/70 pt-2.5">
                    <legend className="mb-1.5 flex w-full items-center justify-between text-xs font-extrabold">
                      <span className="uppercase">{item.type}</span>
                      <span className="font-mono text-brand">
                        ₱{item.payment.toLocaleString()} ({item.basis})
                      </span>
                    </legend>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {(
                        [
                          { val: "yes", label: "YES, ALREADY PAID" },
                          { val: "no", label: "NO, DEDUCT FROM NET" }
                        ] as const
                      ).map((opt) => (
                        <label
                          key={opt.val}
                          className={cn(
                            "flex min-h-10 cursor-pointer items-center gap-2 border px-3 text-[10px] font-extrabold",
                            staffTreatment[item.type] === opt.val
                              ? "border-brand bg-paper text-brand"
                              : "border-line bg-paper/70 text-muted"
                          )}
                        >
                          <input
                            type="radio"
                            name={`staffTreatment_${item.type}`}
                            checked={staffTreatment[item.type] === opt.val}
                            onChange={() =>
                              setStaffTreatment((prev) => ({ ...prev, [item.type]: opt.val }))
                            }
                            className="accent-brand"
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
              </div>
            </div>
          )}

          {/* Live Delta Preview */}
          <div className="grid grid-cols-2 divide-x divide-line border border-line bg-paper">
            <div className="p-3">
              <span className="block text-[9px] font-extrabold tracking-wider text-muted">
                WALLET CHANGE
              </span>
              <strong
                className={cn(
                  "mt-0.5 block font-mono text-lg font-extrabold",
                  cashDelta !== null && cashDelta < 0 ? "text-discount" : "text-success"
                )}
              >
                {cashDelta === null ? "—" : formatSignedCurrency(cashDelta)}
              </strong>
            </div>
            <div className="p-3">
              <span className="block text-[9px] font-extrabold tracking-wider text-muted">
                COIN CHANGE
              </span>
              <strong
                className={cn(
                  "mt-0.5 block font-mono text-lg font-extrabold",
                  coinDelta !== null && coinDelta < 0 ? "text-discount" : "text-brand"
                )}
              >
                {coinDelta === null ? "—" : `${formatSignedNumber(coinDelta)} Coins`}
              </strong>
            </div>
          </div>

          <div className="divide-y divide-line border border-line bg-cream text-xs">
            <div className="flex items-center justify-between px-3 py-2">
              <span className="text-[10px] font-extrabold text-muted">RECORDED STAFF EXPENSES</span>
              <strong className="font-mono">−₱{totalStaffExpenses.toLocaleString()}</strong>
            </div>
            <div className="flex items-center justify-between px-3 py-2">
              <span className="text-[10px] font-extrabold text-muted">ADJUSTED NET</span>
              <strong
                className={cn(
                  "font-mono text-sm font-extrabold",
                  adjustedNet !== null && adjustedNet < 0 ? "text-discount" : "text-success"
                )}
              >
                {adjustedNet === null ? "Select staff treatment" : formatSignedCurrency(adjustedNet)}
              </strong>
            </div>
            {trip.startingExp !== null && (
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-[10px] font-extrabold text-muted">EXP DELTA</span>
                <strong className="font-mono">
                  {parsedExp === null ? "—" : formatSignedNumber(parsedExp - trip.startingExp)}
                </strong>
              </div>
            )}
            {trip.startingReputation !== null && (
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-[10px] font-extrabold text-muted">REPUTATION DELTA</span>
                <strong className="font-mono">
                  {parsedRep === null
                    ? "—"
                    : formatSignedNumber(parsedRep - trip.startingReputation)}
                </strong>
              </div>
            )}
          </div>

          {warningText && (
            <div
              role="alert"
              className="flex items-start gap-2.5 border-l-4 border-warning bg-warning-soft p-3 text-xs font-bold text-amber-950"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
              <span>{warningText}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
              GO BACK
            </Button>
            <Button variant="primary" size="lg" onClick={handleSave}>
              <span>{warningArmed ? "YES, SAVE TRIP" : "SAVE TRIP"}</span>
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

export function TripReceiptModal({
  trip,
  onClose
}: {
  trip: TripRecord | null;
  onClose: () => void;
}) {
  if (!trip) return null;
  const serial = String(trip.id).replace(/\D/g, "").slice(-5).padStart(5, "0");

  return (
    <Dialog open={Boolean(trip)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent maxWidthClass="max-w-lg">
        <DialogHeader
          kicker="BIYAHE RECORDED"
          title="TRIP RECEIPT"
          subtitle="SAVED TO LOCAL INDEXEDDB LOGBOOK"
        />
        <DialogBody>
          <div className="ticket-stub mx-1 overflow-hidden">
            <div className="flex items-center justify-between border-b border-dashed border-line bg-kalsada-soft px-4 py-2 text-[10px] font-extrabold tracking-[0.14em] text-brand">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-success" />
                PAMASAHE TICKET STUB
              </span>
              <strong className="font-mono">TRIP #{serial}</strong>
            </div>

            <div className="divide-y divide-line bg-paper text-xs">
              <div className="flex items-center justify-between gap-2 px-4 py-2.5">
                <span className="text-[10px] font-extrabold text-muted">ROUTE</span>
                <strong className="font-signboard text-base font-extrabold text-ink">
                  {trip.origin} ➔ {trip.destination}
                </strong>
              </div>
              <div className="flex items-center justify-between gap-2 px-4 py-2.5">
                <span className="text-[10px] font-extrabold text-muted">DURATION</span>
                <strong className="font-mono font-bold text-ink">
                  {formatDuration(trip.durationMs)}
                </strong>
              </div>
              <div className="flex items-center justify-between gap-2 px-4 py-2.5">
                <span className="text-[10px] font-extrabold text-muted">CASH PROGRESSION</span>
                <div className="text-right">
                  <span className="block font-mono text-[11px] text-muted">
                    ₱{trip.startingCash.toLocaleString()} → ₱{(trip.endingCash ?? 0).toLocaleString()}
                  </span>
                  <strong
                    className={cn(
                      "font-mono text-sm font-extrabold",
                      (trip.walletChange ?? 0) >= 0 ? "text-success" : "text-discount"
                    )}
                  >
                    {formatSignedCurrency(trip.walletChange)} Wallet
                  </strong>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 px-4 py-2.5">
                <span className="text-[10px] font-extrabold text-muted">COINS PROGRESSION</span>
                <div className="text-right">
                  <span className="block font-mono text-[11px] text-muted">
                    {trip.startingCoins} → {trip.endingCoins ?? 0}
                  </span>
                  <strong className="font-mono text-sm font-extrabold text-brand">
                    {formatSignedNumber(trip.coinDelta)} Coins
                  </strong>
                </div>
              </div>
              {trip.staff.length > 0 && (
                <div className="flex items-center justify-between gap-2 px-4 py-2.5">
                  <span className="text-[10px] font-extrabold text-muted">STAFF FEES</span>
                  <span className="font-mono font-bold text-muted">
                    {trip.staff.map((s) => `${s.type} −₱${s.payment.toLocaleString()}`).join(" · ")}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 bg-cream px-4 py-3">
                <span className="text-[10px] font-extrabold text-brand">ADJUSTED NET</span>
                <strong
                  className={cn(
                    "font-mono text-lg font-extrabold",
                    (trip.adjustedNet ?? 0) >= 0 ? "text-success" : "text-discount"
                  )}
                >
                  {formatSignedCurrency(trip.adjustedNet)}
                </strong>
              </div>
              {trip.expDelta !== null && (
                <div className="flex items-center justify-between gap-2 px-4 py-2">
                  <span className="text-[10px] font-extrabold text-muted">EXP GAIN</span>
                  <strong className="font-mono font-bold text-ink">
                    {formatSignedNumber(trip.expDelta)}
                  </strong>
                </div>
              )}
              {trip.reputationDelta !== null && (
                <div className="flex items-center justify-between gap-2 px-4 py-2">
                  <span className="text-[10px] font-extrabold text-muted">REPUTATION GAIN</span>
                  <strong className="font-mono font-bold text-ink">
                    {formatSignedNumber(trip.reputationDelta)}
                  </strong>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 px-4 py-2.5">
                <span className="text-[10px] font-extrabold text-muted">VEHICLE</span>
                <span className="text-right font-semibold text-ink">
                  {trip.vehicleName} (Cap {trip.vehicleCapacity})
                </span>
              </div>
            </div>
          </div>

          <Button variant="primary" size="lg" className="w-full" onClick={onClose}>
            DONE
          </Button>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
