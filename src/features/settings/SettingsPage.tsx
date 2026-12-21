import { Database, Grid3X3, Info, Keyboard, Settings2, Sliders } from "lucide-react";
import type { DeviceCapabilities } from "@/hooks/useDeviceCapabilities";
import { cn } from "@/lib/cn";
import { useUiStore, type SettingsTabId } from "@/stores/useUiStore";
import { AboutSettingsTab } from "./AboutSettingsTab";
import { DataStorageTab } from "./DataStorageTab";
import { FareMatrixEditorTab } from "./FareMatrixEditorTab";
import { GeneralSettingsTab } from "./GeneralSettingsTab";
import { KeyboardShortcutsTab } from "./KeyboardShortcutsTab";
import { PreferencesTab } from "./PreferencesTab";

interface SettingsPageProps {
  capabilities: DeviceCapabilities;
}

export function SettingsPage({ capabilities }: SettingsPageProps) {
  const activeTab = useUiStore((s) => s.activeSettingsTab);
  const setSettingsTab = useUiStore((s) => s.setSettingsTab);

  const navTabs: Array<{
    id: SettingsTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    desktopOnly?: boolean;
  }> = [
    { id: "general", label: "General", icon: Settings2 },
    { id: "shortcuts", label: "Keyboard Shortcuts", icon: Keyboard, desktopOnly: true },
    { id: "fare-matrix", label: "Fare Matrix", icon: Grid3X3 },
    { id: "data", label: "Data & Storage", icon: Database },
    { id: "preferences", label: "Preferences", icon: Sliders },
    { id: "about", label: "About", icon: Info }
  ];

  // Capability-aware: hide Keyboard Shortcuts tab on touch-only mobile/tablet without hardware keyboard
  const visibleTabs = navTabs.filter(
    (tab) => !tab.desktopOnly || capabilities.isKeyboardShortcutsCapable
  );

  const resolvedTab =
    activeTab === "shortcuts" && !capabilities.isKeyboardShortcutsCapable ? "general" : activeTab;

  return (
    <div className="flex flex-col gap-4">
      {/* Page Signboard Banner */}
      <div className="jeepney-board flex flex-wrap items-center justify-between gap-2 border-l-[6px] border-l-kalsada bg-asphalt px-5 py-3.5 text-cream">
        <div>
          <span className="block text-[9px] font-extrabold tracking-[0.16em] text-kalsada uppercase">
            CONTROL PANEL • LOCAL-FIRST
          </span>
          <h1 className="font-signboard text-2xl font-extrabold tracking-[0.08em] text-white">
            SETTINGS &amp; CONFIGURATION
          </h1>
        </div>
        <span className="text-[11px] font-medium text-chrome">
          All configurations persist locally on this browser
        </span>
      </div>

      {/* Layout: Sidebar on lg+, horizontal tabs below lg */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[15.5rem_minmax(0,1fr)]">
        <nav
          aria-label="Settings sections"
          className="jeepney-board flex h-fit gap-1 overflow-x-auto bg-cream p-2 lg:flex-col"
        >
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = resolvedTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSettingsTab(tab.id)}
                className={cn(
                  "flex min-h-11 shrink-0 items-center gap-2.5 px-3 py-2 text-left text-xs font-extrabold tracking-wide transition lg:w-full",
                  isActive
                    ? "bg-asphalt text-white shadow-[inset_4px_0_0_var(--color-kalsada)]"
                    : "text-muted hover:bg-cream-deep hover:text-ink"
                )}
              >
                <Icon className={cn("size-4 shrink-0", isActive ? "text-kalsada" : "text-muted")} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="min-w-0">
          {resolvedTab === "general" && <GeneralSettingsTab />}
          {resolvedTab === "shortcuts" && <KeyboardShortcutsTab capabilities={capabilities} />}
          {resolvedTab === "fare-matrix" && <FareMatrixEditorTab />}
          {resolvedTab === "data" && <DataStorageTab />}
          {resolvedTab === "preferences" && <PreferencesTab />}
          {resolvedTab === "about" && <AboutSettingsTab />}
        </div>
      </div>
    </div>
  );
}
