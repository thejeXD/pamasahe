import { useEffect } from "react";
import type { AppSection } from "@/stores/useUiStore";

const SITE_ORIGIN = "https://pamasahe-rblx.netlify.app";

interface SectionMetadata {
  title: string;
  description: string;
  canonicalPath: string;
  ogTitle: string;
  ogDescription: string;
}

const SECTION_METADATA: Record<AppSection, SectionMetadata> = {
  home: {
    title: "PAMASAHE — Sa Biyahe, May Pamasahe | Diesel N Steel Companion",
    description:
      "Your digital jeepney companion for Diesel N Steel on Roblox. Check in-game fares, track trips, and make every biyahe easier — built by Wvlf.",
    canonicalPath: "/",
    ogTitle: "PAMASAHE • Sa Biyahe, May Pamasahe",
    ogDescription:
      "Your digital companion for Diesel N Steel on Roblox. Check fares, manage your trips, and make every biyahe a little easier."
  },
  fares: {
    title: "Fare Guide — PAMASAHE | Diesel N Steel Roblox Fares & Routes",
    description:
      "Interactive Bulakan, Malolos, Balagtas, and Guiguinto fare calculator, stop picker, and full point-to-point fare matrix for Diesel N Steel on Roblox.",
    canonicalPath: "/fare-guide",
    ogTitle: "PAMASAHE Fare Guide • Diesel N Steel Routes & Fares",
    ogDescription:
      "Instantly check regular and discounted passenger fares across Malolos, Balagtas, and Guiguinto routes in Diesel N Steel."
  },
  trips: {
    title: "My Trips & Driver Dashboard — PAMASAHE",
    description:
      "Local-first Diesel N Steel trip tracker and driver logbook. Record runs, track cash, coins, sabit loads, and review your biyahe history offline.",
    canonicalPath: "/trips",
    ogTitle: "PAMASAHE Driver Dashboard • Local Biyahe Logbook",
    ogDescription:
      "Record Diesel N Steel trips, monitor earnings, and review your driving history locally in your browser."
  },
  analytics: {
    title: "Driver Analytics — PAMASAHE",
    description:
      "Desktop analytics workspace for Diesel N Steel drivers. Inspect earnings trends, route and vehicle performance, and EXP progression from stored trips.",
    canonicalPath: "/analytics",
    ogTitle: "PAMASAHE Driver Analytics • Diesel N Steel Insights",
    ogDescription:
      "Explore real earnings trends, route breakdowns, and vehicle performance calculated directly from your recorded trips."
  },
  settings: {
    title: "Settings & Fare Matrix — PAMASAHE",
    description:
      "Customize your Diesel N Steel fare matrix, desktop keyboard shortcuts, default jeepney, and JSON local storage backups in PAMASAHE.",
    canonicalPath: "/settings",
    ogTitle: "PAMASAHE Settings • Fare Matrix, Shortcuts & Local Backups",
    ogDescription:
      "Configure editable fares, keyboard shortcuts, preferences, and local-first IndexedDB backups."
  }
};

function upsertMeta(selector: string, attribute: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attribute, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/**
 * Keeps document title, meta description, canonical URL, and Open Graph / Twitter tags
 * distinct and accurate for each PAMASAHE section.
 */
export function usePageMetadata(section: AppSection): void {
  useEffect(() => {
    if (typeof document === "undefined") return;

    const meta = SECTION_METADATA[section];
    const canonicalUrl = `${SITE_ORIGIN}${meta.canonicalPath}`;

    document.title = meta.title;
    upsertMeta('meta[name="description"]', "name", "description", meta.description);
    upsertCanonical(canonicalUrl);

    upsertMeta('meta[property="og:title"]', "property", "og:title", meta.ogTitle);
    upsertMeta('meta[property="og:description"]', "property", "og:description", meta.ogDescription);
    upsertMeta('meta[property="og:url"]', "property", "og:url", canonicalUrl);

    upsertMeta('meta[name="twitter:title"]', "name", "twitter:title", meta.ogTitle);
    upsertMeta('meta[name="twitter:description"]', "name", "twitter:description", meta.ogDescription);
    upsertMeta('meta[name="twitter:url"]', "name", "twitter:url", canonicalUrl);
  }, [section]);
}
