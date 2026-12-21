import { useEffect, useState } from "react";
import { AlertTriangle, Eraser, Keyboard, Monitor, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, SignboardCard, Switch } from "@/components/ui/primitives";
import { SHORTCUT_DEFINITIONS } from "@/domain/shortcuts/defaultShortcuts";
import { eventToShortcutCombo, formatComboDisplay } from "@/domain/shortcuts/shortcutEngine";
import type { ShortcutActionId, ShortcutCategory } from "@/domain/shortcuts/shortcutTypes";
import type { DeviceCapabilities } from "@/hooks/useDeviceCapabilities";
import { cn } from "@/lib/cn";
import { useShortcutsStore } from "@/stores/useShortcutsStore";
import { useUiStore } from "@/stores/useUiStore";

const CATEGORY_ORDER: Array<{ id: ShortcutCategory; title: string }> = [
  { id: "routes", title: "CORRIDORS & DIRECTION" },
  { id: "stops", title: "SAKAYAN & BABAAN STOPS" },
  { id: "fares", title: "FARE GUIDE MODES" },
  { id: "passengers", title: "PASSENGER COUNT (1–5)" },
  { id: "navigation", title: "SECTIONS & NAVIGATION" }
];

export function KeyboardShortcutsTab({ capabilities }: { capabilities: DeviceCapabilities }) {
  const enabled = useShortcutsStore((s) => s.enabled);
  const bindings = useShortcutsStore((s) => s.bindings);
  const conflicts = useShortcutsStore((s) => s.conflicts);
  const setEnabled = useShortcutsStore((s) => s.setEnabled);
  const setBinding = useShortcutsStore((s) => s.setBinding);
  const clearBinding = useShortcutsStore((s) => s.clearBinding);
  const resetBinding = useShortcutsStore((s) => s.resetBinding);
  const resetAllBindings = useShortcutsStore((s) => s.resetAllBindings);

  const setIsRecordingShortcut = useUiStore((s) => s.setIsRecordingShortcut);
  const addToast = useUiStore((s) => s.addToast);

  const [recordingAction, setRecordingAction] = useState<ShortcutActionId | null>(null);

  useEffect(() => {
    setIsRecordingShortcut(recordingAction !== null);
    return () => setIsRecordingShortcut(false);
  }, [recordingAction, setIsRecordingShortcut]);

  useEffect(() => {
    if (!recordingAction) return;

    const handleCapture = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();

      if (event.key === "Escape") {
        setRecordingAction(null);
        return;
      }

      const combo = eventToShortcutCombo(event);
      if (!combo) return; // Modifier only pressed

      const result = setBinding(recordingAction, combo);
      if (!result.ok) {
        addToast(result.error ?? "Shortcut cannot be assigned.", "error", 5000);
        return;
      }

      if (result.conflictActions?.length) {
        addToast(
          `Assigned ${formatComboDisplay(combo)}, but it conflicts with ${result.conflictActions.length} other action(s).`,
          "warning",
          6000
        );
      } else {
        addToast(`Shortcut updated to ${formatComboDisplay(combo)}.`, "success");
      }
      setRecordingAction(null);
    };

    window.addEventListener("keydown", handleCapture, { capture: true });
    return () => window.removeEventListener("keydown", handleCapture, { capture: true });
  }, [recordingAction, setBinding, addToast]);

  if (!capabilities.isKeyboardShortcutsCapable) {
    return (
      <SignboardCard accentColor="var(--color-asphalt)">
        <div className="flex flex-col items-center gap-3 bg-paper p-8 text-center">
          <span className="grid size-12 place-items-center bg-asphalt text-kalsada">
            <Monitor className="size-6" />
          </span>
          <h2 className="font-signboard text-2xl font-extrabold text-brand">
            DESKTOP &amp; LAPTOP KEYBOARD FEATURE
          </h2>
          <p className="max-w-md text-xs leading-relaxed text-muted">
            Customizable keyboard shortcuts are built for physical keyboards on desktops and laptops.
            Connect a hardware keyboard or open PAMASAHE on a desktop/laptop browser to configure
            keybinds.
          </p>
        </div>
      </SignboardCard>
    );
  }

  const conflictCount = Object.keys(conflicts).length;

  return (
    <div className="space-y-4">
      <SignboardCard accentColor="var(--color-brand)">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-cream-deep/80 px-4 py-3.5">
          <div>
            <h2 className="font-signboard flex items-center gap-2 text-lg font-extrabold tracking-wider text-brand">
              <Keyboard className="size-4 text-kalsada-strong" />
              CUSTOMIZABLE KEYBOARD SHORTCUTS
            </h2>
            <p className="text-xs text-muted">
              Switch corridors, sakayan/babaan stops, directions, and sections without touching your mouse.
              Automatically paused inside text inputs and protected from browser-native hotkeys.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-extrabold text-ink">
              <Switch checked={enabled} onCheckedChange={setEnabled} aria-label="Enable keyboard shortcuts" />
              <span>{enabled ? "ENABLED" : "PAUSED"}</span>
            </label>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                resetAllBindings();
                addToast("All keyboard shortcuts restored to defaults.", "success");
              }}
            >
              <RotateCcw className="size-3.5" />
              <span>RESTORE DEFAULTS</span>
            </Button>
          </div>
        </div>

        {conflictCount > 0 && (
          <div
            role="alert"
            className="flex items-start gap-2.5 border-b border-line bg-warning-soft px-4 py-3 text-xs font-bold text-amber-950"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
            <span>
              {conflictCount} shortcut combination{conflictCount > 1 ? "s have" : " has"} conflicting
              assignments. Reassign or unbind duplicates below so every key triggers predictably.
            </span>
          </div>
        )}

        <div className="divide-y divide-line bg-paper">
          {CATEGORY_ORDER.map((category) => {
            const defs = SHORTCUT_DEFINITIONS.filter((d) => d.category === category.id);
            return (
              <div key={category.id} className="p-4">
                <h3 className="mb-3 font-signboard text-sm font-extrabold tracking-[0.1em] text-brand">
                  {category.title}
                </h3>

                <div className="divide-y divide-line/70 border border-line">
                  {defs.map((def) => {
                    const currentCombo = bindings[def.id];
                    const isRecording = recordingAction === def.id;
                    const conflictingIds =
                      currentCombo && conflicts[currentCombo]
                        ? conflicts[currentCombo].filter((id) => id !== def.id)
                        : [];
                    const isModified = currentCombo !== def.defaultCombo;

                    return (
                      <div
                        key={def.id}
                        className={cn(
                          "flex flex-col justify-between gap-2 px-3 py-2.5 sm:flex-row sm:items-center",
                          conflictingIds.length > 0 && "bg-warning-soft/60",
                          isRecording && "bg-sky-50"
                        )}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="text-xs font-extrabold text-ink">{def.label}</strong>
                            {conflictingIds.length > 0 && (
                              <Badge variant="discount">
                                CONFLICT ({conflictingIds.length})
                              </Badge>
                            )}
                            {isModified && !conflictingIds.length && (
                              <Badge variant="kalsada">CUSTOM</Badge>
                            )}
                          </div>
                          <span className="block text-[11px] text-muted">{def.description}</span>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setRecordingAction(isRecording ? null : def.id)}
                            className={cn(
                              "min-h-9 min-w-28 border px-3 font-mono text-xs font-extrabold transition",
                              isRecording
                                ? "border-brand bg-brand text-kalsada"
                                : "border-chrome bg-cream text-ink hover:border-brand"
                            )}
                          >
                            {isRecording ? "PRESS KEYS... (ESC)" : formatComboDisplay(currentCombo)}
                          </button>

                          {currentCombo && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-9"
                              title="Unbind shortcut"
                              aria-label={`Unbind ${def.label}`}
                              onClick={() => clearBinding(def.id)}
                            >
                              <Eraser className="size-3.5" />
                            </Button>
                          )}

                          {isModified && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-9"
                              title={`Reset to default (${formatComboDisplay(def.defaultCombo)})`}
                              aria-label={`Reset ${def.label} to default`}
                              onClick={() => resetBinding(def.id)}
                            >
                              <RotateCcw className="size-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </SignboardCard>
    </div>
  );
}
