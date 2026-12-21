import { Bus, Compass } from "lucide-react";
import { FieldSelect, SignboardCard } from "@/components/ui/primitives";
import { JEEPS } from "@/domain/vehicles/jeeps";
import { useFareStore, type FareMode } from "@/stores/useFareStore";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useUiStore } from "@/stores/useUiStore";

export function GeneralSettingsTab() {
  const settings = useSettingsStore((s) => s.settings);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const selectVehicle = useSettingsStore((s) => s.selectVehicle);
  const setFareMode = useFareStore((s) => s.setFareMode);
  const setPassengerCount = useFareStore((s) => s.setPassengerCount);
  const addToast = useUiStore((s) => s.addToast);

  return (
    <div className="space-y-4">
      <SignboardCard accentColor="var(--color-brand)">
        <div className="border-b border-line bg-cream-deep/70 px-4 py-3">
          <h2 className="font-signboard flex items-center gap-2 text-lg font-extrabold tracking-wider text-brand">
            <Bus className="size-4 text-kalsada-strong" />
            DRIVER &amp; DEFAULT GARAGE
          </h2>
          <p className="text-xs text-muted">
            Configure your default jeepney and starting experience when opening PAMASAHE.
          </p>
        </div>

        <div className="divide-y divide-line bg-paper">
          <div className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center">
            <div>
              <strong className="block text-xs font-extrabold text-ink">
                ACTIVE DRIVER JEEPNEY
              </strong>
              <span className="text-xs text-muted">
                Sets automatic full-route seated capacity and maximum custom passenger load.
              </span>
            </div>
            <FieldSelect
              aria-label="Default driver jeepney"
              value={settings.selectedVehicleId}
              onChange={(e) => {
                selectVehicle(e.target.value);
                addToast("Default jeepney updated.", "success");
              }}
              className="sm:max-w-xs"
            >
              {JEEPS.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.name} (Cap {j.capacity})
                </option>
              ))}
            </FieldSelect>
          </div>

          <div className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center">
            <div>
              <strong className="block text-xs font-extrabold text-ink">
                DEFAULT LANDING SECTION
              </strong>
              <span className="text-xs text-muted">
                Choose which workspace opens first when you launch PAMASAHE.
              </span>
            </div>
            <FieldSelect
              aria-label="Default landing section"
              value={settings.hasCustomLandingSection ? settings.defaultLandingSection : "home"}
              onChange={(e) => {
                updateSettings({
                  defaultLandingSection: e.target.value as "home" | "fares" | "trips",
                  hasCustomLandingSection: true
                });
                addToast("Default landing section saved.", "success");
              }}
              className="sm:max-w-xs"
            >
              <option value="home">Home (Welcome &amp; Story)</option>
              <option value="fares">Fare Guide</option>
              <option value="trips">My Trips / Driver Dashboard</option>
            </FieldSelect>
          </div>
        </div>
      </SignboardCard>

      <SignboardCard accentColor="var(--color-asphalt)">
        <div className="border-b border-line bg-cream-deep/70 px-4 py-3">
          <h2 className="font-signboard flex items-center gap-2 text-lg font-extrabold tracking-wider text-brand">
            <Compass className="size-4 text-kalsada-strong" />
            FARE GUIDE DEFAULTS
          </h2>
          <p className="text-xs text-muted">
            Preferred fare lookup mode and passenger multiplier.
          </p>
        </div>

        <div className="divide-y divide-line bg-paper">
          <div className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center">
            <div>
              <strong className="block text-xs font-extrabold text-ink">
                DEFAULT FARE VIEW
              </strong>
              <span className="text-xs text-muted">
                Immediately updates your current Fare Guide tab as well.
              </span>
            </div>
            <FieldSelect
              aria-label="Default fare view"
              value={settings.defaultFareMode}
              onChange={(e) => {
                const mode = e.target.value as FareMode;
                updateSettings({ defaultFareMode: mode });
                setFareMode(mode);
                addToast("Default fare view updated.", "success");
              }}
              className="sm:max-w-xs"
            >
              <option value="quick">Quick Lookup</option>
              <option value="from-stop">From a Stop</option>
              <option value="all">All Fares Cheat Sheet</option>
            </FieldSelect>
          </div>

          <div className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center">
            <div>
              <strong className="block text-xs font-extrabold text-ink">
                DEFAULT PASSENGER COUNT
              </strong>
              <span className="text-xs text-muted">
                Pre-selected multiplier (1–5) in Fare Guide.
              </span>
            </div>
            <FieldSelect
              aria-label="Default passenger count"
              value={String(settings.defaultPassengerCount)}
              onChange={(e) => {
                const pax = Number(e.target.value) || 1;
                updateSettings({ defaultPassengerCount: pax });
                setPassengerCount(pax);
                addToast(`Default passenger count set to ${pax}P.`, "success");
              }}
              className="sm:max-w-xs"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} Passenger{n > 1 ? "s" : ""}
                </option>
              ))}
            </FieldSelect>
          </div>
        </div>
      </SignboardCard>
    </div>
  );
}
