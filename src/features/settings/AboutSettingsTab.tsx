import { ArrowRight, ExternalLink, FileText, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, SignboardCard } from "@/components/ui/primitives";
import { useUiStore, type LegalTabId } from "@/stores/useUiStore";

export function AboutSettingsTab() {
  const openLegalModal = useUiStore((s) => s.openLegalModal);

  const docs: Array<{ id: LegalTabId; label: string }> = [
    { id: "about", label: "About PAMASAHE" },
    { id: "disclaimer", label: "Gameplay Disclaimer" },
    { id: "terms", label: "Terms of Use" },
    { id: "privacy", label: "Privacy Policy" },
    { id: "credits", label: "Credits & Community" }
  ];

  return (
    <div className="space-y-4">
      <SignboardCard accentColor="var(--color-asphalt)" rivets>
        <div className="bg-asphalt px-5 py-5 text-cream">
          <img
            src="/brand/pamasahe-logo-primary-light.svg"
            alt="PAMASAHE"
            className="h-12 w-auto"
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge variant="kalsada">SA BIYAHE, MAY PAMASAHE.</Badge>
            <Badge variant="brand">LOCAL-FIRST PWA</Badge>
            <Badge variant="discount">GAME USE ONLY</Badge>
          </div>
          <p className="mt-2.5 max-w-2xl text-xs leading-relaxed text-chrome">
            Your digital jeepney companion — Tatak Pinoy × Filipino Jeepney Culture × Modern Street
            Design. Built as a local-first fare guide, editable matrix, driver logbook, and analytics
            suite for <strong className="text-white">Diesel N Steel</strong> on Roblox.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 bg-paper p-4 sm:grid-cols-2">
          <div className="border border-line bg-cream p-4">
            <span className="text-[9px] font-extrabold tracking-[0.14em] text-muted uppercase">
              DEVELOPER ATTRIBUTION
            </span>
            <div className="mt-1.5">
              <span className="text-sm font-bold text-ink">Built by </span>
              <a
                href="https://www.wolfbuilds.xyz/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-signboard text-xl font-extrabold text-brand underline decoration-kalsada decoration-2 underline-offset-4"
              >
                Wvlf
                <ExternalLink className="size-4" />
              </a>
            </div>
            <p className="mt-1 text-xs text-muted">
              Independent developer • https://www.wolfbuilds.xyz/
            </p>
          </div>

          <div className="border border-line bg-cream p-4">
            <span className="text-[9px] font-extrabold tracking-[0.14em] text-muted uppercase">
              COMMUNITY &amp; GAME CREDIT
            </span>
            <strong className="mt-1.5 block font-signboard text-xl font-extrabold text-ink">
              DIESEL N STEEL × GREY
            </strong>
            <p className="mt-1 text-xs text-muted">
              All route names and official default fares belong to Diesel N Steel.
            </p>
            <a
              href="https://discord.gg/ScCG5YJb5D"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-extrabold text-violet-700 hover:underline"
            >
              <span>Join GREY Discord Community</span>
              <ArrowRight className="size-3.5" />
            </a>
          </div>
        </div>
      </SignboardCard>

      <SignboardCard accentColor="var(--color-brand)">
        <div className="border-b border-line bg-cream-deep/80 px-4 py-3">
          <h3 className="font-signboard flex items-center gap-2 text-base font-extrabold tracking-wider text-brand">
            <Info className="size-4 text-kalsada-strong" />
            LEGAL DOCUMENTS &amp; NOTICES
          </h3>
        </div>
        <div className="flex flex-wrap gap-2 bg-paper p-4">
          {docs.map((doc) => (
            <Button key={doc.id} variant="outline" size="sm" onClick={() => openLegalModal(doc.id)}>
              <FileText className="size-3.5" />
              <span>{doc.label}</span>
            </Button>
          ))}
        </div>
      </SignboardCard>
    </div>
  );
}
