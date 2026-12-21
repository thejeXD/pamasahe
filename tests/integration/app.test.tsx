import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "@/App";
import { db } from "@/db/pamasaheDb";
import { normalizeTripRecord } from "@/domain/trips/tripMath";
import { useFareStore } from "@/stores/useFareStore";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useTripsStore } from "@/stores/useTripsStore";
import { useUiStore } from "@/stores/useUiStore";

describe("PAMASAHE V2 App Integration & Security", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    await db.trips.clear();
    await db.activeTrip.clear();
    await db.playerStats.clear();
    await db.statSnapshots.clear();
    await db.fareConfig.clear();
    await db.safetyBackups.clear();

    // Mark notices acknowledged so Fare Guide & Trips render cleanly in tests
    window.localStorage.setItem(
      "pamasahe:v2:legal",
      JSON.stringify({
        firstVisitAcknowledged: true,
        noticeVersion: "2.0",
        tripsPrivacyAcknowledged: true
      })
    );
    window.localStorage.setItem(
      "pamasahe:v2:settings",
      JSON.stringify({
        selectedVehicleId: "sarao-custombuilt-m2",
        hasCompletedVehicleSetup: true,
        defaultLandingSection: "home",
        hasCustomLandingSection: false,
        defaultFareMode: "quick",
        defaultPassengerCount: 1,
        density: "comfortable",
        showShortcutHints: true,
        confirmBeforeCancelTrip: true,
        autoBackupBeforeDestructive: true,
        lastBackupExportedAt: null
      })
    );

    useUiStore.setState({
      activeSection: "home",
      activeSettingsTab: "general",
      legalModalTab: null,
      showFirstVisitModal: false,
      showTripsPrivacyModal: false
    });
    useTripsStore.setState({ hydrated: false, trips: [], activeTrip: null });
    useSettingsStore.getState().hydrate();
    await useFareStore.getState().hydrate(true);
  });

  it("renders the new Home landing page by default, supports Discord copy, and navigates to Fare Guide", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true
    });

    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: /sa biyahe, may pamasahe\./i })
      ).toBeInTheDocument();
    });

    // Story, How to Use, and Community Feedback sections
    expect(screen.getByText(/built out of necessity\./i)).toBeInTheDocument();
    expect(screen.getByText(/madali lang ang biyahe\./i)).toBeInTheDocument();
    expect(screen.getByText(/may suggestion ka\?/i)).toBeInTheDocument();
    expect(screen.getByText("greywolfxd")).toBeInTheDocument();

    // Unique homepage SEO metadata
    expect(document.title).toContain("PAMASAHE — Sa Biyahe, May Pamasahe");
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      "https://pamasahe-rblx.netlify.app/"
    );

    // Copy Discord username button works
    const copyBtn = screen.getByRole("button", { name: /copy discord username greywolfxd/i });
    await user.click(copyBtn);
    expect(writeText).toHaveBeenCalledWith("greywolfxd");
    expect(screen.getByText("Copied!")).toBeInTheDocument();

    // Primary Hero CTA navigates to Fare Guide with distinct route & SEO metadata
    const exploreButtons = screen.getAllByRole("button", { name: /explore pamasahe/i });
    await user.click(exploreButtons[0]);

    await waitFor(() => {
      expect(screen.getByText("QUICK FARE LOOKUP")).toBeInTheDocument();
    });
    expect(window.location.pathname).toBe("/fare-guide");
    expect(document.title).toContain("Fare Guide — PAMASAHE");
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      "https://pamasahe-rblx.netlify.app/fare-guide"
    );
  });

  it("renders Fare Guide, footer attribution Built by Wvlf linked to wolfbuilds.xyz, and updates multiplied fares", async () => {
    const user = userEvent.setup();
    useUiStore.setState({ activeSection: "fares" });
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText("QUICK FARE LOOKUP")).toBeInTheDocument();
    });

    // Check required footer attribution & link
    const wvlfLink = screen.getByRole("link", { name: /wvlf/i });
    expect(wvlfLink).toHaveAttribute("href", "https://www.wolfbuilds.xyz/");

    // Default Bulakan -> Malolos terminal fare: ₱26 regular / ₱22 discounted for 1P
    expect(screen.getAllByText("₱26").length).toBeGreaterThan(0);
    expect(screen.getAllByText("₱22").length).toBeGreaterThan(0);

    // Click 3 passengers button -> ₱78 / ₱66
    const pax3Btn = screen.getByRole("button", { name: /^3$/ });
    await user.click(pax3Btn);

    expect(screen.getAllByText("₱78").length).toBeGreaterThan(0);
    expect(screen.getAllByText("₱66").length).toBeGreaterThan(0);
  });

  it("safely escapes XSS payloads inside trip records rendered in My Trips history", async () => {
    const xssPayload = '<img src=x onerror="window.__pamasahe_xss=true">';
    const maliciousTrip = normalizeTripRecord({
      id: "xss-test-1",
      vehicleId: "sarao-custombuilt-m2",
      vehicleName: xssPayload,
      vehicleCapacity: 18,
      routeId: "malolos",
      direction: "forward",
      origin: xssPayload,
      destination: "Malolos",
      startingCash: 1000,
      endingCash: 1500,
      startingCoins: 10,
      endingCoins: 15,
      startedAt: Date.now() - 600000,
      endedAt: Date.now() - 60000,
      durationMs: 540000,
      status: "completed"
    })!;

    await db.trips.put(maliciousTrip);
    useUiStore.setState({ activeSection: "trips" });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText("BIYAHE HISTORY")).toBeInTheDocument();
    });

    // Malicious HTML string must appear literally as escaped text, never as an injected <img> element
    expect(screen.getAllByText(xssPayload).length).toBeGreaterThan(0);
    expect(document.querySelector('img[src="x"]')).toBeNull();
    expect((window as unknown as Record<string, unknown>).__pamasahe_xss).toBeUndefined();
  });
});
