import { ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getLineConfig, getRouteByLineDirection } from "@/domain/routes/fareEngine";
import { formatComboDisplay } from "@/domain/shortcuts/shortcutEngine";
import type { ShortcutActionId } from "@/domain/shortcuts/shortcutTypes";
import type { DeviceCapabilities } from "@/hooks/useDeviceCapabilities";
import { cn } from "@/lib/cn";
import { useFareStore } from "@/stores/useFareStore";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useShortcutsStore } from "@/stores/useShortcutsStore";

interface RoutePlacardsProps {
  capabilities: DeviceCapabilities;
}

const LINE_SHORTCUT_MAP: Record<string, ShortcutActionId> = {
  malolos: "route.malolos",
  balagtas: "route.balagtas",
  guiguinto: "route.guiguinto"
};

export function RoutePlacards({ capabilities }: RoutePlacardsProps) {
  const fareMatrix = useFareStore((s) => s.fareMatrix);
  const activeLineKey = useFareStore((s) => s.activeLineKey);
  const isReverse = useFareStore((s) => s.isReverse);
  const setLine = useFareStore((s) => s.setLine);
  const toggleDirection = useFareStore((s) => s.toggleDirection);

  const showHints = useSettingsStore((s) => s.settings.showShortcutHints);
  const bindings = useShortcutsStore((s) => s.bindings);
  const shortcutsEnabled = useShortcutsStore((s) => s.enabled);

  const currentLine = getLineConfig(fareMatrix, activeLineKey);
  const currentRoute = getRouteByLineDirection(fareMatrix, activeLineKey, isReverse);
  const showKbd = capabilities.isKeyboardShortcutsCapable && showHints && shortcutsEnabled;

  return (
    <section aria-label="Transit Line Selector" className="jeepney-board overflow-hidden">
      {/* Windshield Route Placard Strip */}
      <div
        role="tablist"
        aria-label="Choose transit corridor"
        className="flex gap-2.5 overflow-x-auto bg-asphalt/95 p-3 sm:grid sm:grid-cols-3 sm:gap-3"
      >
        {fareMatrix.lines.map((line) => {
          const isActive = line.id === activeLineKey;
          const shortcutId = LINE_SHORTCUT_MAP[line.id];
          const combo = shortcutId ? bindings[shortcutId] : "";
          return (
            <button
              key={line.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setLine(line.id)}
              style={{ ["--placard-color" as string]: line.colorHex }}
              className={cn(
                "group relative flex min-h-20 min-w-44 flex-1 flex-col items-center justify-center overflow-hidden border-2 px-4 pt-3 pb-3.5 text-center transition sm:min-w-0",
                isActive
                  ? "-translate-y-0.5 border-kalsada bg-cream shadow-[0_6px_16px_rgba(0,0,0,0.35)]"
                  : "border-asphalt-soft bg-asphalt-elevated text-chrome hover:border-chrome/60 hover:bg-asphalt-soft"
              )}
            >
              {/* Route code stamp */}
              <span
                className="absolute top-2 left-2 grid size-6 place-items-center font-mono text-[10px] font-extrabold text-white"
                style={{ backgroundColor: line.colorHex }}
              >
                {line.code}
              </span>

              {showKbd && combo && (
                <kbd
                  className={cn(
                    "absolute top-2 right-2 rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold",
                    isActive
                      ? "border-line bg-paper text-asphalt"
                      : "border-white/15 bg-black/30 text-chrome/80"
                  )}
                >
                  {formatComboDisplay(combo)}
                </kbd>
              )}

              <strong
                className={cn(
                  "font-signboard mt-1 text-2xl leading-none font-extrabold tracking-[0.09em] sm:text-3xl",
                  isActive ? "text-asphalt" : "text-white"
                )}
                style={isActive ? { color: line.colorHex } : undefined}
              >
                {line.name.replace(" LINE", "")}
              </strong>
              <span
                className={cn(
                  "mt-1 text-[9px] font-extrabold tracking-[0.15em]",
                  isActive ? "text-muted" : "text-chrome/70"
                )}
              >
                {line.corridorLabel}
              </span>

              {/* Signature jeepney bottom enamel stripe */}
              <span
                aria-hidden="true"
                className="absolute right-0 bottom-0 left-0 h-1.5"
                style={{ backgroundColor: line.colorHex }}
              />
            </button>
          );
        })}
      </div>

      {/* Direction Control Banner */}
      <div className="flex flex-col items-stretch justify-between gap-3 border-t border-line bg-cream px-4 py-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="grid size-9 shrink-0 place-items-center font-mono text-xs font-extrabold text-white shadow-sm"
            style={{ backgroundColor: currentLine.colorHex }}
          >
            {currentLine.code}
          </span>
          <div className="min-w-0">
            <div className="font-signboard truncate text-lg font-extrabold tracking-[0.06em] text-ink sm:text-xl">
              {currentRoute.directionLabel}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10px] font-bold tracking-[0.1em] text-muted uppercase">
              <span className="inline-block h-1 w-3 bg-kalsada" aria-hidden="true" />
              <span>
                TERMINAL ORIGIN: <strong className="text-brand">{currentRoute.originDisplay}</strong>
              </span>
            </div>
          </div>
        </div>

        <Button
          variant="asphalt"
          size="md"
          onClick={toggleDirection}
          aria-label="Reverse Route Direction (Balik Biyahe)"
          className="shrink-0"
        >
          <ArrowLeftRight className="size-4 text-kalsada" />
          <span>BALIK BIYAHE</span>
          {showKbd && bindings["route.reverse"] && (
            <kbd className="ml-1 rounded border border-white/20 bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-kalsada">
              {formatComboDisplay(bindings["route.reverse"])}
            </kbd>
          )}
        </Button>
      </div>
    </section>
  );
}
