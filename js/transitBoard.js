/**
 * TRANSIT BOARD - Information-First Public Transport Wayfinding Fare Board
 * 
 * Inspired by Philippine MRT/LRT station signage, modern railway fare boards,
 * and public transportation wayfinding systems.
 * 
 * CORE ARCHITECTURAL PRINCIPLES:
 * 1. Single Source of Truth: (activeLineKey, isReverse, selectedDestination)
 * 2. Origin is LOCKED to the starting terminal based on route & direction.
 * 3. Bidirectional Synchronization: clicking a station on the route line OR in the destination table
 *    updates the single selectedDestination state instantly.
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

  // Single Source of Truth
  activeLineKey: "malolos",
  isReverse: false,
  selectedDestination: null, // string station name
  mobileActiveView: "destinations", // "destinations" | "multiplier" | "matrix"

  init() {
    this.loadState();
    this.ensureValidDestination();
    this.bindEvents();
    this.render();
  },

  loadState() {
    try {
      const saved = localStorage.getItem("pamasahe_transit_board_v2");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.lineKey && this.lines[parsed.lineKey]) {
          this.activeLineKey = parsed.lineKey;
        }
        if (typeof parsed.isReverse === "boolean") {
          this.isReverse = parsed.isReverse;
        }
        if (parsed.selectedDestination) {
          this.selectedDestination = parsed.selectedDestination;
        }
      }
    } catch (e) {
      console.warn("Failed to load state:", e);
    }
  },

  saveState() {
    try {
      localStorage.setItem("pamasahe_transit_board_v2", JSON.stringify({
        lineKey: this.activeLineKey,
        isReverse: this.isReverse,
        selectedDestination: this.selectedDestination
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

  ensureValidDestination() {
    const dir = this.getCurrentDirectionData();
    const stations = dir.stations;
    // Check if current selectedDestination is valid for this route (and not the origin itself)
    const validDests = stations.slice(1).map(s => s.name);
    if (!validDests.includes(this.selectedDestination)) {
      this.selectedDestination = dir.defaultDestination || validDests[validDests.length - 1];
    }
  },

  setLine(lineKey) {
    if (!this.lines[lineKey]) return;
    this.activeLineKey = lineKey;
    this.ensureValidDestination();
    this.render();
    this.saveState();
  },

  toggleDirection() {
    this.isReverse = !this.isReverse;
    this.ensureValidDestination();
    this.render();
    this.saveState();
  },

  // The ONE method to change selected destination (from route diagram or destination table)
  setDestination(destName) {
    const dir = this.getCurrentDirectionData();
    const validDests = dir.stations.slice(1).map(s => s.name);
    if (validDests.includes(destName)) {
      this.selectedDestination = destName;
      this.render();
      this.saveState();
    }
  },

  // Calculate dynamic route fare statistics
  getRouteFareData() {
    const dir = this.getCurrentDirectionData();
    const routeId = dir.routeId;
    const origin = dir.originTerminal;
    const stations = dir.stations;

    const destinationFares = []; // { name, label, code, isTerminal, regular, discounted }
    const uniqueFaresSet = new Set();
    const fareUsageMap = {}; // fareNum -> { isRegular: bool, isDiscounted: bool }

    stations.forEach((st, idx) => {
      if (idx === 0) return; // Skip origin terminal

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
    const selectedFareObj = destinationFares.find(d => d.name === this.selectedDestination) || destinationFares[destinationFares.length - 1];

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
    this.renderDestinationTable(fareData);
    this.renderExactMultiplier(fareData);
    this.renderMatrixTable();
    this.updateMobileView();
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

    const regFare = sel ? `₱${sel.regular}` : "—";
    const discFare = sel ? `₱${sel.discounted}` : "—";
    const destName = sel ? sel.label : this.selectedDestination;

    container.innerHTML = `
      <div class="current-trip-sign" style="--line-accent: ${line.color};">
        <div class="trip-sign-left">
          <span class="trip-tag-pill">CURRENT TRIP</span>
          <span class="trip-line-pill" style="background-color: ${line.color};">${line.code}</span>
          <div class="trip-sign-route">
            <span class="sign-station origin">
              <span class="sign-bullet origin-bullet"></span>
              <strong>${dir.originDisplay}</strong>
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
            <span class="tf-label">REGULAR FARE</span>
            <span class="tf-price">${regFare}</span>
          </div>
          <div class="trip-fare-box trip-disc-box">
            <span class="tf-label">STUDENT / SENIOR (20%)</span>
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
    const destination = selectedFare ? selectedFare.label : this.selectedDestination;
    const regular = selectedFare ? `₱${selectedFare.regular}` : "—";
    const discount = selectedFare ? `₱${selectedFare.discounted}` : "—";

    container.style.setProperty("--route-color", line.color);
    container.innerHTML = `
      <div class="mobile-route-heading">
        <div class="mobile-route-identity">
          <span class="mobile-route-code" style="background-color: ${line.color};">${line.code}</span>
          <strong>${line.name}</strong>
        </div>
        <button type="button" class="mobile-route-reverse" aria-label="Reverse route direction">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><path d="M7 16V4m0 0L3 8m4-4l4 4m6 4v8m0 0l4-4m-4 4l-4-4"/></svg>
          <span>REVERSE</span>
        </button>
      </div>
      <div class="mobile-journey-summary">
        <div class="mobile-stop-summary">
          <strong>${dir.originDisplay}</strong>
          <span>ORIGIN</span>
        </div>
        <svg class="mobile-journey-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M12 4v16m0 0l-5-5m5 5l5-5"/></svg>
        <div class="mobile-stop-summary selected">
          <strong>${destination}</strong>
          <span>SELECTED DESTINATION</span>
        </div>
      </div>
      <div class="mobile-fare-summary">
        <div>
          <span>REGULAR</span>
          <strong>${regular}</strong>
        </div>
        <div class="mobile-discount-fare">
          <span>STUDENT / SENIOR / PWD</span>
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

    // Find destination index for journey highlighting
    const destIdx = stations.findIndex(s => s.name === this.selectedDestination);
    const validDestIdx = destIdx > 0 ? destIdx : (stations.length - 1);

    // Calculate percentage width of travelled track segment
    const totalSegments = stations.length - 1;
    const travelledRatio = (validDestIdx / totalSegments) * 100;

    let html = `
      <div class="transit-diagram-wrapper" style="--route-color: ${line.color};">
        <!-- Base Track Line & Travelled Track Container -->
        <div class="diagram-track-bar">
          <div class="diagram-track-base"></div>
          <div class="diagram-track-travelled" style="width: ${travelledRatio}%;"></div>
        </div>

        <div class="diagram-stations-row">
    `;

    stations.forEach((st, idx) => {
      const isOrigin = (idx === 0);
      const isSelectedDest = (st.name === this.selectedDestination);
      const isPassed = (idx > 0 && idx < validDestIdx);
      const isBeyondDest = (idx > validDestIdx);

      let nodeClass = "diagram-station-node";
      if (isOrigin) nodeClass += " is-origin";
      if (isSelectedDest) nodeClass += " is-selected-dest";
      if (isPassed) nodeClass += " is-passed";
      if (isBeyondDest) nodeClass += " is-beyond";

      html += `
        <div class="${nodeClass}" data-station="${st.name}" title="${st.label}" ${isOrigin ? "" : `role="button" tabindex="0" aria-label="Select ${st.label} as destination"`}>
          <div class="node-marker">
            <span class="node-circle"></span>
            ${isOrigin ? `<span class="terminal-flag origin-flag">ORIGIN</span>` : ""}
            ${isSelectedDest ? `<span class="terminal-flag dest-flag">DESTINATION</span>` : ""}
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

    // Synchronized bidirectional click: clicking a station on the route line sets selectedDestination!
    container.querySelectorAll(".diagram-station-node").forEach(node => {
      const selectStation = () => {
        const stName = node.dataset.station;
        if (stName !== dir.originTerminal) {
          this.setDestination(stName);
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
      <div class="signage-table-card" style="--route-color: ${line.color};">
        <div class="signage-card-header" style="border-top-color: ${line.color};">
          <div class="header-left">
            <span class="line-badge-sm" style="background-color: ${line.color};">${line.code}</span>
            <div>
              <h2 class="card-title">FARES FROM ${dir.originDisplay}</h2>
              <span class="card-sub">Fixed Origin: ${dir.originDisplay} • Tap any stop to select</span>
            </div>
          </div>
          <div class="legend-row">
            <span class="legend-box legend-reg">REGULAR</span>
            <span class="legend-box legend-disc">STUDENT / SENIOR (20%)</span>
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
      const isSelected = (item.name === this.selectedDestination);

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
              ${isSelected ? `<span class="badge-selected-tag" style="background-color: ${line.color};">SELECTED DESTINATION</span>` : ""}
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

    // Synchronized bidirectional click: clicking a table row sets selectedDestination!
    container.querySelectorAll(".destination-row").forEach(row => {
      const selectDestination = () => this.setDestination(row.dataset.dest);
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
    const selDestLabel = sel ? sel.label : this.selectedDestination;

    // Dynamic fares list (ONLY fares used in current route/direction)
    const uniqueFares = fareData.uniqueFares;
    const usageMap = fareData.fareUsageMap;

    let html = `
      <div class="signage-table-card" style="--route-color: ${line.color};">
        <div class="signage-card-header yellow-header">
          <div>
            <h2 class="card-title">EXACT FARE / PASSENGER MULTIPLIER</h2>
            <span class="card-sub">Showing fares used on ${line.name} (${line.code}) • Glanceable 1 to 5 passengers</span>
          </div>
          <div class="multiplier-legend-box">
            <span class="legend-color-dot black-dot"></span> <span>REGULAR</span>
            <span class="legend-color-dot red-dot"></span> <span>STUDENT / SENIOR</span>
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

  // 6. POINT-TO-POINT FARE MATRIX (Full Authentic Railway Fare Table)
  renderMatrixTable() {
    const container = document.getElementById("pointToPointMatrixContainer");
    if (!container) return;

    const dir = this.getCurrentDirectionData();
    const routeId = dir.routeId;
    const route = FARE_DATA.getRoute(routeId);
    if (!route) return;

    const origins = route.origins;
    const destinations = route.destinations;

    let html = `
      <div class="signage-table-card matrix-card">
        <div class="signage-card-header">
          <div>
            <h2 class="card-title">POINT-TO-POINT FARE MATRIX</h2>
            <span class="card-sub">${route.name} • Cross-reference point-to-point fares</span>
          </div>
          <div class="matrix-key">
            <span><b>DARK</b> = Regular</span>
            <span class="key-sep">/</span>
            <span class="text-discount"><b>RED</b> = Student / Senior / PWD</span>
          </div>
        </div>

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
      const isDestSelected = (dest === this.selectedDestination);
      html += `
        <tr class="${isDestSelected ? "dest-row-highlight" : ""}" data-dest="${dest}">
          <th class="matrix-dest-header ${isDestSelected ? "dest-th-highlight" : ""}">${dest}</th>
      `;

      origins.forEach(orig => {
        const fare = FARE_DATA.getFare(routeId, orig, dest);
        const isSelectedCell = (orig === dir.originTerminal && dest === this.selectedDestination);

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
        const dest = cell.dataset.dest;
        this.setDestination(dest);
      };
      cell.addEventListener("click", selectCellDestination);
      cell.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectCellDestination();
        }
      });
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

    // Mobile view tabs
    document.querySelectorAll(".mobile-tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        this.setMobileView(btn.dataset.view);
      });
    });

  },

  setMobileView(view) {
    this.mobileActiveView = view;
    this.updateMobileView();
  },

  updateMobileView() {
    document.querySelectorAll(".mobile-tab-btn").forEach(btn => {
      const isActive = (btn.dataset.view === this.mobileActiveView);
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    const content = document.querySelector(".transit-main-content");
    if (content) content.dataset.mobileView = this.mobileActiveView;
  }
};

window.TransitBoard = TransitBoard;

if (typeof module !== "undefined" && module.exports) {
  module.exports = TransitBoard;
}
