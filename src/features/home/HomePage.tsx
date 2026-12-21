import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Bus,
  Check,
  Compass,
  Copy,
  ExternalLink,
  MapPin,
  MessageSquarePlus,
  ShieldCheck,
  Ticket
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, SignboardCard } from "@/components/ui/primitives";
import { getAllBaseFares, getFare, getRouteById } from "@/domain/routes/fareEngine";
import { useFareStore } from "@/stores/useFareStore";
import { useUiStore } from "@/stores/useUiStore";

const DISCORD_USERNAME = "greywolfxd";
const GREY_DISCORD_INVITE = "https://discord.gg/ScCG5YJb5D";

export function HomePage() {
  const navigate = useUiStore((s) => s.navigate);
  const addToast = useUiStore((s) => s.addToast);
  const fareMatrix = useFareStore((s) => s.fareMatrix);
  const setLine = useFareStore((s) => s.setLine);

  const [copiedDiscord, setCopiedDiscord] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Pull real corridor data from the live centralized fare config (no fake values)
  const corridors = fareMatrix.lines.map((line) => {
    const forwardRoute = getRouteById(fareMatrix, line.forwardRouteId);
    const fullFare = getFare(
      fareMatrix,
      forwardRoute.routeId,
      forwardRoute.originTerminal,
      forwardRoute.destTerminal
    );
    return {
      key: line.id,
      code: line.code,
      label: line.name,
      color: line.colorHex,
      routeLabel: line.corridorLabel,
      stopCount: forwardRoute.stations.length,
      regularFull: fullFare?.regular ?? null,
      discountedFull: fullFare?.discounted ?? null
    };
  });

  const allFares = getAllBaseFares(fareMatrix);
  const minFare = allFares[0] ?? null;
  const maxFare = allFares[allFares.length - 1] ?? null;

  const handleOpenCorridor = (lineKey: string) => {
    setLine(lineKey);
    navigate("fares");
  };

  const handleScrollToHowItWorks = () => {
    const target = document.getElementById("how-it-works");
    if (!target) return;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start"
    });
  };

  const handleCopyDiscord = async () => {
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(DISCORD_USERNAME);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied && typeof document !== "undefined") {
      try {
        const tempInput = document.createElement("textarea");
        tempInput.value = DISCORD_USERNAME;
        tempInput.setAttribute("readonly", "");
        tempInput.style.position = "fixed";
        tempInput.style.opacity = "0";
        document.body.appendChild(tempInput);
        tempInput.select();
        copied = document.execCommand("copy");
        document.body.removeChild(tempInput);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedDiscord(true);
      addToast(`Copied Discord username "${DISCORD_USERNAME}" to clipboard.`, "success", 3200);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedDiscord(false);
      }, 2500);
    } else {
      addToast(`Discord username: ${DISCORD_USERNAME}`, "info", 4000);
    }
  };

  const steps = [
    {
      number: "01",
      title: "Choose Your Route",
      description: "Select your sakayan, terminal, origin, and destination.",
      accent: "var(--color-brand)",
      badgeClass: "bg-brand text-white",
      icon: Compass,
      ctaLabel: "Pick a Route",
      onAction: () => navigate("fares")
    },
    {
      number: "02",
      title: "Check Your Pamasahe",
      description:
        "View the applicable fare and calculate passenger costs using the existing Fare Guide.",
      accent: "var(--color-kalsada)",
      badgeClass: "bg-kalsada text-asphalt",
      icon: Ticket,
      ctaLabel: "Open Fare Guide",
      onAction: () => navigate("fares")
    },
    {
      number: "03",
      title: "Track Your Biyahe",
      description:
        "Explore the available trip management features to record trips, monitor earnings, and review your driving history.",
      accent: "var(--color-discount)",
      badgeClass: "bg-discount text-white",
      icon: Bus,
      ctaLabel: "Open My Trips",
      onAction: () => navigate("trips")
    }
  ];

  return (
    <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-8 pb-6 sm:gap-10 lg:gap-12">
      {/* 1. HERO SECTION — Jeepney Signboard Front Door */}
      <section
        aria-labelledby="home-hero-heading"
        className="jeepney-board jeepney-board-rivets animate-landing-enter relative overflow-hidden border-2 border-asphalt bg-asphalt text-cream shadow-xl"
      >
        <div className="chrome-trim h-1.5 w-full" aria-hidden="true" />
        <div className="jeepney-tri-bar" aria-hidden="true" />

        {/* Subtle Filipino jeepney line-art motif */}
        <img
          src="/icons/jeepney-line.svg"
          alt=""
          aria-hidden="true"
          className="animate-jeep-float pointer-events-none absolute -right-10 -bottom-10 w-72 opacity-[0.07] brightness-200 invert sm:w-96"
        />

        <div className="relative z-10 grid grid-cols-1 items-center gap-8 px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-12 lg:gap-10 lg:px-10 lg:py-12">
          {/* Left Column: Approved Brand Logo, Headline & Actions */}
          <div className="flex flex-col items-start lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="kalsada">DIESEL N STEEL • ROBLOX</Badge>
              <span className="border border-white/15 bg-asphalt-elevated px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.1em] text-chrome uppercase">
                TATAK PINOY COMPANION
              </span>
            </div>

            <img
              src="/brand/pamasahe-logo-primary-light.svg"
              alt="PAMASAHE"
              className="mt-5 h-12 w-auto sm:h-14 lg:h-16"
            />

            <h1
              id="home-hero-heading"
              className="font-signboard mt-5 text-4xl leading-[0.95] font-extrabold tracking-[0.04em] text-cream sm:text-5xl lg:text-[3.5rem]"
            >
              SA BIYAHE,{" "}
              <span className="text-kalsada">MAY PAMASAHE.</span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-chrome sm:text-lg">
              Your digital companion for <strong className="font-semibold text-white">Diesel N Steel</strong>.
              Check fares, manage your trips, and make every biyahe a little easier.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
              <Button
                variant="kalsada"
                size="lg"
                onClick={() => navigate("fares")}
                className="group min-h-12 w-full px-6 text-xs font-extrabold tracking-[0.11em] uppercase shadow-[0_6px_18px_rgba(245,183,0,0.25)] hover:-translate-y-0.5 sm:w-auto"
              >
                <span>Explore Pamasahe</span>
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Button>

              <Button
                variant="asphalt"
                size="lg"
                onClick={handleScrollToHowItWorks}
                className="min-h-12 w-full border-white/25 bg-asphalt-elevated px-5 text-xs font-extrabold tracking-[0.11em] text-cream uppercase shadow-none hover:-translate-y-0.5 hover:border-kalsada hover:text-kalsada sm:w-auto"
              >
                <span>How it works</span>
                <ArrowDown className="size-4" />
              </Button>
            </div>

            {/* Live Corridor Quick-Jump Signboard Strip */}
            <div className="mt-7 w-full border-t border-white/10 pt-5">
              <span className="block font-mono text-[10px] font-bold tracking-[0.14em] text-chrome/75 uppercase">
                JUMP STRAIGHT TO A ROUTE
              </span>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {corridors.map((corridor) => (
                  <button
                    key={corridor.key}
                    type="button"
                    onClick={() => handleOpenCorridor(corridor.key)}
                    className="group inline-flex min-h-9 items-center gap-2 border border-white/15 bg-asphalt-elevated/90 px-3 py-1.5 text-left text-xs font-bold text-cream transition hover:-translate-y-0.5 hover:border-kalsada hover:bg-asphalt-soft"
                  >
                    <span
                      className="inline-block size-2.5 shrink-0"
                      style={{ backgroundColor: corridor.color }}
                      aria-hidden="true"
                    />
                    <span className="font-signboard text-sm tracking-wider">{corridor.routeLabel}</span>
                    <ArrowRight className="size-3.5 text-chrome transition-transform group-hover:translate-x-0.5 group-hover:text-kalsada" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Jeepney Destination Board & Branded Crest Visual */}
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden border-2 border-chrome/30 bg-asphalt-elevated shadow-2xl">
              <div className="chrome-trim h-1 w-full" aria-hidden="true" />

              {/* Top Signboard Header with Official Square App Icon */}
              <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-asphalt px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <img
                    src="/brand/pamasahe-icon.svg"
                    alt="PAMASAHE Jeepney Emblem"
                    className="animate-jeep-float size-12 shrink-0"
                  />
                  <div>
                    <span className="block font-mono text-[10px] font-bold tracking-[0.14em] text-kalsada uppercase">
                      BYAHE SIGNBOARD
                    </span>
                    <strong className="font-signboard block text-lg leading-tight font-extrabold tracking-wider text-white">
                      BULAKAN TERMINAL HUB
                    </strong>
                  </div>
                </div>
                <span className="border border-kalsada/40 bg-kalsada/15 px-2 py-1 font-mono text-[10px] font-bold text-kalsada">
                  {corridors.length} ROUTES
                </span>
              </div>

              {/* Authentic Jeepney Destination Placards */}
              <div className="space-y-2.5 p-4">
                {corridors.map((corridor) => (
                  <button
                    key={corridor.key}
                    type="button"
                    onClick={() => handleOpenCorridor(corridor.key)}
                    className="group flex w-full items-center justify-between gap-3 border border-line/90 bg-cream px-3.5 py-2.5 text-left text-ink transition hover:-translate-y-0.5 hover:border-kalsada hover:shadow-md"
                    style={{ borderLeftWidth: "5px", borderLeftColor: corridor.color }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-white"
                          style={{ backgroundColor: corridor.color }}
                        >
                          {corridor.code}
                        </span>
                        <span className="font-signboard truncate text-lg font-extrabold tracking-wider text-ink">
                          {corridor.routeLabel}
                        </span>
                      </div>
                      <span className="mt-0.5 block text-[11px] font-medium text-muted">
                        {corridor.stopCount} stops • Full route
                      </span>
                    </div>

                    <div className="shrink-0 text-right font-mono">
                      <span className="block text-sm font-extrabold text-brand">
                        {corridor.regularFull !== null ? `₱${corridor.regularFull}` : "—"}
                      </span>
                      <span className="block text-[10px] font-bold text-discount">
                        {corridor.discountedFull !== null ? `Disc ₱${corridor.discountedFull}` : ""}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              {/* Miniature Real Conductor Ticket Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-white/15 bg-asphalt px-4 py-3 font-mono text-[10px] text-chrome">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 text-emerald-400" />
                  <span>100% LOCAL · NO LOGIN</span>
                </span>
                {minFare !== null && maxFare !== null && (
                  <span className="text-kalsada">
                    FARES ₱{minFare} – ₱{maxFare}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Kalsada Street Marking Divider */}
      <div className="kalsada-divider" aria-hidden="true" />

      {/* 2. WHY PAMASAHE EXISTS — THE STORY */}
      <section
        aria-labelledby="home-story-heading"
        className="animate-landing-enter delay-100 grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        <SignboardCard
          accentColor="var(--color-brand)"
          rivets
          className="lg:col-span-8"
        >
          <div className="bg-cream px-5 py-6 sm:px-8 sm:py-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand">THE STORY</Badge>
              <span className="font-mono text-[10px] font-bold tracking-[0.14em] text-muted uppercase">
                WHY PAMASAHE EXISTS
              </span>
            </div>

            <h2
              id="home-story-heading"
              className="font-signboard mt-3 text-3xl leading-[1.02] font-extrabold tracking-[0.04em] text-asphalt sm:text-4xl"
            >
              BUILT OUT OF NECESSITY.{" "}
              <span className="text-brand">SHARED WITH THE COMMUNITY.</span>
            </h2>

            <div className="mt-5 space-y-3.5 text-sm leading-relaxed text-ink/90 sm:text-base sm:leading-relaxed">
              <p className="font-medium text-ink">
                Honestly, Pamasahe started because I needed it myself.
              </p>
              <p>
                While playing <strong>Diesel N Steel</strong>, I wanted a simpler way to check fares,
                keep track of trips, and manage the little things that come with every biyahe.
              </p>
              <p>
                So instead of constantly figuring things out manually, I decided to build something
                that could make it easier.
              </p>
              <p>
                What started as a personal tool became something I wanted to share with everyone.
              </p>
            </div>

            {/* Authentic Personal Signature Attribution */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-l-4 border-kalsada bg-paper px-4 py-3">
              <p className="m-0 text-sm font-bold text-ink">
                Made with purpose by{" "}
                <a
                  href="https://www.wolfbuilds.xyz/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-extrabold text-brand underline decoration-kalsada decoration-2 underline-offset-4 transition hover:text-brand-strong"
                >
                  Wvlf
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
                .
              </p>
              <span className="font-mono text-[10px] font-bold tracking-[0.12em] text-muted uppercase">
                FOR DIESEL N STEEL PLAYERS
              </span>
            </div>
          </div>
        </SignboardCard>

        {/* Honest Side Ticket Stub — Grounded Product Notes */}
        <aside
          aria-label="About Pamasahe at a glance"
          className="ticket-stub flex flex-col justify-between bg-cream p-5 sm:p-6 lg:col-span-4"
        >
          <div>
            <div className="flex items-center justify-between border-b border-dashed border-line pb-3">
              <span className="font-mono text-[10px] font-extrabold tracking-[0.14em] text-brand uppercase">
                DRIVER&apos;S NOTE
              </span>
              <span className="bg-asphalt px-2 py-0.5 font-mono text-[10px] font-bold text-kalsada">
                GAME USE ONLY
              </span>
            </div>

            <ul className="mt-4 space-y-3.5 text-xs leading-relaxed text-ink sm:text-sm">
              <li className="flex items-start gap-2.5">
                <span className="mt-1 inline-block size-2 shrink-0 bg-brand" aria-hidden="true" />
                <span>
                  <strong>Built for actual gameplay:</strong> quick fare checks and passenger math
                  without pausing your run.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1 inline-block size-2 shrink-0 bg-kalsada" aria-hidden="true" />
                <span>
                  <strong>Stays on your device:</strong> your trip logbook, settings, and custom
                  fares live locally in your browser.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1 inline-block size-2 shrink-0 bg-discount" aria-hidden="true" />
                <span>
                  <strong>Free community tool:</strong> no accounts, no paywalls, and no clutter
                  between you and the road.
                </span>
              </li>
            </ul>
          </div>

          <div className="mt-6 border-t border-dashed border-line pt-4">
            <Button
              variant="primary"
              size="md"
              onClick={() => navigate("fares")}
              className="w-full"
            >
              <MapPin className="size-4" />
              <span>GO TO FARE GUIDE</span>
            </Button>
          </div>
        </aside>
      </section>

      {/* 3. HOW TO USE PAMASAHE — 3 Simple Steps */}
      <section
        id="how-it-works"
        aria-labelledby="home-how-heading"
        className="animate-landing-enter delay-200 scroll-mt-6 space-y-5"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="asphalt">HOW TO USE</Badge>
              <span className="font-mono text-[10px] font-bold tracking-[0.14em] text-muted uppercase">
                3 STRAIGHTFORWARD STEPS
              </span>
            </div>
            <h2
              id="home-how-heading"
              className="font-signboard mt-2 text-3xl leading-none font-extrabold tracking-[0.04em] text-asphalt sm:text-4xl"
            >
              MADALI LANG ANG BIYAHE.
            </h2>
          </div>

          <p className="m-0 max-w-md text-xs leading-relaxed font-medium text-muted sm:text-right sm:text-sm">
            Start checking fares or logging your runs in seconds—everything works right out of the
            box.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <article
                key={step.number}
                className="jeepney-board landing-step-card flex flex-col justify-between bg-cream"
                style={{ borderTopWidth: "4px", borderTopColor: step.accent }}
              >
                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 font-mono text-xs font-extrabold tracking-[0.12em] ${step.badgeClass}`}
                    >
                      STEP {step.number}
                    </span>
                    <span className="grid size-10 place-items-center border border-line bg-paper text-asphalt">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                  </div>

                  <h3 className="font-signboard mt-5 text-2xl leading-tight font-extrabold tracking-[0.04em] text-asphalt">
                    {step.title}
                  </h3>

                  <p className="mt-2.5 text-sm leading-relaxed text-muted">
                    {step.description}
                  </p>
                </div>

                <div className="border-t border-line bg-paper px-5 py-3">
                  <button
                    type="button"
                    onClick={step.onAction}
                    className="group inline-flex min-h-9 items-center gap-1.5 text-xs font-extrabold tracking-[0.08em] text-brand uppercase transition hover:text-brand-strong"
                  >
                    <span>{step.ctaLabel}</span>
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Kalsada Street Marking Divider */}
      <div className="kalsada-divider" aria-hidden="true" />

      {/* 4. COMMUNITY FEEDBACK / SUGGESTIONS */}
      <section
        aria-labelledby="home-feedback-heading"
        className="animate-landing-enter delay-300"
      >
        <SignboardCard accentColor="var(--color-kalsada)" rivets>
          <div className="grid grid-cols-1 gap-6 bg-cream px-5 py-7 sm:px-8 sm:py-9 lg:grid-cols-12 lg:items-center lg:gap-8">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="kalsada">COMMUNITY FEEDBACK</Badge>
                <span className="font-mono text-[10px] font-bold tracking-[0.14em] text-muted uppercase">
                  OPEN FOR IDEAS
                </span>
              </div>

              <h2
                id="home-feedback-heading"
                className="font-signboard mt-3 flex items-center gap-2.5 text-3xl leading-none font-extrabold tracking-[0.04em] text-asphalt sm:text-4xl"
              >
                <MessageSquarePlus className="size-7 shrink-0 text-brand" aria-hidden="true" />
                <span>MAY SUGGESTION KA?</span>
              </h2>

              <div className="mt-4 max-w-xl space-y-2.5 text-sm leading-relaxed text-ink/90 sm:text-base">
                <p>Pamasahe is always open to improvements.</p>
                <p>
                  Have an idea, feature request, or something you&apos;d like to see added? I&apos;d
                  love to hear it.
                </p>
              </div>

              <p className="font-signboard mt-5 text-xl font-extrabold tracking-[0.05em] text-brand">
                Let&apos;s make every biyahe better.
              </p>
            </div>

            {/* Discord Contact & Official Community Card */}
            <div className="lg:col-span-5">
              <div className="border-2 border-asphalt bg-asphalt p-5 text-cream shadow-lg">
                <span className="block font-mono text-[10px] font-bold tracking-[0.14em] text-kalsada uppercase">
                  REACH OUT ON DISCORD
                </span>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-white/15 bg-asphalt-elevated px-4 py-3">
                  <div>
                    <span className="block text-[10px] font-bold tracking-[0.1em] text-chrome/80 uppercase">
                      DISCORD USERNAME
                    </span>
                    <strong className="mt-0.5 block font-mono text-xl font-bold tracking-wide text-white">
                      {DISCORD_USERNAME}
                    </strong>
                  </div>

                  <Button
                    variant={copiedDiscord ? "primary" : "kalsada"}
                    size="md"
                    onClick={handleCopyDiscord}
                    aria-label={`Copy Discord username ${DISCORD_USERNAME}`}
                    className="min-h-10 shrink-0 px-3.5 text-[11px] font-extrabold tracking-[0.08em] uppercase"
                  >
                    {copiedDiscord ? (
                      <>
                        <Check className="size-4" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-4" />
                        <span>Copy</span>
                      </>
                    )}
                  </Button>
                </div>

                <div className="mt-4 flex flex-col gap-2.5 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <a
                    href={GREY_DISCORD_INVITE}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center justify-center gap-2 border border-white/20 bg-asphalt-elevated px-3.5 text-xs font-extrabold tracking-[0.06em] text-cream transition hover:border-kalsada hover:text-kalsada"
                  >
                    <span>GREY Discord Server</span>
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>

                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => navigate("fares")}
                    className="min-h-10"
                  >
                    <span>Explore Pamasahe</span>
                    <ArrowRight className="size-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </SignboardCard>
      </section>

      {/* 5. CRAWLABLE ROUTE MATRIX & FAQ REFERENCE (Collapsible) */}
      <section aria-label="Diesel N Steel Fare Guide and Frequently Asked Questions">
        <SignboardCard className="p-0">
          <details className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 text-brand sm:px-6 [&::-webkit-details-marker]:hidden">
              <span className="flex flex-col">
                <strong className="font-signboard text-sm font-extrabold tracking-[0.08em] uppercase sm:text-base">
                  Diesel N Steel (DNS) Roblox Fare Guide &amp; FAQ
                </strong>
                <span className="text-xs text-muted">
                  Bulakan ↔ Malolos, Balagtas &amp; Guiguinto price list reference
                </span>
              </span>
              <span className="shrink-0 font-mono text-[10px] font-bold tracking-[0.12em] uppercase">
                <span className="group-open:hidden">Read Guide</span>
                <span className="hidden group-open:inline">Hide Guide</span>
              </span>
            </summary>

            <div className="flex flex-col gap-5 border-t border-line px-5 py-5 text-xs leading-relaxed text-ink sm:px-6">
              <p className="text-muted">
                <strong className="text-brand">PAMASAHE</strong> is a free community fare matrix,
                price list, and jeepney fare calculator for{" "}
                <strong className="text-brand">Diesel N Steel (DNS)</strong> on Roblox. Look up
                Regular and Student/Senior/PWD Discounted fares, calculate multi-passenger totals,
                and track driver trips offline.
              </p>

              <div className="grid gap-3 sm:grid-cols-3">
                <article className="border border-line bg-kalsada-soft/60 p-3.5">
                  <h3 className="font-signboard text-sm font-extrabold tracking-wide text-brand uppercase">
                    Bulakan (Bulacan) ↔ Malolos
                  </h3>
                  <p className="mt-1.5 text-muted">
                    <strong className="text-ink">Stops:</strong> San Jose / Bagumbayan, Maysantol,
                    San Nicolas, Pitpitan, Mambog, Matimbo, Panasahan, Bagna, Atlag, Sto. Rosario /
                    San Juan.
                  </p>
                  <p className="mt-1 text-muted">
                    <strong className="text-ink">Fares:</strong> ₱14–₱26 Regular · ₱12–₱22
                    Discounted.
                  </p>
                </article>

                <article className="border border-line bg-kalsada-soft/60 p-3.5">
                  <h3 className="font-signboard text-sm font-extrabold tracking-wide text-brand uppercase">
                    Bulakan ↔ Balagtas
                  </h3>
                  <p className="mt-1.5 text-muted">
                    <strong className="text-ink">Stops:</strong> San Jose / Bagumbayan, Matungao,
                    Panginay, Wawa.
                  </p>
                  <p className="mt-1 text-muted">
                    <strong className="text-ink">Fares:</strong> ₱14–₱16 Regular · ₱12–₱14
                    Discounted.
                  </p>
                </article>

                <article className="border border-line bg-kalsada-soft/60 p-3.5">
                  <h3 className="font-signboard text-sm font-extrabold tracking-wide text-brand uppercase">
                    Bulakan ↔ Guiguinto
                  </h3>
                  <p className="mt-1.5 text-muted">
                    <strong className="text-ink">Stops:</strong> San Jose / Bagumbayan, Matungao,
                    Tuktukan Cruz, Bayan / Guiguinto.
                  </p>
                  <p className="mt-1 text-muted">
                    <strong className="text-ink">Fares:</strong> ₱14 Regular · ₱12 Discounted
                    across all encoded stops.
                  </p>
                </article>
              </div>

              <div>
                <h3 className="font-signboard text-sm font-extrabold tracking-[0.08em] text-brand uppercase">
                  Frequently Asked Questions
                </h3>
                <dl className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="font-bold text-ink">
                      What is the Diesel N Steel (DNS) fare from Bulakan to Malolos and Malolos to
                      Bulakan?
                    </dt>
                    <dd className="mt-0.5 text-muted">
                      Nearby barangays start at ₱14 Regular (₱12 Discounted) and scale up to ₱26
                      Regular (₱22 Discounted) terminal-to-terminal between San Jose / Bagumbayan
                      and Sto. Rosario / San Juan.
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-ink">
                      Which routes are included in the PAMASAHE Diesel N Steel fare matrix?
                    </dt>
                    <dd className="mt-0.5 text-muted">
                      All 6 route directions are included: Bulakan → Malolos, Malolos → Bulakan,
                      Bulakan → Balagtas, Balagtas → Bulakan, Bulakan → Guiguinto, and Guiguinto →
                      Bulakan.
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-ink">
                      What is the fare for Bulakan to Balagtas and Bulakan to Guiguinto in DNS?
                    </dt>
                    <dd className="mt-0.5 text-muted">
                      Bulakan–Balagtas fares are ₱14–₱16 Regular (₱12–₱14 Discounted), and
                      Bulakan–Guiguinto fares are ₱14 Regular (₱12 Discounted).
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-ink">
                      Does PAMASAHE work offline and on mobile while playing Roblox?
                    </dt>
                    <dd className="mt-0.5 text-muted">
                      Yes. PAMASAHE is a local-first, offline-capable PWA built for mobile and
                      desktop companion use while playing Diesel N Steel on Roblox.
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </details>
        </SignboardCard>
      </section>
    </div>
  );
}
