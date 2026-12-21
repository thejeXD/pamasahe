import { useEffect, useState } from "react";
import { ArrowRight, Bus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { JEEPS } from "@/domain/vehicles/jeeps";
import { cn } from "@/lib/cn";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useUiStore } from "@/stores/useUiStore";

interface JeepSelectorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function JeepSelectorModal({ open, onOpenChange }: JeepSelectorModalProps) {
  const currentId = useSettingsStore((s) => s.settings.selectedVehicleId);
  const selectVehicle = useSettingsStore((s) => s.selectVehicle);
  const addToast = useUiStore((s) => s.addToast);

  const [draftId, setDraftId] = useState(currentId);

  useEffect(() => {
    if (open) setDraftId(currentId);
  }, [open, currentId]);

  const handleConfirm = () => {
    selectVehicle(draftId);
    const chosen = JEEPS.find((j) => j.id === draftId) ?? JEEPS[0];
    addToast(`${chosen.name} selected · ${chosen.capacity}-passenger capacity.`, "success");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent maxWidthClass="max-w-2xl">
        <DialogHeader
          kicker="GARAGE PRESETS"
          title="WHAT DO YOU DRIVE?"
          subtitle="SELECT YOUR ACTIVE DIESEL N STEEL JEEPNEY"
        />
        <DialogBody>
          <p className="text-xs leading-relaxed text-muted">
            PAMASAHE uses your selected jeepney’s seated capacity for automatic full-route loads, sabit
            limits (up to +3), and custom-trip passenger tracking.
          </p>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {JEEPS.map((jeep) => {
              const isSelected = jeep.id === draftId;
              return (
                <button
                  key={jeep.id}
                  type="button"
                  onClick={() => setDraftId(jeep.id)}
                  className={cn(
                    "flex items-center gap-3 border-2 p-3 text-left transition",
                    isSelected
                      ? "border-brand bg-kalsada-soft/50 shadow-sm"
                      : "border-line bg-paper hover:border-brand/60"
                  )}
                >
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center border",
                      isSelected
                        ? "border-brand bg-brand text-kalsada"
                        : "border-line bg-cream text-muted"
                    )}
                  >
                    <Bus className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong className="block truncate text-xs font-extrabold text-ink">
                      {jeep.name}
                    </strong>
                    <span className="mt-0.5 block text-[10px] font-bold tracking-wider text-muted uppercase">
                      SEATED CAPACITY:{" "}
                      <strong className="font-mono text-brand">{jeep.capacity}</strong>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="border-t border-line pt-3">
            <Button variant="primary" size="lg" className="w-full" onClick={handleConfirm}>
              <span>USE THIS JEEP</span>
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
