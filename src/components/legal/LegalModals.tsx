import { AlertTriangle, ArrowRight, ExternalLink, Info, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { cn } from "@/lib/cn";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useUiStore, type LegalTabId } from "@/stores/useUiStore";

const LEGAL_TABS: Array<{ id: LegalTabId; label: string }> = [
  { id: "about", label: "ABOUT" },
  { id: "disclaimer", label: "DISCLAIMER" },
  { id: "terms", label: "TERMS OF USE" },
  { id: "privacy", label: "PRIVACY POLICY" },
  { id: "credits", label: "CREDITS" }
];

export function FirstVisitNoticeModal() {
  const open = useUiStore((s) => s.showFirstVisitModal);
  const setOpen = useUiStore((s) => s.setShowFirstVisitModal);
  const openLegalModal = useUiStore((s) => s.openLegalModal);
  const acknowledgeFirstVisit = useSettingsStore((s) => s.acknowledgeFirstVisit);

  const handleContinue = () => {
    acknowledgeFirstVisit();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={() => { /* Requires explicit Continue acknowledgement */ }}>
      <DialogContent hideCloseButton maxWidthClass="max-w-2xl">
        <DialogHeader
          kicker="TATAK PINOY • COMMUNITY COMPANION"
          title="WELCOME TO PAMASAHE V2"
          subtitle="DIESEL N STEEL FARE & DRIVER LOGBOOK"
        />
        <DialogBody>
          <div className="flex gap-3 border-l-4 border-brand bg-paper p-3.5">
            <span className="grid size-7 shrink-0 place-items-center bg-brand text-white">
              <Info className="size-4" />
            </span>
            <div>
              <h3 className="font-signboard text-sm font-extrabold tracking-wider text-brand">
                BEFORE YOU CONTINUE
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                PAMASAHE is a local-first, community-made companion tool designed exclusively for{" "}
                <strong className="text-ink">Diesel N Steel</strong> on Roblox.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="border-t-2 border-warning bg-warning-soft p-3.5">
              <h4 className="font-signboard text-sm font-extrabold text-amber-950">
                GAME USE ONLY
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-amber-950/90">
                All routes, fares, and stop names are intended <strong>solely for gameplay reference</strong>.
              </p>
              <p className="mt-2 text-xs font-extrabold text-discount">
                DO NOT use PAMASAHE as a real-world transportation fare guide.
              </p>
            </div>

            <div className="border-t-2 border-line bg-paper p-3.5">
              <h4 className="font-signboard text-sm font-extrabold text-brand">
                LOCAL-FIRST & CREDITS
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Route and fare data is credited to the <strong className="text-ink">Diesel N Steel</strong>{" "}
                team. Developed by{" "}
                <a
                  href="https://www.wolfbuilds.xyz/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-brand underline"
                >
                  Wvlf
                </a>{" "}
                with the <strong className="text-ink">GREY</strong> community. Everything stays locally in
                your browser—no account or cloud required.
              </p>
            </div>
          </div>

          <div className="border-t border-line pt-4">
            <Button variant="primary" size="lg" className="w-full" onClick={handleContinue}>
              <span>CONTINUE TO PAMASAHE</span>
              <ArrowRight className="size-4" />
            </Button>
            <p className="mt-2 text-center text-[11px] text-muted">
              By continuing, you acknowledge that PAMASAHE is an unofficial gameplay companion and agree to the
              Disclaimer and Terms of Use.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-x-3 gap-y-1">
            {LEGAL_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => openLegalModal(t.id)}
                className="text-xs font-bold text-brand hover:underline"
              >
                {t.label}
              </button>
            ))}
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

