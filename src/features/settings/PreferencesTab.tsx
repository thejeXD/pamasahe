import { Sliders } from "lucide-react";
import { FieldSelect, SignboardCard, Switch } from "@/components/ui/primitives";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useUiStore } from "@/stores/useUiStore";

export function PreferencesTab() {
  const settings = useSettingsStore((s) => s.settings);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const addToast = useUiStore((s) => s.addToast);

  return (
    <SignboardCard accentColor="var(--color-brand)">
      <div className="border-b border-line bg-cream-deep/80 px-4 py-3">
        <h2 className="font-signboard flex items-center gap-2 text-lg font-extrabold tracking-wider text-brand">
          <Sliders className="size-4 text-kalsada-strong" />
          INTERFACE &amp; WORKFLOW PREFERENCES
        </h2>
        <p className="text-xs text-muted">
          Saved immediately to browser localStorage on this device.
        </p>
      </div>

      <div className="divide-y divide-line bg-paper">
        <div className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center">
          <div>
            <strong className="block text-xs font-extrabold text-ink">LAYOUT DENSITY</strong>
            <span className="text-xs text-muted">
              Choose comfortable padding or tighter spacing for split-screen gameplay.
            </span>
          </div>
          <FieldSelect
            aria-label="Layout density"
            value={settings.density}
            onChange={(e) => {
              updateSettings({ density: e.target.value as "comfortable" | "compact" });
              addToast("Layout density updated.", "success");
            }}
            className="sm:max-w-48"
          >
            <option value="comfortable">Comfortable</option>
            <option value="compact">Compact (Split-Screen)</option>
          </FieldSelect>
        </div>

        <div className="flex items-center justify-between gap-4 p-4">
          <div>
            <strong className="block text-xs font-extrabold text-ink">
              SHOW DESKTOP SHORTCUT HINTS
            </strong>
            <span className="text-xs text-muted">
              Displays subtle keycap labels on route placards and navigation tabs on desktop/laptop.
            </span>
          </div>
          <Switch
            checked={settings.showShortcutHints}
            onCheckedChange={(checked) => updateSettings({ showShortcutHints: checked })}
            aria-label="Show desktop shortcut hints"
          />
        </div>

        <div className="flex items-center justify-between gap-4 p-4">
          <div>
            <strong className="block text-xs font-extrabold text-ink">
              CONFIRM BEFORE CANCELLING ACTIVE BIYAHE
            </strong>
            <span className="text-xs text-muted">
              Shows a confirmation dialog before discarding an active running trip.
            </span>
          </div>
          <Switch
            checked={settings.confirmBeforeCancelTrip}
            onCheckedChange={(checked) => updateSettings({ confirmBeforeCancelTrip: checked })}
            aria-label="Confirm before cancelling active trip"
          />
        </div>

        <div className="flex items-center justify-between gap-4 p-4">
          <div>
            <strong className="block text-xs font-extrabold text-ink">
              AUTO-DOWNLOAD BACKUP BEFORE DESTRUCTIVE ACTIONS
            </strong>
            <span className="text-xs text-muted">
              Automatically downloads a JSON safety copy before Replace Import or Clear History.
            </span>
          </div>
          <Switch
            checked={settings.autoBackupBeforeDestructive}
            onCheckedChange={(checked) => updateSettings({ autoBackupBeforeDestructive: checked })}
            aria-label="Auto-download safety backup"
          />
        </div>
      </div>
    </SignboardCard>
  );
}
