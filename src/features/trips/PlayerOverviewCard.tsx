import { useEffect, useState } from "react";
import { Edit3, Eraser, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { FieldInput, SignboardCard } from "@/components/ui/primitives";
import { formatTime, parseOptionalNonNegativeInt } from "@/domain/trips/tripMath";
import { useTripsStore } from "@/stores/useTripsStore";
import { useUiStore } from "@/stores/useUiStore";

export function PlayerOverviewCard() {
  const playerStats = useTripsStore((s) => s.playerStats);
  const updateManualPlayerStats = useTripsStore((s) => s.updateManualPlayerStats);
  const addToast = useUiStore((s) => s.addToast);

  const [open, setOpen] = useState(false);
  const [cash, setCash] = useState("");
  const [coins, setCoins] = useState("");
  const [exp, setExp] = useState("");
  const [reputation, setReputation] = useState("");

  useEffect(() => {
    if (open) {
      setCash(playerStats.cash !== null ? String(playerStats.cash) : "");
      setCoins(playerStats.coins !== null ? String(playerStats.coins) : "");
      setExp(playerStats.exp !== null ? String(playerStats.exp) : "");
      setReputation(playerStats.reputation !== null ? String(playerStats.reputation) : "");
    }
  }, [open, playerStats]);

  const handleSave = async () => {
    const parsedCash = parseOptionalNonNegativeInt(cash);
    const parsedCoins = parseOptionalNonNegativeInt(coins);
    const parsedExp = parseOptionalNonNegativeInt(exp);
    const parsedRep = parseOptionalNonNegativeInt(reputation);

    if (
      (cash.trim() !== "" && parsedCash === null) ||
      (coins.trim() !== "" && parsedCoins === null) ||
      (exp.trim() !== "" && parsedExp === null) ||
      (reputation.trim() !== "" && parsedRep === null)
    ) {
      addToast("All entered player stats must be valid non-negative whole numbers.", "error", 6000);
      return;
    }

    const unchanged =
      parsedCash === playerStats.cash &&
      parsedCoins === playerStats.coins &&
      parsedExp === playerStats.exp &&
      parsedRep === playerStats.reputation;

    if (unchanged) {
      addToast("No player stat values were changed.", "info");
      setOpen(false);
      return;
    }

    await updateManualPlayerStats({
      cash: parsedCash,
      coins: parsedCoins,
      exp: parsedExp,
      reputation: parsedRep
    });
    addToast("Current player stats updated.", "success");
    setOpen(false);
  };

  const statItems = [
    {
      label: "CASH",
      value: playerStats.cash === null ? "—" : `₱${playerStats.cash.toLocaleString()}`
    },
    {
      label: "COINS",
      value: playerStats.coins === null ? "—" : playerStats.coins.toLocaleString()
    },
    {
      label: "EXP",
      value: playerStats.exp === null ? "—" : playerStats.exp.toLocaleString()
    },
    {
      label: "REPUTATION",
      value: playerStats.reputation === null ? "—" : playerStats.reputation.toLocaleString()
    }
  ];

  return (
    <>
      <SignboardCard accentColor="var(--color-brand-strong)" rivets>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-cream-deep/70 px-4 py-3">
          <div>
            <span className="block text-[9px] font-extrabold tracking-[0.16em] text-muted uppercase">
              LATEST RECORDED VALUES
            </span>
            <h2 className="font-signboard border-l-[3px] border-kalsada pl-2 text-lg font-extrabold tracking-[0.07em] text-brand">
              PLAYER OVERVIEW
            </h2>
            <span className="block text-[11px] font-medium text-muted">
              {playerStats.updatedAt
                ? `Last updated ${formatTime(playerStats.updatedAt)} (${playerStats.source ?? "local"})`
                : "No player stats recorded yet"}
            </span>
          </div>

          <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
            <Edit3 className="size-3.5" />
            <span>UPDATE CURRENT STATS</span>
          </Button>
        </div>

        <div className="grid grid-cols-2 divide-x divide-y divide-line bg-paper sm:grid-cols-4 sm:divide-y-0">
          {statItems.map((item) => (
            <div key={item.label} className="flex min-h-20 flex-col items-center justify-center p-3 text-center">
              <strong className="font-mono text-xl font-extrabold tabular-nums text-brand-strong sm:text-2xl">
                {item.value}
              </strong>
              <span className="mt-1 text-[9px] font-extrabold tracking-[0.14em] text-muted">
                {item.label}
              </span>
            </div>
          ))}
        </div>

        {(playerStats.exp === null || playerStats.reputation === null) && (
          <p className="border-t border-line bg-sky-50 px-4 py-2 text-[11px] font-medium text-brand">
            EXP and Reputation tracking are optional. Enter them in your next trip or via Update Current
            Stats to begin logging observed progression.
          </p>
        )}
      </SignboardCard>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent maxWidthClass="max-w-lg">
          <DialogHeader
            kicker="MANUAL SNAPSHOT"
            title="UPDATE CURRENT STATS"
            subtitle="NO TRIP RECORD WILL BE CREATED"
          />
          <DialogBody>
            <p className="text-xs leading-relaxed text-muted">
              Update your latest known in-game values if they changed outside a recorded biyahe. Leave an
              optional field blank to clear it back to untracked.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-extrabold tracking-wider text-muted">CASH</span>
                <FieldInput
                  type="number"
                  min={0}
                  step={10}
                  value={cash}
                  onChange={(e) => setCash(e.target.value)}
                  placeholder="Unknown"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-extrabold tracking-wider text-muted">COINS</span>
                <FieldInput
                  type="number"
                  min={0}
                  step={1}
                  value={coins}
                  onChange={(e) => setCoins(e.target.value)}
                  placeholder="Unknown"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="flex items-center justify-between text-[10px] font-extrabold tracking-wider text-muted">
                  <span>EXP (OPTIONAL)</span>
                  {exp && (
                    <button
                      type="button"
                      onClick={() => setExp("")}
                      className="inline-flex items-center gap-0.5 text-[9px] text-discount hover:underline"
                    >
                      <Eraser className="size-2.5" /> CLEAR
                    </button>
                  )}
                </span>
                <FieldInput
                  type="number"
                  min={0}
                  step={1}
                  value={exp}
                  onChange={(e) => setExp(e.target.value)}
                  placeholder="Untracked"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="flex items-center justify-between text-[10px] font-extrabold tracking-wider text-muted">
                  <span>REPUTATION (OPTIONAL)</span>
                  {reputation && (
                    <button
                      type="button"
                      onClick={() => setReputation("")}
                      className="inline-flex items-center gap-0.5 text-[9px] text-discount hover:underline"
                    >
                      <Eraser className="size-2.5" /> CLEAR
                    </button>
                  )}
                </span>
                <FieldInput
                  type="number"
                  min={0}
                  step={1}
                  value={reputation}
                  onChange={(e) => setReputation(e.target.value)}
                  placeholder="Untracked"
                />
              </label>
            </div>

            <Button variant="primary" size="lg" className="w-full" onClick={handleSave}>
              <Save className="size-4" />
              <span>SAVE CURRENT STATS</span>
            </Button>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}
