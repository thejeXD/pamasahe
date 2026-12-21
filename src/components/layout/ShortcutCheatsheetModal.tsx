import { Keyboard, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { SHORTCUT_DEFINITIONS } from "@/domain/shortcuts/defaultShortcuts";
import { formatComboDisplay } from "@/domain/shortcuts/shortcutEngine";
import type { ShortcutCategory } from "@/domain/shortcuts/shortcutTypes";
import { useShortcutsStore } from "@/stores/useShortcutsStore";
import { useUiStore } from "@/stores/useUiStore";

const CATEGORY_LABELS: Record<ShortcutCategory, string> = {
  navigation: "SECTIONS & NAVIGATION",
  routes: "CORRIDORS & DIRECTION",
  stops: "SAKAYAN & BABAAN STOPS",
  fares: "FARE GUIDE MODES",
  passengers: "PASSENGER MULTIPLIER"
};

export function ShortcutCheatsheetModal() {
  const open = useUiStore((s) => s.showShortcutCheatsheet);
  const setOpen = useUiStore((s) => s.setShowShortcutCheatsheet);
  const navigate = useUiStore((s) => s.navigate);
  const bindings = useShortcutsStore((s) => s.bindings);
  const enabled = useShortcutsStore((s) => s.enabled);

  const categories: ShortcutCategory[] = ["navigation", "routes", "stops", "fares", "passengers"];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent maxWidthClass="max-w-3xl">
        <DialogHeader
          kicker="DESKTOP & LAPTOP CONTROLS"
          title="KEYBOARD SHORTCUTS"
          subtitle={
            enabled
              ? "Active outside text inputs • Customize anytime in Settings"
              : "Keyboard shortcuts are currently paused in Settings"
          }
        />
        <DialogBody>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {categories.map((cat) => {
              const items = SHORTCUT_DEFINITIONS.filter((d) => d.category === cat);
              return (
                <div key={cat} className="border border-line bg-paper p-3.5">
                  <h3 className="mb-2.5 flex items-center gap-2 border-b border-line pb-1.5 font-signboard text-sm font-extrabold tracking-wider text-brand">
                    <Keyboard className="size-3.5 text-kalsada-strong" />
                    {CATEGORY_LABELS[cat]}
                  </h3>
                  <ul className="space-y-2">
                    {items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-medium text-ink">{item.label}</span>
                        <kbd className="kbd-cap">{formatComboDisplay(bindings[item.id])}</kbd>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setOpen(false);
              navigate("settings", { settingsTab: "shortcuts" });
            }}
          >
            <Settings className="size-3.5" />
            <span>CUSTOMIZE SHORTCUTS</span>
          </Button>
          <Button variant="primary" size="sm" onClick={() => setOpen(false)}>
            CLOSE
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
