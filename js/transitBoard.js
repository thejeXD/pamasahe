/**
 * TRANSIT BOARD - Information-First Public Transport Wayfinding Fare Board
 * 
 * Inspired by Philippine MRT/LRT station signage, modern railway fare boards,
 * and public transportation wayfinding systems.
 * 
 * CORE ARCHITECTURAL PRINCIPLES:
 * 1. Single Source of Truth: route, direction, boarding stop, and drop-off stop.
 * 2. Terminals are defaults, not locked fare origins.
 * 3. Every fare view reads from the same current-route matrix.
 * 4. Visual Journey Feedback: the travelled segment between Origin and Selected Destination is highlighted
 *    in the route line; stations beyond the destination are muted.
 * 5. Dynamic Passenger Multiplier: ONLY displays base fares present on the current route/direction.
 * 6. Dual Selected Fare Highlighting: highlights BOTH Regular (route accent) and Discounted (red accent)
 *    rows in the multiplier board for the selected destination.
 */

const TransitBoard = {
  // Transit Lines configuration with line codes & flat colors
  lines: {
    malolos: {
      code: "ML",
      id: "malolos",
      name: "MALOLOS LINE",
      color: "var(--color-malolos)", // Centralized in the Tailwind theme
      forward: {
        routeId: "bulakan-malolos",
        directionLabel: "BULAKAN / SAN JOSE ➔ MALOLOS",
        originTerminal: "San Jose",
        originDisplay: "BULAKAN / SAN JOSE",
        originCode: "SJ",
        destTerminal: "Sto. Rosario / San Juan",
        destDisplay: "MALOLOS",
        destCode: "SR",
        defaultDestination: "Sto. Rosario / San Juan",
        stations: [
          { name: "San Jose", code: "SJ", label: "San Jose", isTerminal: true, sub: "Bulakan Hub" },
          { name: "Maysantol", code: "MY", label: "Maysantol" },
          { name: "San Nicolas", code: "SN", label: "San Nicolas" },
          { name: "Pitpitan", code: "PP", label: "Pitpitan" },
          { name: "Mambog", code: "MB", label: "Mambog" },
          { name: "Matimbo", code: "MT", label: "Matimbo", sub: "Transfer" },
          { name: "Panasahan", code: "PN", label: "Panasahan" },
          { name: "Bagna", code: "BG", label: "Bagna" },
          { name: "Atlag", code: "AT", label: "Atlag" },
          { name: "Sto. Rosario / San Juan", code: "SR", label: "Sto. Rosario", isTerminal: true, sub: "Malolos Hub" }
        ]
      },
      reverse: {
        routeId: "malolos-bulakan",
        directionLabel: "MALOLOS ➔ BULAKAN / SAN JOSE",
        originTerminal: "Sto. Rosario",
        originDisplay: "MALOLOS / STO. ROSARIO",
        originCode: "SR",
        destTerminal: "Bagumbayan / San Jose",
        destDisplay: "BULAKAN",
        destCode: "SJ",
        defaultDestination: "Bagumbayan / San Jose",
        stations: [
          { name: "Sto. Rosario", code: "SR", label: "Sto. Rosario", isTerminal: true, sub: "Malolos Hub" },
          { name: "Atlag", code: "AT", label: "Atlag" },
          { name: "Bagna", code: "BG", label: "Bagna" },
          { name: "Panasahan", code: "PN", label: "Panasahan" },
          { name: "Matimbo", code: "MT", label: "Matimbo", sub: "Transfer" },
          { name: "Mambog", code: "MB", label: "Mambog" },
          { name: "Pitpitan", code: "PP", label: "Pitpitan" },
          { name: "San Nicolas", code: "SN", label: "San Nicolas" },
          { name: "Maysantol", code: "MY", label: "Maysantol" },
          { name: "Bagumbayan / San Jose", code: "SJ", label: "San Jose", isTerminal: true, sub: "Bulakan Hub" }
        ]
      }
    },

    balagtas: {
      code: "BL",
      id: "balagtas",
      name: "BALAGTAS LINE",
      color: "var(--color-balagtas)", // Centralized in the Tailwind theme
      forward: {
        routeId: "bulakan-balagtas",
        directionLabel: "BULAKAN / SAN JOSE ➔ BALAGTAS",
        originTerminal: "San Jose",
        originDisplay: "BULAKAN / SAN JOSE",
        originCode: "SJ",
        destTerminal: "Wawa",
        destDisplay: "BALAGTAS",
        destCode: "WW",
        defaultDestination: "Wawa",
        stations: [
          { name: "San Jose", code: "SJ", label: "San Jose", isTerminal: true, sub: "Bulakan Hub" },
          { name: "Matungao", code: "MT", label: "Matungao" },
          { name: "Panginay", code: "PG", label: "Panginay" },
          { name: "Wawa", code: "WW", label: "Wawa", isTerminal: true, sub: "Balagtas Hub" }
        ]
      },
      reverse: {
        routeId: "balagtas-bulakan",
        directionLabel: "BALAGTAS ➔ BULAKAN / SAN JOSE",
        originTerminal: "Wawa",
        originDisplay: "BALAGTAS / WAWA",
        originCode: "WW",
        destTerminal: "Bagumbayan / San Jose",
        destDisplay: "BULAKAN",
        destCode: "SJ",
        defaultDestination: "Bagumbayan / San Jose",
        stations: [
          { name: "Wawa", code: "WW", label: "Wawa", isTerminal: true, sub: "Balagtas Hub" },
          { name: "Panginay", code: "PG", label: "Panginay" },
          { name: "Matungao", code: "MT", label: "Matungao" },
          { name: "Bagumbayan / San Jose", code: "SJ", label: "San Jose", isTerminal: true, sub: "Bulakan Hub" }
        ]
      }
    },

    guiguinto: {
      code: "GL",
      id: "guiguinto",
      name: "GUIGUINTO LINE",
      color: "var(--color-guiguinto)", // Centralized in the Tailwind theme
      forward: {
        routeId: "bulakan-guiguinto",
        directionLabel: "BULAKAN / SAN JOSE ➔ GUIGUINTO",
        originTerminal: "San Jose",
        originDisplay: "BULAKAN / SAN JOSE",
        originCode: "SJ",
        destTerminal: "Bayan",
        destDisplay: "GUIGUINTO",
        destCode: "BY",
        defaultDestination: "Bayan",
        stations: [
          { name: "San Jose", code: "SJ", label: "San Jose", isTerminal: true, sub: "Bulakan Hub" },
          { name: "Matungao", code: "MT", label: "Matungao" },
          { name: "Tuktukan Cruz", code: "TK", label: "Tuktukan" },
          { name: "Bayan", code: "BY", label: "Bayan", isTerminal: true, sub: "Guiguinto Hub" }
        ]
      },
      reverse: {
        routeId: "guiguinto-bulakan",
        directionLabel: "GUIGUINTO ➔ BULAKAN / SAN JOSE",
        originTerminal: "Guiguinto",
        originDisplay: "GUIGUINTO (BAYAN)",
        originCode: "BY",
        destTerminal: "Bagumbayan / San Jose",
        destDisplay: "BULAKAN",
        destCode: "SJ",
        defaultDestination: "Bagumbayan / San Jose",
        stations: [
          { name: "Guiguinto", code: "BY", label: "Bayan", isTerminal: true, sub: "Guiguinto Hub" },
          { name: "Matungao", code: "MT", label: "Matungao" },
          { name: "Tuktukan Cruz", code: "TK", label: "Tuktukan" },
          { name: "Bagumbayan / San Jose", code: "SJ", label: "San Jose", isTerminal: true, sub: "Bulakan Hub" }
        ]
      }
    }
  },

  STORAGE_KEY: "pamasahe_transit_board_v3",

  // Single Source of Truth
  activeLineKey: "malolos",
  isReverse: false,
  boardingStop: null,
  dropOffStop: null,
  fareMode: "quick",
  passengerCount: 1,
  stopPickerContext: null,
  matrixSelectionNotice: false,

  init() {
    this.loadState();
    this.ensureValidStops();
    this.bindEvents();
    this.render();
  },

  loadState() {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY) || localStorage.getItem("pamasahe_transit_board_v2");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.lineKey && this.lines[parsed.lineKey]) {
          this.activeLineKey = parsed.lineKey;
        }
        if (typeof parsed.isReverse === "boolean") {
          this.isReverse = parsed.isReverse;
        }
        if (parsed.boardingStop) this.boardingStop = parsed.boardingStop;
        if (["all", "from-stop", "quick"].includes(parsed.fareMode)) this.fareMode = parsed.fareMode;
        if (Number.isInteger(parsed.passengerCount)) {
          this.passengerCount = Math.min(5, Math.max(1, parsed.passengerCount));
        }
      }
    } catch (e) {
      console.warn("Failed to load state:", e);
    }
  },

  saveState() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify({
        lineKey: this.activeLineKey,
        isReverse: this.isReverse,
        boardingStop: this.boardingStop,
        fareMode: this.fareMode,
        passengerCount: this.passengerCount
      }));
    } catch (e) {
      console.warn("Failed to save state:", e);
    }
  },

  getCurrentLine() {
    return this.lines[this.activeLineKey];
  },

  getCurrentDirectionData() {
    const line = this.getCurrentLine();
    return this.isReverse ? line.reverse : line.forward;
  },

  getCurrentRoute() {
    return FARE_DATA.getRoute(this.getCurrentDirectionData().routeId);
  },

  getStationMeta(stopName) {
    const dir = this.getCurrentDirectionData();
    const normalized = String(stopName || "").toLowerCase();
    const station = dir.stations.find(st => st.name.toLowerCase() === normalized || st.label.toLowerCase() === normalized);
    if (station) return station;
    const code = String(stopName || "").split(/[\s/]+/).filter(Boolean).map(part => part[0]).join("").slice(0, 2).toUpperCase();
    return { name: stopName, label: stopName, code: code || "ST", isTerminal: false };
  },

  getBoardingStops() {
    const route = this.getCurrentRoute();
    return (route?.origins || []).filter(stop => route.matrix?.[stop]).map(stop => this.getStationMeta(stop));
  },

  getValidDropOffStops(boardingStop = this.boardingStop) {
    const route = this.getCurrentRoute();
    if (!route?.matrix?.[boardingStop]) return [];
    return Object.keys(route.matrix[boardingStop])
      .filter(stop => stop !== boardingStop)
      .map(stop => this.getStationMeta(stop));
  },

  ensureValidStops(resetBoarding = false) {
    const dir = this.getCurrentDirectionData();
    const boardingNames = this.getBoardingStops().map(stop => stop.name);
    if (resetBoarding || !boardingNames.includes(this.boardingStop)) {
      this.boardingStop = boardingNames.includes(dir.originTerminal) ? dir.originTerminal : boardingNames[0];
    }

    const validDropOffs = this.getValidDropOffStops().map(stop => stop.name);
    if (!validDropOffs.includes(this.dropOffStop)) {
      const preferred = [dir.defaultDestination, dir.destTerminal].find(stop => validDropOffs.includes(stop));
      this.dropOffStop = preferred || validDropOffs[validDropOffs.length - 1] || null;
    }
  },

  setLine(lineKey) {
    if (!this.lines[lineKey]) return;
    this.activeLineKey = lineKey;
    this.matrixSelectionNotice = false;
    this.ensureValidStops(true);
    this.render();
    this.saveState();
  },

  toggleDirection() {
    this.isReverse = !this.isReverse;
    this.matrixSelectionNotice = false;
    this.ensureValidStops(true);
    this.render();
    this.saveState();
  },

  setBoardingStop(stopName) {
    if (!this.getBoardingStops().some(stop => stop.name === stopName)) return;
    this.boardingStop = stopName;
    this.matrixSelectionNotice = false;
    this.ensureValidStops();
    this.render();
    this.saveState();
  },

  setDropOffStop(stopName) {
    if (!this.getValidDropOffStops().some(stop => stop.name === stopName)) return;
    this.dropOffStop = stopName;
    this.matrixSelectionNotice = false;
    this.render();
  },

  setFareMode(mode, persist = true) {
    if (!["all", "from-stop", "quick"].includes(mode)) return;
    this.fareMode = mode;
    this.renderFareMode();
    this.updateFareModeControls();
    if (persist) this.saveState();
  },

  setPassengerCount(count) {
    const nextCount = Math.min(5, Math.max(1, Number(count) || 1));
    if (nextCount === this.passengerCount) return;
    this.passengerCount = nextCount;
    this.render();
    this.saveState();
  },

  setTerminalToTerminal() {
    this.ensureValidStops(true);
    const dir = this.getCurrentDirectionData();
    const validDropOffs = this.getValidDropOffStops().map(stop => stop.name);
    this.dropOffStop = [dir.defaultDestination, dir.destTerminal].find(stop => validDropOffs.includes(stop)) || validDropOffs[validDropOffs.length - 1] || null;
    this.fareMode = "quick";
    this.matrixSelectionNotice = false;
    this.render();
    this.saveState();
  },

  getSelectedFare() {
    if (!this.boardingStop || !this.dropOffStop) return null;
    return FARE_DATA.getFare(this.getCurrentDirectionData().routeId, this.boardingStop, this.dropOffStop);
  },

  // Calculate dynamic route fare statistics
  getRouteFareData() {
    const dir = this.getCurrentDirectionData();
    const routeId = dir.routeId;
    const origin = this.boardingStop;
    const stations = this.getValidDropOffStops();

    const destinationFares = []; // { name, label, code, isTerminal, regular, discounted }
    const uniqueFaresSet = new Set();
    const fareUsageMap = {}; // fareNum -> { isRegular: bool, isDiscounted: bool }

    stations.forEach(st => {
      const fare = FARE_DATA.getFare(routeId, origin, st.name);
      if (fare) {
        destinationFares.push({
          name: st.name,
          label: st.label,
          code: st.code,
          isTerminal: st.isTerminal,
          regular: fare.regular,
          discounted: fare.discounted
        });

        uniqueFaresSet.add(fare.regular);
        uniqueFaresSet.add(fare.discounted);

        if (!fareUsageMap[fare.regular]) fareUsageMap[fare.regular] = { isRegular: false, isDiscounted: false };
        fareUsageMap[fare.regular].isRegular = true;

        if (!fareUsageMap[fare.discounted]) fareUsageMap[fare.discounted] = { isRegular: false, isDiscounted: false };
        fareUsageMap[fare.discounted].isDiscounted = true;
      }
    });

    const uniqueFares = Array.from(uniqueFaresSet).sort((a, b) => a - b);

    // Current selected fare
    const selectedFareObj = destinationFares.find(d => d.name === this.dropOffStop) || destinationFares[destinationFares.length - 1];

    return {
      destinationFares,
      uniqueFares,
      fareUsageMap,
      selectedFare: selectedFareObj
    };
  },

  render() {
    const fareData = this.getRouteFareData();
    this.renderHeader();
    this.renderCurrentTripStrip(fareData);
    this.renderMobileRouteController(fareData);
    this.renderHorizontalMetroLine();
    this.renderFareMode();
    this.renderMatrixTable();
    this.updateFareModeControls();
    this.renderActiveDriveContext();
  },

  // 1. HEADER & WAYFINDING SIGNAGE
  renderHeader() {
    const line = this.getCurrentLine();
    const dir = this.getCurrentDirectionData();

    // Line Switcher Tabs
    document.querySelectorAll(".transit-line-tab").forEach(tab => {
      const isActive = tab.dataset.line === this.activeLineKey;
      tab.classList.toggle("active", isActive);
      tab.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    // Direction Banner
    const dirPill = document.getElementById("signageLineBadge");
    if (dirPill) {
      dirPill.textContent = line.code;
      dirPill.style.backgroundColor = line.color;
    }

    const dirTitle = document.getElementById("signageDirectionText");
    if (dirTitle) {
      dirTitle.textContent = dir.directionLabel;
    }

    const lockedOriginLabel = document.getElementById("lockedOriginText");
    if (lockedOriginLabel) {
      lockedOriginLabel.textContent = dir.originDisplay;
    }
  },

  // 2. VERY OBVIOUS CURRENT TRIP INDICATOR STRIP
  renderCurrentTripStrip(fareData) {
    const container = document.getElementById("currentTripStrip");
    if (!container) return;

    const line = this.getCurrentLine();
    const dir = this.getCurrentDirectionData();
    const sel = fareData.selectedFare;
    const boardingName = this.getStationMeta(this.boardingStop).label;

    const regFare = sel ? `₱${sel.regular * this.passengerCount}` : "—";
    const discFare = sel ? `₱${sel.discounted * this.passengerCount}` : "—";
    const destName = sel ? sel.label : this.dropOffStop;

    container.innerHTML = `
      <div class="current-trip-sign" style="--line-accent: ${line.color};">
        <div class="trip-sign-left">
          <span class="trip-tag-pill">CURRENT FARE</span>
          <span class="trip-line-pill" style="background-color: ${line.color};">${line.code}</span>
          <div class="trip-sign-route">
            <span class="sign-station origin">
              <span class="sign-bullet origin-bullet"></span>
              <strong>${boardingName}</strong>
            </span>
            <span class="sign-track-connector">
              <span class="track-fill" style="background-color: ${line.color};"></span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </span>
            <span class="sign-station dest">
              <span class="sign-bullet dest-bullet" style="background-color: ${line.color};"></span>
              <strong class="dest-strong">${destName}</strong>
            </span>
          </div>
        </div>

        <div class="trip-sign-right">
          <div class="trip-fare-box trip-reg-box">
            <span class="tf-label">REGULAR · ${this.passengerCount}P</span>
            <span class="tf-price">${regFare}</span>
          </div>
          <div class="trip-fare-box trip-disc-box">
            <span class="tf-label">DISCOUNT · ${this.passengerCount}P</span>
            <span class="tf-price disc">${discFare}</span>
          </div>
        </div>
      </div>
    `;
  },

  // Phone-first route summary. Desktop and tablet retain the full signage above.
  renderMobileRouteController(fareData) {
    const container = document.getElementById("mobileRouteController");
    if (!container) return;

    const line = this.getCurrentLine();
    const dir = this.getCurrentDirectionData();
    const selectedFare = fareData.selectedFare;
    const destination = selectedFare ? selectedFare.label : this.dropOffStop;
    const boarding = this.getStationMeta(this.boardingStop);
    const regular = selectedFare ? `₱${selectedFare.regular * this.passengerCount}` : "—";
    const discount = selectedFare ? `₱${selectedFare.discounted * this.passengerCount}` : "—";
    const terminalMarker = selectedFare?.isTerminal ? `<span class="mobile-terminal-marker">TERMINAL</span>` : "";

    container.style.setProperty("--route-color", line.color);
    container.innerHTML = `
      <div class="mobile-route-heading">
        <div class="mobile-route-identity">
          <span class="mobile-route-code" style="background-color: ${line.color};">${line.code}</span>
          <span class="mobile-route-board-name">
            <strong>${line.name.replace(" LINE", "")}</strong>
            <small>${dir.originCode} ↔ ${dir.destCode} · ROUTE BOARD</small>
          </span>
        </div>
        <button type="button" class="mobile-route-reverse" aria-label="Reverse route direction">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><path d="M7 16V4m0 0L3 8m4-4l4 4m6 4v8m0 0l4-4m-4 4l-4-4"/></svg>
          <span>REVERSE</span>
        </button>
      </div>
      <div class="mobile-journey-summary">
        <div class="mobile-stop-summary">
          <strong>${boarding.label}</strong>
          <span>BOARDING · ${boarding.code}</span>
        </div>
        <span class="mobile-journey-track" aria-hidden="true"><span></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg></span>
        <div class="mobile-stop-summary selected">
          <strong>${destination}</strong>
          <span>SELECTED DESTINATION</span>
          ${terminalMarker}
        </div>
      </div>
      <div class="mobile-fare-summary">
        <div>
          <span>REGULAR · ${this.passengerCount}P</span>
          <strong>${regular}</strong>
        </div>
        <div class="mobile-discount-fare">
          <span>DISCOUNT · ${this.passengerCount}P</span>
          <strong>${discount}</strong>
        </div>
      </div>
    `;

    container.querySelector(".mobile-route-reverse")?.addEventListener("click", () => {
      this.toggleDirection();
    });
  },

  // 3. HORIZONTAL METRO LINE (Station Diagram across the top with journey highlight)
  renderHorizontalMetroLine() {
    const container = document.getElementById("metroDiagramContainer");
    if (!container) return;

    const line = this.getCurrentLine();
    const dir = this.getCurrentDirectionData();
    const stations = dir.stations;
    const validDropNames = new Set(this.getValidDropOffStops().map(stop => stop.name));

    const boardingIdx = Math.max(0, stations.findIndex(s => s.name === this.boardingStop));
    const destIdx = stations.findIndex(s => s.name === this.dropOffStop);
    const validDestIdx = destIdx > boardingIdx ? destIdx : (stations.length - 1);

    // Calculate percentage width of travelled track segment
    const totalSegments = stations.length - 1;
    const journeyStart = (boardingIdx / totalSegments) * 100;
    const travelledRatio = ((validDestIdx - boardingIdx) / totalSegments) * 100;

    let html = `
      <div class="transit-diagram-wrapper" style="--route-color: ${line.color};">
        <!-- Base Track Line & Travelled Track Container -->
        <div class="diagram-track-bar">
          <div class="diagram-track-base"></div>
          <div class="diagram-track-travelled" style="left: ${journeyStart}%; width: ${travelledRatio}%;"></div>
        </div>

        <div class="diagram-stations-row">
    `;

    stations.forEach((st, idx) => {
      const isOrigin = (idx === boardingIdx);
      const isSelectedDest = (st.name === this.dropOffStop);
      const isSelectable = validDropNames.has(st.name);
      const isPassed = (idx > boardingIdx && idx < validDestIdx);
      const isBeyondDest = (idx < boardingIdx || idx > validDestIdx);

      let nodeClass = "diagram-station-node";
      if (isOrigin) nodeClass += " is-origin";
      if (isSelectedDest) nodeClass += " is-selected-dest";
      if (isPassed) nodeClass += " is-passed";
      if (isBeyondDest) nodeClass += " is-beyond";
      if (isSelectable) nodeClass += " is-selectable";

      html += `
        <div class="${nodeClass}" data-station="${st.name}" title="${st.label}" ${isSelectable ? `role="button" tabindex="0" aria-label="Select ${st.label} as destination"` : ""}>
          <div class="node-marker">
            <span class="node-circle"></span>
            ${isOrigin ? `<span class="terminal-flag origin-flag">BOARD</span>` : ""}
            ${isSelectedDest ? `<span class="terminal-flag dest-flag">DROP-OFF</span>` : ""}
          </div>
          <div class="node-labels">
            <span class="node-code">${st.code}</span>
            <span class="node-name">${st.label}</span>
          </div>
        </div>
      `;
    });

    html += `
        </div>
      </div>
    `;

    container.innerHTML = html;

    // Route diagram updates the shared drop-off selection.
    container.querySelectorAll(".diagram-station-node.is-selectable").forEach(node => {
      const selectStation = () => {
        const stName = node.dataset.station;
        if (stName !== this.boardingStop) {
          this.setDropOffStop(stName);
        }
      };
      node.addEventListener("click", selectStation);
      node.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectStation();
        }
      });
    });

    // Auto-scroll diagram horizontally to keep selected destination station visible on mobile
    try {
      const selNode = container.querySelector(".diagram-station-node.is-selected-dest");
      if (selNode && container.scrollWidth > container.clientWidth) {
        const targetLeft = selNode.offsetLeft - (container.clientWidth / 2) + (selNode.clientWidth / 2);
        container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      }
    } catch (e) {}
  },

  // 4. DESTINATIONS TABLE (Fares from the locked origin terminal with bold selected feedback)
  renderDestinationTable(fareData) {
    const container = document.getElementById("destinationsTableContainer");
    if (!container) return;

    const line = this.getCurrentLine();
    const dir = this.getCurrentDirectionData();
    const destList = fareData.destinationFares;

    let html = `
      <div class="signage-table-card fare-board-frame" style="--route-color: ${line.color};">
        <div class="signage-card-header" style="border-top-color: ${line.color};">
          <div class="header-left">
            <span class="line-badge-sm" style="background-color: ${line.color};">${line.code}</span>
            <div>
              <h2 class="card-title">FARES FROM ${dir.originDisplay}</h2>
              <span class="card-sub">Fixed origin: ${dir.originDisplay} · Tap any destination to select</span>
            </div>
          </div>
          <div class="board-header-meta">
            <span class="board-reference">FARE BOARD · ${line.code}-01</span>
            <div class="legend-row">
              <span class="legend-box legend-reg">REGULAR</span>
              <span class="legend-box legend-disc">STUDENT / SENIOR (20%)</span>
            </div>
          </div>
        </div>

        <div class="table-scroll-wrapper">
          <table class="transit-table destination-fare-table">
            <thead>
              <tr>
                <th class="th-station">DESTINATION STOP</th>
                <th class="th-code col-desktop-only">CODE</th>
                <th class="th-reg">
                  <span class="col-lbl-full">REGULAR</span>
                  <span class="col-lbl-short">REG</span>
                </th>
                <th class="th-disc">
                  <span class="col-lbl-full">STUDENT / SENIOR</span>
                  <span class="col-lbl-short">DISC</span>
                </th>
              </tr>
            </thead>
            <tbody>
    `;

    destList.forEach(item => {
      const isSelected = (item.name === this.dropOffStop);

      html += `
        <tr class="destination-row ${isSelected ? "is-selected-destination" : ""}" data-dest="${item.name}" role="button" tabindex="0" aria-label="Select ${item.label} as destination">
          <td class="td-station">
            <span class="dest-indicator ${isSelected ? "active" : ""}">
              ${isSelected ? "▶" : "●"}
            </span>
            <div class="dest-text-wrap">
              <div class="dest-title-line">
                <span class="dest-code-pill col-mobile-only">${item.code}</span>
                <span class="dest-name">${item.label}</span>
                ${item.isTerminal ? `<span class="tag-hub">TERMINAL</span>` : ""}
              </div>
              ${isSelected ? `<span class="badge-selected-tag" style="background-color: ${line.color};">CURRENT ROUTE · SELECTED</span>` : ""}
            </div>
          </td>
          <td class="td-code col-desktop-only">${item.code}</td>
          <td class="td-reg">
            <span class="fare-num reg-num">₱${item.regular}</span>
          </td>
          <td class="td-disc">
            <span class="fare-num disc-num">₱${item.discounted}</span>
          </td>
        </tr>
      `;
    });

    html += `
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = html;

    // Synchronized destination selection.
    container.querySelectorAll(".destination-row").forEach(row => {
      const selectDestination = () => this.setDropOffStop(row.dataset.dest);
      row.addEventListener("click", selectDestination);
      row.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectDestination();
        }
      });
    });
  },

  // 5. EXACT PASSENGER MULTIPLIER TABLE (Dynamic fares for current route, dual highlight)
  renderExactMultiplier(fareData) {
    const container = document.getElementById("exactMultiplierContainer");
    if (!container) return;

    const line = this.getCurrentLine();
    const sel = fareData.selectedFare;
    const activeReg = sel ? sel.regular : null;
    const activeDisc = sel ? sel.discounted : null;
    const selDestLabel = sel ? sel.label : this.dropOffStop;

    // Dynamic fares list (ONLY fares used in current route/direction)
    const uniqueFares = fareData.uniqueFares;
    const usageMap = fareData.fareUsageMap;

    let html = `
      <div class="signage-table-card fare-board-frame" style="--route-color: ${line.color};">
        <div class="signage-card-header yellow-header">
          <div>
            <h2 class="card-title">EXACT FARE / PASSENGER MULTIPLIER</h2>
            <span class="card-sub">Showing fares used on ${line.name} (${line.code}) • Glanceable 1 to 5 passengers</span>
          </div>
          <div class="board-header-meta">
            <span class="board-reference">FARE BOARD · ${line.code}-02</span>
            <div class="multiplier-legend-box">
              <span class="legend-color-dot black-dot"></span> <span>REGULAR</span>
              <span class="legend-color-dot red-dot"></span> <span>STUDENT / SENIOR</span>
            </div>
          </div>
        </div>

        <div class="table-scroll-wrapper">
          <table class="transit-table multiplier-table">
            <thead>
              <tr>
                <th class="th-base">BASE FARE & ROLE</th>
                <th class="th-pax">1P</th>
                <th class="th-pax">2P</th>
                <th class="th-pax">3P</th>
                <th class="th-pax">4P</th>
                <th class="th-pax">5P</th>
              </tr>
            </thead>
            <tbody>
    `;

    uniqueFares.forEach(fare => {
      const isRegSelected = (fare === activeReg);
      const isDiscSelected = (fare === activeDisc);

      let rowClass = "multiplier-row";
      if (isRegSelected) rowClass += " active-reg-row";
      if (isDiscSelected) rowClass += " active-disc-row";

      // Role tag from usageMap
      const usage = usageMap[fare] || { isRegular: false, isDiscounted: false };
      let roleLabel = "";
      if (usage.isRegular && usage.isDiscounted) {
        roleLabel = `<span class="fare-role-tag both">REG • DISC</span>`;
      } else if (usage.isRegular) {
        roleLabel = `<span class="fare-role-tag reg">REGULAR</span>`;
      } else if (usage.isDiscounted) {
        roleLabel = `<span class="fare-role-tag disc">DISCOUNTED</span>`;
      }

      // Selection indicator badge
      let selectionBadge = "";
      if (isRegSelected && isDiscSelected) {
        selectionBadge = `<span class="fare-match-badge match-both"><span class="badge-text-full">REG & DISC FOR ${selDestLabel}</span><span class="badge-text-mobile">REG & DISC</span></span>`;
      } else if (isRegSelected) {
        selectionBadge = `<span class="fare-match-badge match-reg" style="color: ${line.color};"><span class="badge-text-full">← REGULAR FOR ${selDestLabel}</span><span class="badge-text-mobile">← REG</span></span>`;
      } else if (isDiscSelected) {
        selectionBadge = `<span class="fare-match-badge match-disc"><span class="badge-text-full">← DISCOUNTED FOR ${selDestLabel}</span><span class="badge-text-mobile">← DISC</span></span>`;
      }

      html += `
        <tr class="${rowClass}">
          <td class="td-base">
            <div class="base-fare-info">
              <span class="base-amount">₱${fare}</span>
              ${roleLabel}
            </div>
            ${selectionBadge}
          </td>
          <td class="td-pax" data-label="1 Passenger">₱${fare * 1}</td>
          <td class="td-pax" data-label="2 Passengers">₱${fare * 2}</td>
          <td class="td-pax" data-label="3 Passengers">₱${fare * 3}</td>
          <td class="td-pax" data-label="4 Passengers">₱${fare * 4}</td>
          <td class="td-pax highlight-5p" data-label="5 Passengers">₱${fare * 5}</td>
        </tr>
      `;
    });

    html += `
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = html;
  },

  // Three working fare views share the same boarding/drop-off selection.
  renderFareMode() {
    const container = document.getElementById("fareModeContent");
    if (!container) return;

    if (this.fareMode === "from-stop") {
      this.renderFromStopMode(container);
    } else if (this.fareMode === "quick") {
      this.renderQuickLookupMode(container);
    } else {
      this.renderAllFaresMode(container);
    }

    this.bindFareModeContentEvents(container);
  },

  renderAllFaresMode(container) {
    const line = this.getCurrentLine();
    const dir = this.getCurrentDirectionData();
    const route = this.getCurrentRoute();
    const groups = this.getBoardingStops();

    const groupHtml = groups.map(origin => {
      const destinations = this.getValidDropOffStops(origin.name);
      if (!destinations.length) return "";
      const rows = destinations.map(dest => {
        const fare = FARE_DATA.getFare(route.id, origin.name, dest.name);
        const isSelected = origin.name === this.boardingStop && dest.name === this.dropOffStop;
        return `
          <button type="button" class="cheat-fare-row ${isSelected ? "selected" : ""}" data-pair-origin="${origin.name}" data-pair-destination="${dest.name}">
            <span class="cheat-destination"><small>${dest.code}</small>${dest.label}</span>
            <strong>₱${fare.regular * this.passengerCount}</strong>
            <strong class="discount">₱${fare.discounted * this.passengerCount}</strong>
          </button>`;
      }).join("");

      return `
        <details class="fare-origin-group ${origin.name === this.boardingStop ? "current-origin" : ""}" open>
          <summary>
            <span>FROM</span>
            <strong>${origin.label}</strong>
            <small>${origin.code}</small>
            <b class="fare-group-toggle" aria-hidden="true"></b>
          </summary>
          <div class="cheat-column-labels"><span>DROP-OFF</span><span>REG ×${this.passengerCount}</span><span>DISC ×${this.passengerCount}</span></div>
          <div class="cheat-fare-list">${rows}</div>
        </details>`;
    }).join("");

    container.innerHTML = `
      <section class="fare-board-frame conductor-sheet" style="--route-color: ${line.color};">
        <header class="mode-board-header">
          <div>
            <span class="mode-kicker">CONDUCTOR CHEAT SHEET · ${line.code}-ALL</span>
            <h2>ALL FARES</h2>
            <p>${route.name} · Many fares visible without selecting each stop</p>
          </div>
          <div class="mode-header-actions">
            ${this.renderPassengerCounter()}
            <span class="mode-direction-tag">${dir.originCode} → ${dir.destCode}</span>
          </div>
        </header>
        <div class="all-fares-grid">${groupHtml}</div>
      </section>`;
  },

  renderFromStopMode(container) {
    const line = this.getCurrentLine();
    const route = this.getCurrentRoute();
    const boarding = this.getStationMeta(this.boardingStop);
    const boardingStops = this.getBoardingStops();
    const destinations = this.getValidDropOffStops();
    const rows = destinations.map(dest => {
      const fare = FARE_DATA.getFare(route.id, this.boardingStop, dest.name);
      const isSelected = dest.name === this.dropOffStop;
      return `
        <button type="button" class="from-stop-fare-row ${isSelected ? "selected" : ""}" data-drop-off="${dest.name}">
          <span class="from-stop-name"><small>${dest.code}</small><strong>${dest.label}</strong></span>
          <span class="from-stop-regular">₱${fare.regular * this.passengerCount}</span>
          <span class="from-stop-discount">₱${fare.discounted * this.passengerCount}</span>
        </button>`;
    }).join("");

    container.innerHTML = `
      <section class="fare-board-frame from-stop-board" style="--route-color: ${line.color};">
        <header class="mode-board-header">
          <div>
            <span class="mode-kicker">WORKING VIEW · ${line.code}-FROM</span>
            <h2>FROM A STOP</h2>
            <p>Tap a boarding stop once, then tap the fare you need</p>
          </div>
          <div class="mode-header-actions">
            ${this.renderPassengerCounter()}
            <span class="mode-direction-tag">FROM ${boarding.code}</span>
          </div>
        </header>
        <div class="from-stop-selector-wrap">
          ${this.renderStopDropdown("boarding", boardingStops, this.boardingStop, "BOARDING / SAKAY")}
        </div>
        <div class="from-stop-route-line"><span>FROM ${boarding.label}</span><span></span><strong>TOWARD ${this.getCurrentDirectionData().destDisplay}</strong></div>
        <div class="from-stop-table-head"><span>DESTINATION</span><span>REG ×${this.passengerCount}</span><span>DISC ×${this.passengerCount}</span></div>
        <div class="from-stop-fares">${rows}</div>
      </section>`;
  },

  renderQuickLookupMode(container) {
    const line = this.getCurrentLine();
    const boardingStops = this.getBoardingStops();
    const dropOffStops = this.getValidDropOffStops();
    const fare = this.getSelectedFare();

    container.innerHTML = `
      <section class="fare-board-frame quick-lookup-board" style="--route-color: ${line.color};">
        <header class="mode-board-header">
          <div>
            <span class="mode-kicker">POINT-TO-POINT LOOKUP · ${line.code}-QUICK</span>
            <h2>QUICK FARE</h2>
            <p>Select boarding and drop-off, then adjust passengers</p>
          </div>
          ${this.renderPassengerCounter()}
        </header>
        <div class="quick-stop-route">
          ${this.renderStopDropdown("boarding", boardingStops, this.boardingStop, "BOARDING / SAKAY")}
          <span class="quick-route-arrow" aria-hidden="true"><span></span><b>TO</b><span></span></span>
          ${this.renderStopDropdown("dropoff", dropOffStops, this.dropOffStop, "DROP-OFF / BABA")}
        </div>
        ${fare ? `
          <div class="quick-fare-result">
            <div><span>REGULAR · ${this.passengerCount} PASSENGER${this.passengerCount > 1 ? "S" : ""}</span><strong>₱${fare.regular * this.passengerCount}</strong></div>
            <div class="discount"><span>DISCOUNT · ${this.passengerCount} PASSENGER${this.passengerCount > 1 ? "S" : ""}</span><strong>₱${fare.discounted * this.passengerCount}</strong></div>
          </div>
        ` : `<div class="quick-no-fare">Choose a valid downstream drop-off to see the fare.</div>`}
      </section>`;
  },

  renderStopDropdown(type, stops, selected, label) {
    const options = stops.map(stop => `
      <option value="${stop.name}" ${stop.name === selected ? "selected" : ""}>${stop.code} · ${stop.label}</option>`).join("");

    return `
      <label class="fare-stop-select">
        <span>${label}</span>
        <select data-stop-select="${type}" aria-label="${label}">${options}</select>
      </label>`;
  },

  renderPassengerCounter() {
    const choices = Array.from({ length: 5 }, (_, index) => {
      const count = index + 1;
      const selected = count === this.passengerCount;
      return `<button type="button" data-passenger-count="${count}" aria-pressed="${selected}" class="${selected ? "selected" : ""}">${count}${selected ? " ✓" : ""}</button>`;
    }).join("");
    return `
      <div class="passenger-counter" role="group" aria-label="Passenger count">
        <span>PASSENGERS</span>
        <div>${choices}</div>
      </div>`;
  },

  bindFareModeContentEvents(container) {
    container.querySelectorAll(".fare-origin-group > summary").forEach(summary => {
      summary.addEventListener("click", event => {
        if (window.matchMedia("(min-width: 640px)").matches) event.preventDefault();
      });
    });

    container.querySelectorAll("[data-stop-select]").forEach(select => {
      select.addEventListener("change", () => {
        if (select.dataset.stopSelect === "boarding") {
          this.setBoardingStop(select.value);
        } else {
          this.setDropOffStop(select.value);
        }
      });
    });

    container.querySelectorAll("[data-passenger-count]").forEach(button => {
      button.addEventListener("click", () => this.setPassengerCount(button.dataset.passengerCount));
    });

    container.querySelectorAll("[data-drop-off]").forEach(row => {
      row.addEventListener("click", () => this.setDropOffStop(row.dataset.dropOff));
    });

    container.querySelectorAll("[data-pair-origin]").forEach(row => {
      row.addEventListener("click", () => {
        this.boardingStop = row.dataset.pairOrigin;
        this.dropOffStop = row.dataset.pairDestination;
        this.matrixSelectionNotice = false;
        this.render();
        this.saveState();
      });
    });
  },

  openStopPicker({ title, stops, selected, onSelect }) {
    this.stopPickerContext = { title, stops, selected, onSelect };
    const modal = document.getElementById("stopPickerModal");
    const titleEl = document.getElementById("stopPickerTitle");
    const search = document.getElementById("stopPickerSearch");
    if (!modal) return;
    if (titleEl) titleEl.textContent = title;
    if (search) search.value = "";
    this.renderStopPickerOptions();
    modal.style.display = "flex";
    document.body.classList.add("modal-open");
    requestAnimationFrame(() => search?.focus());
  },

  renderStopPickerOptions(query = "") {
    const list = document.getElementById("stopPickerList");
    if (!list || !this.stopPickerContext) return;
    const normalized = query.trim().toLowerCase();
    const stops = this.stopPickerContext.stops.filter(stop => !normalized || `${stop.code} ${stop.label} ${stop.name}`.toLowerCase().includes(normalized));
    list.innerHTML = stops.length ? stops.map((stop, index) => `
      <button type="button" class="stop-picker-option ${stop.name === this.stopPickerContext.selected ? "selected" : ""}" data-stop-index="${index}" role="option" aria-selected="${stop.name === this.stopPickerContext.selected}">
        <span>${stop.code}</span><strong>${stop.label}</strong>${stop.sub ? `<small>${stop.sub}</small>` : ""}
      </button>`).join("") : `<p class="stop-picker-empty">No matching stops.</p>`;

    list.querySelectorAll("[data-stop-index]").forEach((button, index) => {
      button.addEventListener("click", () => {
        const stop = stops[index];
        const callback = this.stopPickerContext?.onSelect;
        this.closeStopPicker();
        callback?.(stop);
      });
    });
  },

  closeStopPicker() {
    const modal = document.getElementById("stopPickerModal");
    if (modal) modal.style.display = "none";
    this.stopPickerContext = null;
    document.body.classList.remove("modal-open");
  },

  updateFareModeControls() {
    document.querySelectorAll("[data-fare-mode]").forEach(button => {
      const isActive = button.dataset.fareMode === this.fareMode;
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-selected", isActive ? "true" : "false");
    });
  },

  renderActiveDriveContext() {
    const element = document.getElementById("activeDriveContext");
    if (!element) return;
    const trip = window.TripsManager?.state?.activeTrip;
    if (!trip) {
      element.hidden = true;
      return;
    }
    const origin = this.getStationMeta(trip.originStop || trip.origin);
    const destination = this.getStationMeta(trip.destinationStop || trip.destination);
    element.textContent = `CURRENT DRIVE · ${origin.code} → ${destination.code}`;
    element.hidden = false;
  },

  // 6. POINT-TO-POINT FARE MATRIX (Full Authentic Railway Fare Table)
  renderMatrixTable() {
    const container = document.getElementById("pointToPointMatrixContainer");
    if (!container) return;

    const line = this.getCurrentLine();
    const dir = this.getCurrentDirectionData();
    const routeId = dir.routeId;
    const route = FARE_DATA.getRoute(routeId);
    if (!route) return;

    const origins = route.origins;
    const destinations = route.destinations;
    const selectedFare = this.getSelectedFare();

    let html = `
      <div class="signage-table-card fare-board-frame matrix-card" style="--route-color: ${line.color};">
        <div class="signage-card-header" style="border-top-color: ${line.color};">
          <div>
            <h2 class="card-title">POINT-TO-POINT FARE MATRIX</h2>
            <span class="card-sub">${route.name} • Cross-reference point-to-point fares</span>
          </div>
          <div class="board-header-meta">
            <span class="board-reference">FARE BOARD · ${line.code}-03</span>
            <div class="matrix-key">
              <span><b>DARK</b> = Regular</span>
              <span class="key-sep">/</span>
              <span class="text-discount"><b>RED</b> = Student / Senior / PWD</span>
            </div>
          </div>
        </div>

        ${this.matrixSelectionNotice && selectedFare ? `
          <div class="matrix-selection-result">
            <span><b>${this.getStationMeta(this.boardingStop).label}</b> → <b>${this.getStationMeta(this.dropOffStop).label}</b></span>
            <strong>REG ₱${selectedFare.regular}</strong>
            <strong class="text-discount">DISC ₱${selectedFare.discounted}</strong>
            <button type="button" class="btn-open-quick">OPEN QUICK LOOKUP</button>
          </div>` : ""}

        <div class="matrix-overflow-cue" aria-hidden="true">← SWIPE TO VIEW MORE →</div>
        <div class="matrix-scroll-pane">
          <table class="transit-table full-matrix-table" id="fullMatrixTable">
            <thead>
              <tr>
                <th class="matrix-sticky-corner">DESTINATION \\ ORIGIN</th>
    `;

    origins.forEach(orig => {
      const isLockedOrigin = (orig === dir.originTerminal);
      html += `<th class="matrix-orig-header ${isLockedOrigin ? "origin-col" : ""}" data-orig="${orig}">${orig}</th>`;
    });

    html += `
              </tr>
            </thead>
            <tbody>
    `;

    destinations.forEach(dest => {
      const isDestSelected = (dest === this.dropOffStop);
      html += `
        <tr class="${isDestSelected ? "dest-row-highlight" : ""}" data-dest="${dest}">
          <th class="matrix-dest-header ${isDestSelected ? "dest-th-highlight" : ""}">${dest}</th>
      `;

      origins.forEach(orig => {
        const fare = FARE_DATA.getFare(routeId, orig, dest);
        const isSelectedCell = (orig === this.boardingStop && dest === this.dropOffStop);

        if (fare) {
          html += `
            <td class="matrix-fare-cell ${isSelectedCell ? "selected-cell" : ""}"
                data-orig="${orig}"
                data-dest="${dest}"
                role="button"
                tabindex="0"
                aria-label="Select ${dest}; regular fare ${fare.regular} pesos, discounted fare ${fare.discounted} pesos"
                title="${orig} ➔ ${dest}: ₱${fare.regular} / ₱${fare.discounted}">
              <div class="matrix-dual-fare">
                <span class="m-reg">${fare.regular}</span>
                <span class="m-slash">/</span>
                <span class="m-disc">${fare.discounted}</span>
              </div>
            </td>
          `;
        } else {
          html += `<td class="matrix-empty-cell">—</td>`;
        }
      });

      html += `</tr>`;
    });

    html += `
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = html;

    const scrollPane = container.querySelector(".matrix-scroll-pane");
    const overflowCue = container.querySelector(".matrix-overflow-cue");
    if (scrollPane && overflowCue) {
      const updateOverflowCue = () => {
        const hasOverflow = scrollPane.scrollWidth > scrollPane.clientWidth + 2;
        overflowCue.hidden = !hasOverflow || scrollPane.scrollLeft > 12;
      };
      scrollPane.addEventListener("scroll", updateOverflowCue, { passive: true });
      requestAnimationFrame(updateOverflowCue);
    }

    // Crosshair hover and click selection
    const table = document.getElementById("fullMatrixTable");
    if (!table) return;

    table.querySelectorAll(".matrix-fare-cell").forEach(cell => {
      cell.addEventListener("mouseenter", () => {
        const orig = cell.dataset.orig;
        const dest = cell.dataset.dest;
        table.querySelectorAll(".matrix-orig-header").forEach(th => {
          th.classList.toggle("col-hover", th.dataset.orig === orig);
        });
        table.querySelectorAll("tbody tr").forEach(tr => {
          tr.classList.toggle("row-hover", tr.dataset.dest === dest);
        });
      });

      cell.addEventListener("mouseleave", () => {
        table.querySelectorAll(".matrix-orig-header").forEach(th => th.classList.remove("col-hover"));
        table.querySelectorAll("tbody tr").forEach(tr => tr.classList.remove("row-hover"));
      });

      const selectCellDestination = () => {
        const orig = cell.dataset.orig;
        const dest = cell.dataset.dest;
        this.boardingStop = orig;
        this.dropOffStop = dest;
        this.matrixSelectionNotice = true;
        this.render();
        this.saveState();
      };
      cell.addEventListener("click", selectCellDestination);
      cell.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectCellDestination();
        }
      });
    });

    container.querySelector(".btn-open-quick")?.addEventListener("click", () => {
      this.matrixSelectionNotice = false;
      this.setFareMode("quick");
      document.getElementById("fareModeContent")?.scrollIntoView({ block: "start" });
    });
  },

  bindEvents() {
    // Route line switcher tabs
    document.querySelectorAll(".transit-line-tab").forEach(tab => {
      tab.addEventListener("click", () => {
        this.setLine(tab.dataset.line);
      });
    });

    // Direction reverse button
    document.getElementById("btnReverseDirection")?.addEventListener("click", () => {
      this.toggleDirection();
    });

    document.querySelectorAll("[data-fare-mode]").forEach(button => {
      button.addEventListener("click", () => this.setFareMode(button.dataset.fareMode));
    });

    document.getElementById("btnTerminalToTerminal")?.addEventListener("click", () => {
      this.setTerminalToTerminal();
    });

    document.getElementById("btnCloseStopPicker")?.addEventListener("click", () => this.closeStopPicker());
    document.getElementById("stopPickerSearch")?.addEventListener("input", event => this.renderStopPickerOptions(event.target.value));
    document.getElementById("stopPickerModal")?.addEventListener("click", event => {
      if (event.target.id === "stopPickerModal") this.closeStopPicker();
    });
  }
};

if (typeof window !== "undefined") {
  window.TransitBoard = TransitBoard;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = TransitBoard;
}
