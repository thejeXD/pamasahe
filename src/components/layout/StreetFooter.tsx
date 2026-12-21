import { ExternalLink } from "lucide-react";
import { useUiStore, type LegalTabId } from "@/stores/useUiStore";

export function StreetFooter() {
  const openLegalModal = useUiStore((s) => s.openLegalModal);

  const legalLinks: Array<{ id: LegalTabId; label: string }> = [
    { id: "about", label: "About" },
    { id: "disclaimer", label: "Disclaimer" },
    { id: "terms", label: "Terms of Use" },
    { id: "privacy", label: "Privacy Policy" },
    { id: "credits", label: "Credits" }
  ];

  return (
    <footer className="no-print relative mt-auto overflow-hidden border-t-2 border-asphalt bg-cream pb-20 md:pb-6">
      {/* Jeepney livery tri-stripe accent */}
      <div className="jeepney-tri-bar" aria-hidden="true" />

      <img
        src="/icons/jeepney-line.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute right-6 -bottom-6 w-32 opacity-[0.06]"
      />

      <div className="relative z-10 mx-auto flex max-w-[1640px] flex-col gap-2.5 px-4 pt-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <img
              src="/brand/pamasahe-logo-compact.svg"
              alt="PAMASAHE"
              className="h-7 w-auto"
            />
            <span className="text-line">•</span>
            <span className="text-xs font-medium text-muted">
              Your digital jeepney companion for{" "}
              <strong className="text-ink">Diesel N Steel</strong> on Roblox.
            </span>
          </div>

          {/* Mandatory Updated Developer Attribution */}
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <span>
              Built by{" "}
              <a
                href="https://www.wolfbuilds.xyz/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-extrabold text-brand underline decoration-kalsada decoration-2 underline-offset-4 transition hover:text-brand-strong"
              >
                Wvlf
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
          <span className="bg-asphalt px-2 py-0.5 text-[9px] font-extrabold tracking-[0.12em] text-kalsada">
            GAME USE ONLY
          </span>
          <span className="text-line">•</span>
          <span className="font-extrabold tracking-wide text-discount uppercase">
            NOT FOR REAL-WORLD TRANSPORTATION
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-2.5">
          <nav aria-label="Informational and Legal Links" className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {legalLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => openLegalModal(link.id)}
                className="min-h-8 text-xs font-bold text-brand underline-offset-4 hover:underline"
              >
                {link.label}
              </button>
            ))}
          </nav>

          <p className="m-0 flex items-center gap-2 text-[11px] font-semibold text-muted">
            <span className="inline-block h-1 w-4 bg-kalsada" aria-hidden="true" />
            <strong className="font-signboard text-xs tracking-[0.08em] text-brand">
              PARA PO!
            </strong>
            <span>— You’ve reached the end.</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