export function LegalDocumentsModal() {
  const activeTab = useUiStore((s) => s.legalModalTab);
  const openLegalModal = useUiStore((s) => s.openLegalModal);
  const closeLegalModal = useUiStore((s) => s.closeLegalModal);

  return (
    <Dialog open={activeTab !== null} onOpenChange={(open) => !open && closeLegalModal()}>
      <DialogContent maxWidthClass="max-w-4xl">
        <DialogHeader
          kicker="COMMUNITY DOCUMENTATION"
          title="PAMASAHE INFORMATION & LEGAL"
          subtitle="GAME USE ONLY • LOCAL-FIRST STORAGE"
        />

        {/* Navigation Tabs */}
        <nav
          aria-label="Documentation Sections"
          className="flex shrink-0 overflow-x-auto border-b border-line bg-cream-deep/80 px-4"
        >
          {LEGAL_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => openLegalModal(tab.id)}
                className={cn(
                  "min-h-11 shrink-0 border-b-[3px] px-4 text-xs font-extrabold tracking-wider transition",
                  isActive
                    ? "border-brand bg-paper text-brand"
                    : "border-transparent text-muted hover:text-ink"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <DialogBody className="bg-paper text-sm leading-relaxed text-muted">
          {activeTab === "about" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 border-l-4 border-kalsada bg-kalsada-soft px-3.5 py-2.5">
                <span className="text-[10px] font-extrabold tracking-[0.14em] text-muted">
                  TATAK PINOY × MODERN STREET
                </span>
                <strong className="font-signboard text-sm font-extrabold text-brand">
                  PARA SA BIYAHE.
                </strong>
                <span className="text-[10px] font-bold tracking-[0.1em] text-muted">
                  SAKAYAN · BABAAN · PAMASAHE
                </span>
              </div>
              <p>
                <strong className="text-ink">PAMASAHE V2</strong> is a local-first fare companion, driver
                dashboard, trip tracker, and analytics suite built for players of{" "}
                <strong className="text-ink">Diesel N Steel</strong> on Roblox.
              </p>
              <p>
                Switch corridors, flip directions, check exact regular and discounted totals for 1–5
                passengers, customize fare matrices without editing code, track full-route sabit or custom
                drop-off runs, and inspect real driving analytics—all 100% locally in your browser.
              </p>
              <div className="border border-line bg-cream p-4">
                <h4 className="font-signboard text-sm font-extrabold text-brand">BUILT AROUND</h4>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs text-ink">
                  <li>Zero-friction jeepney signboard wayfinding across Bulakan, Malolos, Balagtas, and Guiguinto</li>
                  <li>Centralized editable Fare Matrix with live diff preview and safe default restoration</li>
                  <li>IndexedDB-backed local trip logbook with zero cloud accounts or external APIs</li>
                  <li>Desktop-class customizable keyboard shortcuts and Recharts analytics derived solely from stored runs</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === "disclaimer" && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 border-l-4 border-warning bg-warning-soft p-4 text-amber-950">
                <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-700" />
                <p className="text-xs font-bold">
                  DO NOT rely on this website for real-world fares, transportation routes, travel planning,
                  payments, or navigation.
                </p>
              </div>
              <p>
                PAMASAHE is an independent, community-made companion tool intended exclusively for use with the
                Roblox experience <strong className="text-ink">Diesel N Steel</strong>.
              </p>
              <p>
                All routes, fares, and stop names are references to in-game data and may change whenever Diesel N
                Steel is updated. Users may also customize local fare tables via Settings → Fare Matrix.
              </p>
              <p>
                Diesel N Steel and its associated content belong to their respective owners and creators. Roblox
                and related trademarks belong to <strong className="text-ink">Roblox Corporation</strong>.
                PAMASAHE is independently developed by{" "}
                <a
                  href="https://www.wolfbuilds.xyz/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-brand underline"
                >
                  Wvlf
                </a>{" "}
                and is not affiliated with or endorsed by Roblox Corporation or the creators of Diesel N Steel.
              </p>
            </div>
          )}

          {activeTab === "terms" && (
            <div className="space-y-3">
              <p className="font-semibold text-ink">
                By accessing or using PAMASAHE, you agree to these Terms of Use.
              </p>
              <ol className="list-decimal space-y-2.5 pl-5 text-xs">
                <li>
                  <strong className="text-ink">Purpose:</strong> Provided solely as a community gameplay
                  companion for Diesel N Steel on Roblox.
                </li>
                <li>
                  <strong className="text-ink">No Real-World Use:</strong> Must not be relied upon for real-world
                  transit fares, routing, or travel decisions.
                </li>
                <li>
                  <strong className="text-ink">Information Accuracy:</strong> Provided on a best-effort basis;
                  in-game updates may alter fares or mechanics at any time.
                </li>
                <li>
                  <strong className="text-ink">Intellectual Property:</strong> Diesel N Steel and Roblox assets
                  remain the property of their respective owners. PAMASAHE’s original UI and code belong to Wvlf.
                </li>
                <li>
                  <strong className="text-ink">Local Responsibility:</strong> Your trip history and custom fare
                  matrices live strictly in your browser; export JSON backups regularly to prevent data loss
                  when clearing browser storage.
                </li>
                <li>
                  <strong className="text-ink">As-Is Utility:</strong> Provided “as is” as a free community tool
                  with no warranty.
                </li>
              </ol>
            </div>
          )}

          {activeTab === "privacy" && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 border-l-4 border-success bg-success-soft p-3.5 text-emerald-950">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" />
                <p className="text-xs font-semibold">
                  100% Local-First: No account, no database server, no analytics tracking, and no cloud sync.
                </p>
              </div>
              <p>
                PAMASAHE stores your data exclusively inside your browser using two local storage mechanisms:
              </p>
              <ul className="list-disc space-y-1.5 pl-5 text-xs text-ink">
                <li>
                  <strong>IndexedDB (via Dexie.js):</strong> Completed trip records, active trip state, player
                  stats &amp; snapshots, custom fare matrix configurations, and automatic pre-destructive safety
                  snapshots.
                </li>
                <li>
                  <strong>localStorage:</strong> Lightweight UI preferences, last selected corridor/boarding stop,
                  custom desktop keyboard shortcuts, notice acknowledgements, and migration markers.
                </li>
              </ul>
              <p className="text-xs">
                Hosting is provided statically via Netlify, which processes ordinary web server headers per its
                standard infrastructure practices. PAMASAHE embeds zero third-party tracking scripts or ad pixels.
              </p>
            </div>
          )}

          {activeTab === "credits" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="border border-line bg-cream p-4">
                  <span className="text-[10px] font-extrabold tracking-[0.14em] text-muted">
                    BUILT BY
                  </span>
                  <div className="mt-1">
                    <a
                      href="https://www.wolfbuilds.xyz/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-signboard text-xl font-extrabold text-brand hover:underline"
                    >
                      Wvlf
                      <ExternalLink className="size-4" />
                    </a>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Design, architecture, and development • wolfbuilds.xyz
                  </p>
                </div>

                <div className="border border-line bg-cream p-4">
                  <span className="text-[10px] font-extrabold tracking-[0.14em] text-muted">
                    GAME &amp; DATA CREDIT
                  </span>
                  <strong className="mt-1 block font-signboard text-xl font-extrabold text-ink">
                    DIESEL N STEEL
                  </strong>
                  <p className="mt-1 text-xs text-muted">
                    All in-game routes, fare matrices, and jeepney concepts belong to the Diesel N Steel creators.
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-start justify-between gap-4 border-l-4 border-violet-700 bg-violet-50 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="bg-brand px-2 py-0.5 text-[10px] font-extrabold tracking-widest text-white">
                      GREY
                    </span>
                    <strong className="font-signboard text-base font-extrabold text-ink">
                      GREY COMMUNITY
                    </strong>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Join the GREY community on Discord for Diesel N Steel discussion, route updates, and
                    community tools.
                  </p>
                </div>
                <a
                  href="https://discord.gg/ScCG5YJb5D"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 shrink-0 items-center gap-2 bg-violet-700 px-4 text-xs font-extrabold tracking-wider text-white transition hover:bg-violet-800"
                >
                  <span>JOIN GREY</span>
                  <ArrowRight className="size-4" />
                </a>
              </div>
            </div>
          )}
        </DialogBody>

        <DialogFooter>
          <span className="text-[10px] font-bold tracking-wider text-muted uppercase">
            GAME USE ONLY • NOT FOR REAL-WORLD TRANSPORTATION
          </span>
          <Button variant="primary" size="sm" onClick={closeLegalModal}>
            DONE
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TripsPrivacyModal() {
  const open = useUiStore((s) => s.showTripsPrivacyModal);
  const setOpen = useUiStore((s) => s.setShowTripsPrivacyModal);
  const acknowledgeTripsPrivacy = useSettingsStore((s) => s.acknowledgeTripsPrivacy);

  const handleConfirm = () => {
    acknowledgeTripsPrivacy();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && handleConfirm()}>
      <DialogContent hideCloseButton maxWidthClass="max-w-xl">
        <DialogHeader
          kicker="DEVICE-LOCAL LOGBOOK"
          title="YOUR DATA STAYS ON THIS DEVICE"
          subtitle="INDEXEDDB & LOCALSTORAGE ONLY"
        />
        <DialogBody>
          <div className="flex gap-3 border-l-4 border-brand bg-paper p-3.5">
            <span className="grid size-8 shrink-0 place-items-center bg-brand text-white">
              <Lock className="size-4" />
            </span>
            <p className="text-xs leading-relaxed text-muted">
              PAMASAHE stores your trips, player stats, vehicle setup, and custom fares{" "}
              <strong className="text-ink">locally in this browser</strong>. Nothing is uploaded or synced to
              any server.
            </p>
          </div>
          <ul className="list-disc space-y-1.5 border border-line bg-paper p-4 pl-8 text-xs text-ink">
            <li>Trips do not automatically transfer across browsers or devices.</li>
            <li>Clearing browser site data removes local history unless you exported a JSON backup.</li>
            <li>
              Visit <strong>Settings → Data &amp; Storage</strong> anytime to export or restore backups.
            </li>
          </ul>
          <Button variant="primary" size="lg" className="w-full" onClick={handleConfirm}>
            <span>GOT IT</span>
            <ArrowRight className="size-4" />
          </Button>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
