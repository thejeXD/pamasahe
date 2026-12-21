import { BarChart3, Bus, Home, Info, Keyboard, Map, Settings } from "lucide-react";
import type { DeviceCapabilities } from "@/hooks/useDeviceCapabilities";
import { cn } from "@/lib/cn";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useTripsStore } from "@/stores/useTripsStore";
import { useUiStore, type AppSection } from "@/stores/useUiStore";

interface AppHeaderProps {
  capabilities: DeviceCapabilities;
}

export function AppHeader({ capabilities }: AppHeaderProps) {
  const activeSection = useUiStore((s) => s.activeSection);
  const navigate = useUiStore((s) => s.navigate);
  const openLegalModal = useUiStore((s) => s.openLegalModal);
  const setShowShortcutCheatsheet = useUiStore((s) => s.setShowShortcutCheatsheet);
  const activeTrip = useTripsStore((s) => s.activeTrip);
  const showHints = useSettingsStore((s) => s.settings.showShortcutHints);

  const navItems: Array<{
    id: AppSection;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    shortcutHint?: string;
    visible: boolean;
    pulse?: boolean;
  }> = [
    {
      id: "home",
      label: "HOME",
      shortLabel: "HOME",
      icon: Home,
      shortcutHint: "Alt+H",
      visible: true
    },
    {
      id: "fares",
      label: "FARE GUIDE",
      shortLabel: "FARES",
      icon: Map,
      shortcutHint: "Alt+F",
      visible: true
    },
    {
      id: "trips",
      label: "MY TRIPS",
      shortLabel: "TRIPS",
      icon: Bus,
      shortcutHint: "Alt+T",
      visible: true,
      pulse: Boolean(activeTrip)
    },
    {
      id: "analytics",
      label: "ANALYTICS",
      shortLabel: "STATS",
      icon: BarChart3,
      shortcutHint: "Alt+A",
      visible: capabilities.isDesktopAnalyticsCapable
    },
    {
      id: "settings",
      label: "SETTINGS",
      shortLabel: "SETTINGS",
      icon: Settings,
      shortcutHint: "Alt+S",
      visible: true
    }
  ];

  return (
    <header className="relative isolate overflow-hidden border-b-2 border-kalsada bg-asphalt text-cream shadow-md">
      {/* Brushed stainless jeepney top trim + tri-stripe livery accent */}
      <div className="chrome-trim h-1 w-full" aria-hidden="true" />
      <div className="jeepney-tri-bar" aria-hidden="true" />

      {/* Subtle jeepney motif watermark */}
      <img
        src="/icons/jeepney-line.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 -bottom-9 w-64 opacity-[0.07] brightness-200 invert"
      />

      <div className="relative z-10 mx-auto flex max-w-[1640px] items-center justify-between gap-2 px-3 py-2 sm:px-5 lg:gap-3 lg:px-6 xl:px-8">
        {/* Official PAMASAHE Vector Brand Lockup (Compact on mobile/tablet, Primary on lg+) */}
        <button
          type="button"
          onClick={() => navigate("home")}
          aria-label="PAMASAHE Home"
          className="group flex min-w-0 shrink items-center gap-3 text-left transition-opacity hover:opacity-95 focus-visible:outline-none"
        >
          <img
            src="/brand/pamasahe-logo-compact-light.svg"
            alt="PAMASAHE"
            className="h-9 w-auto shrink-0 lg:hidden"
          />
          <img
            src="/brand/pamasahe-logo-primary-light.svg"
            alt="PAMASAHE"
            className="hidden h-10 w-auto shrink-0 lg:block xl:h-11"
          />
          <span className="hidden border-l border-white/15 pl-3 text-[10px] font-bold tracking-[0.13em] text-chrome uppercase 2xl:inline-block">
            <span className="block text-kalsada">SA BIYAHE, MAY PAMASAHE.</span>
            <span className="block text-[9px] text-chrome/80">DIESEL N STEEL COMPANION</span>
          </span>
        </button>

        {/* Primary Desktop / Tablet Navigation */}
        <nav
          aria-label="Main Navigation"
          className="hidden shrink-0 items-center gap-0.5 md:flex lg:gap-1"
          role="tablist"
        >
          {navItems
            .filter((item) => item.visible)
            .map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => navigate(item.id)}
                  className={cn(
                    "relative inline-flex min-h-11 items-center gap-1.5 border-b-[3px] px-2 py-2 text-[11px] font-extrabold tracking-[0.07em] whitespace-nowrap transition lg:gap-2 lg:px-3 lg:text-xs",
                    isActive
                      ? "border-kalsada bg-asphalt-elevated text-white"
                      : "border-transparent text-chrome hover:bg-asphalt-elevated/70 hover:text-white"
                  )}
                >
                  <Icon className={cn("size-4 shrink-0", isActive ? "text-kalsada" : "text-chrome")} />
                  <span>{item.label}</span>
                  {item.pulse && (
                    <span
                      title="Biyahe in progress"
                      className="animate-biyahe-pulse inline-block size-2 rounded-full bg-emerald-400"
                    />
                  )}
                  {showHints && capabilities.isKeyboardShortcutsCapable && item.shortcutHint && (
                    <kbd className="ml-0.5 hidden rounded border border-white/15 bg-white/10 px-1 py-0.5 font-mono text-[9px] font-semibold text-chrome/90 2xl:inline-flex">
                      {item.shortcutHint}
                    </kbd>
                  )}
                </button>
              );
            })}
        </nav>

        {/* Utility Right Controls */}
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="hidden border border-white/15 bg-asphalt-elevated px-2 py-1 text-[9px] font-extrabold tracking-[0.12em] text-chrome/90 uppercase 2xl:inline-flex">
            GAME USE ONLY
          </span>

          {capabilities.isKeyboardShortcutsCapable && (
            <button
              type="button"
              onClick={() => setShowShortcutCheatsheet(true)}
              title="Keyboard Shortcuts (?)"
              aria-label="Open keyboard shortcuts cheatsheet"
              className="inline-flex min-h-9 items-center gap-1.5 border border-white/15 bg-asphalt-elevated px-2.5 text-[11px] font-bold text-chrome transition hover:border-kalsada hover:text-kalsada"
            >
              <Keyboard className="size-3.5" />
              <span className="hidden xl:inline">KEYS</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => openLegalModal("about")}
            title="About PAMASAHE & Legal Notices"
            aria-label="About PAMASAHE"
            className="inline-flex min-h-9 items-center gap-1.5 border border-white/15 bg-asphalt-elevated px-2.5 text-[11px] font-bold text-chrome transition hover:border-kalsada hover:text-kalsada"
          >
            <Info className="size-3.5" />
            <span className="hidden sm:inline">ABOUT</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function MobileBottomNav() {
  const activeSection = useUiStore((s) => s.activeSection);
  const navigate = useUiStore((s) => s.navigate);
  const activeTrip = useTripsStore((s) => s.activeTrip);

  const items: Array<{
    id: AppSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    pulse?: boolean;
  }> = [
    { id: "home", label: "Home", icon: Home },
    { id: "fares", label: "Fare Guide", icon: Map },
    { id: "trips", label: "My Trips", icon: Bus, pulse: Boolean(activeTrip) },
    { id: "settings", label: "Settings", icon: Settings }
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="no-print fixed right-0 bottom-0 left-0 z-40 border-t-2 border-kalsada bg-asphalt text-cream shadow-[0_-6px_18px_rgba(0,0,0,0.3)] md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="grid grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex min-h-14 flex-col items-center justify-center gap-1 px-1.5 py-2 text-[10px] font-extrabold tracking-[0.08em] uppercase transition",
                isActive ? "bg-asphalt-elevated text-kalsada" : "text-chrome"
              )}
            >
              {isActive && <span className="absolute top-0 right-3 left-3 h-0.5 bg-kalsada" />}
              <div className="relative">
                <Icon className="size-5" />
                {item.pulse && (
                  <span className="animate-biyahe-pulse absolute -top-1 -right-1.5 size-2.5 rounded-full bg-emerald-400 ring-2 ring-asphalt" />
                )}
              </div>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
