/**
 * FARE MAP - Interactive Transit Line / Schematic Metro Map Fare Guide
 * 
 * Implements schematic route line maps with interactive station selection:
 * - Malolos Line (Sto. Rosario ↔ Atlag ↔ Bagna ↔ Panasahan ↔ Matimbo ↔ Mambog ↔ Pitpitan ↔ San Nicolas ↔ Maysantol ↔ San Jose / Bagumbayan)
 * - Balagtas Line (Wawa ↔ Panginay ↔ Matungao ↔ San Jose / Bagumbayan)
 * - Guiguinto Line (Bayan ↔ Tuktukan Cruz ↔ Matungao ↔ San Jose / Bagumbayan)
 * - Full Network Hub view connecting all lines at San Jose / Bagumbayan
 * 
 * Accurately renders the official Diesel N Steel fare matrix and synchronizes
 * bidirectionally with the main Calculator and Recents.
 */

const FareMap = {
  activeLine: "malolos", // 'malolos' | 'balagtas' | 'guiguinto' | 'all'
  selectionStep: "from", // 'from' | 'to'
  selectedFromId: "maysantol",
  selectedToId: "sanjose",

  // Line definitions with physical stations in geographical order
  lines: {
    malolos: {
      id: "malolos",
      name: "MALOLOS LINE",
      subtitle: "Bulakan ⇄ Malolos Corridor",
      color: "#f59e0b",
      colorLight: "#fbbf24",
      viewBox: "0 0 380 370",
      // Ordered from Malolos terminal (0) to Bulakan terminal (9)
      stations: [
        {
          id: "storosario",
          label: "Sto.R",
          fullLabel: "Sto. Rosario",
          subLabel: "San Juan",
          aliases: ["Sto. Rosario", "San Juan", "Sto. Rosario / San Juan"],
          x: 35,
          y: 45,
          labelX: 35,
          labelY: 72,
          textAnchor: "middle"
        },
        {
          id: "atlag",
          label: "Atlag",
          fullLabel: "Atlag",
          aliases: ["Atlag"],
          x: 105,
          y: 45,
          labelX: 105,
          labelY: 72,
          textAnchor: "middle"
        },
        {
          id: "bagna",
          label: "Bagna",
          fullLabel: "Bagna",
          aliases: ["Bagna"],
          x: 175,
          y: 45,
          labelX: 175,
          labelY: 72,
          textAnchor: "middle"
        },
        {
          id: "panasahan",
          label: "Panasahan",
          fullLabel: "Panasahan",
          aliases: ["Panasahan"],
          x: 245,
          y: 45,
          labelX: 245,
          labelY: 72,
          textAnchor: "middle"
        },
        {
          id: "matimbo",
          label: "Matimbo",
          fullLabel: "Matimbo",
          aliases: ["Matimbo"],
          x: 325,
          y: 45,
          labelX: 325,
          labelY: 25,
          textAnchor: "middle"
        },
        {
          id: "mambog",
          label: "Mambog",
          fullLabel: "Mambog",
          aliases: ["Mambog"],
          x: 325,
          y: 105,
          labelX: 305,
          labelY: 110,
          textAnchor: "end"
        },
        {
          id: "pitpitan",
          label: "Pitpitan",
          fullLabel: "Pitpitan",
          aliases: ["Pitpitan"],
          x: 325,
          y: 160,
          labelX: 305,
          labelY: 165,
          textAnchor: "end"
        },
        {
          id: "sannicolas",
          label: "San Nicolas",
          fullLabel: "San Nicolas",
          aliases: ["San Nicolas"],
          x: 325,
          y: 215,
          labelX: 305,
          labelY: 220,
          textAnchor: "end"
        },
        {
          id: "maysantol",
          label: "Maysantol",
          fullLabel: "Maysantol",
          aliases: ["Maysantol"],
          x: 255,
          y: 275,
          labelX: 235,
          labelY: 280,
          textAnchor: "end"
        },
        {
          id: "sanjose",
          label: "San Jose",
          fullLabel: "Bagumbayan / San Jose",
          subLabel: "Bagumbayan",
          aliases: ["San Jose", "Bagumbayan", "Bagumbayan / San Jose"],
          x: 320,
          y: 335,
          labelX: 320,
          labelY: 358,
          textAnchor: "middle"
        }
      ],
      // Track polyline path string
      pathD: "M 35 45 L 325 45 L 325 215 L 255 275 L 320 335"
    },

    balagtas: {
      id: "balagtas",
      name: "BALAGTAS LINE",
      subtitle: "Bulakan ⇄ Balagtas Corridor",
      color: "#10b981",
      colorLight: "#34d399",
      viewBox: "0 0 380 240",
      stations: [
        {
          id: "wawa",
          label: "Wawa",
          fullLabel: "Wawa",
          aliases: ["Wawa"],
          x: 45,
          y: 80,
          labelX: 45,
          labelY: 110,
          textAnchor: "middle"
        },
        {
          id: "panginay",
          label: "Panginay",
          fullLabel: "Panginay",
          aliases: ["Panginay"],
          x: 135,
          y: 80,
          labelX: 135,
          labelY: 110,
          textAnchor: "middle"
        },
        {
          id: "matungao",
          label: "Matungao",
          fullLabel: "Matungao",
          aliases: ["Matungao"],
          x: 230,
          y: 80,
          labelX: 230,
          labelY: 60,
          textAnchor: "middle"
        },
        {
          id: "sanjose_balagtas",
          label: "San Jose",
          fullLabel: "Bagumbayan / San Jose",
          subLabel: "Bulakan Hub",
          aliases: ["San Jose", "Bagumbayan", "Bagumbayan / San Jose"],
          x: 325,
          y: 160,
          labelX: 325,
          labelY: 195,
          textAnchor: "middle"
        }
      ],
      pathD: "M 45 80 L 230 80 L 325 160"
    },

    guiguinto: {
      id: "guiguinto",
      name: "GUIGUINTO LINE",
      subtitle: "Bulakan ⇄ Guiguinto Corridor",
      color: "#0ea5e9",
      colorLight: "#38bdf8",
      viewBox: "0 0 380 240",
      stations: [
        {
          id: "bayan_guiguinto",
          label: "Bayan",
          fullLabel: "Bayan (Guiguinto)",
          aliases: ["Bayan", "Guiguinto"],
          x: 45,
          y: 70,
          labelX: 45,
          labelY: 100,
          textAnchor: "middle"
        },
        {
          id: "tuktukan",
          label: "Tuktukan",
          fullLabel: "Tuktukan Cruz",
          aliases: ["Tuktukan Cruz"],
          x: 135,
          y: 70,
          labelX: 135,
          labelY: 100,
          textAnchor: "middle"
        },
        {
          id: "matungao_guiguinto",
          label: "Matungao",
          fullLabel: "Matungao",
          aliases: ["Matungao"],
          x: 230,
          y: 70,
          labelX: 230,
          labelY: 50,
          textAnchor: "middle"
        },
        {
          id: "sanjose_guiguinto",
          label: "San Jose",
          fullLabel: "Bagumbayan / San Jose",
          subLabel: "Bulakan Hub",
          aliases: ["San Jose", "Bagumbayan", "Bagumbayan / San Jose"],
          x: 325,
          y: 160,
          labelX: 325,
          labelY: 195,
          textAnchor: "middle"
        }
      ],
      pathD: "M 45 70 L 230 70 L 325 160"
    }
  },

  init() {
    this.bindEvents();
    this.syncFromCalculator();
    this.render();
  },

  setLine(lineId) {
    if (lineId === "all" || this.lines[lineId]) {
      this.activeLine = lineId;

      // Update line switcher pill buttons
      const pills = document.querySelectorAll(".line-pill-btn");
      pills.forEach(pill => {
        pill.classList.toggle("active", pill.dataset.line === lineId);
      });

      // Default station selections per line if switching
      if (lineId === "malolos") {
        this.selectedFromId = "maysantol";
        this.selectedToId = "sanjose";
      } else if (lineId === "balagtas") {
        this.selectedFromId = "wawa";
        this.selectedToId = "sanjose_balagtas";
      } else if (lineId === "guiguinto") {
        this.selectedFromId = "bayan_guiguinto";
        this.selectedToId = "sanjose_guiguinto";
      }

      this.selectionStep = "from";
      this.render();
      this.updateTripCard();
    }
  },

  // Synchronize state when switching from main Calculator
  syncFromCalculator() {
    const calcState = Calculator.state;
    if (!calcState) return;

    // Detect which line from calcState.routeId
    if (calcState.routeId.includes("balagtas")) {
      this.activeLine = "balagtas";
    } else if (calcState.routeId.includes("guiguinto")) {
      this.activeLine = "guiguinto";
    } else {
      this.activeLine = "malolos";
    }

    // Match origin and destination to station IDs in active line
    const lineDef = this.lines[this.activeLine];
    if (lineDef) {
      const matchFrom = lineDef.stations.find(s =>
        s.aliases.some(a => a.toLowerCase() === (calcState.origin || "").toLowerCase())
      );
      const matchTo = lineDef.stations.find(s =>
        s.aliases.some(a => a.toLowerCase() === (calcState.destination || "").toLowerCase())
      );

      if (matchFrom) this.selectedFromId = matchFrom.id;
      if (matchTo) this.selectedToId = matchTo.id;
    }

    // Update line pills in DOM
    const pills = document.querySelectorAll(".line-pill-btn");
    pills.forEach(p => p.classList.toggle("active", p.dataset.line === this.activeLine));

    this.render();
    this.updateTripCard();
  },

  // Send state to Calculator
  syncToCalculator(resolvedRouteId, originName, destName) {
    if (resolvedRouteId && FARE_DATA.getRoute(resolvedRouteId)) {
      Calculator.state.routeId = resolvedRouteId;
      Calculator.state.origin = originName;
      Calculator.state.destination = destName;
      Calculator.renderRouteDropdown();
      Calculator.updateCalculation();
      Calculator.saveState();
      Calculator.recordRecent();
    }
  },

  // Handle station click on schematic map
  handleStationClick(stationId) {
    const lineDef = this.lines[this.activeLine] || this.lines.malolos;
    const clickedStation = lineDef.stations.find(s => s.id === stationId);
    if (!clickedStation) return;

    if (this.selectionStep === "from") {
      this.selectedFromId = stationId;
      // If destination was same as newly selected origin, clear or advance
      if (this.selectedToId === stationId) {
        this.selectedToId = null;
      }
      this.selectionStep = "to";
      this.updateHint(`Origin: ${clickedStation.fullLabel}. Now tap destination station.`);
    } else {
      // Step is 'to'
      if (stationId === this.selectedFromId) {
        // Tapped origin again: reset destination selection
        this.selectedToId = null;
        this.updateHint("Tap a different station for Destination.");
      } else {
        this.selectedToId = stationId;
        this.selectionStep = "from"; // next tap starts new selection cycle or changes from
        this.updateHint("Trip updated! Tap any station to start a new selection.");
      }
    }

    this.render();
    this.updateTripCard();
  },

  updateHint(text) {
    const hintEl = document.getElementById("mapTapHint");
    if (hintEl) hintEl.textContent = text;
  },

  resetSelection() {
    const lineDef = this.lines[this.activeLine] || this.lines.malolos;
    this.selectedFromId = lineDef.stations[0].id;
    this.selectedToId = lineDef.stations[lineDef.stations.length - 1].id;
    this.selectionStep = "from";
    this.updateHint("Selection reset. Tap any station to set Origin.");
    this.render();
    this.updateTripCard();
  },

  swapStops() {
    const temp = this.selectedFromId;
    this.selectedFromId = this.selectedToId;
    this.selectedToId = temp;
    this.render();
    this.updateTripCard();
  },

  // Calculate fare between currently selected stations
  resolveFare() {
    const lineDef = this.lines[this.activeLine] || this.lines.malolos;
    const fromStation = lineDef.stations.find(s => s.id === this.selectedFromId);
    const toStation = lineDef.stations.find(s => s.id === this.selectedToId);

    if (!fromStation || !toStation) {
      return {
        valid: false,
        fromLabel: fromStation ? fromStation.label : "—",
        toLabel: toStation ? toStation.label : "—",
        regular: 0,
        discounted: 0,
        total: 0
      };
    }

    const fromIdx = lineDef.stations.indexOf(fromStation);
    const toIdx = lineDef.stations.indexOf(toStation);

    let routeId = "";
    let originParam = "";
    let destParam = "";

    if (this.activeLine === "malolos") {
      // 0 = Sto. Rosario, 9 = San Jose / Bagumbayan
      if (fromIdx < toIdx) {
        // Malolos -> Bulakan
        routeId = "malolos-bulakan";
        // Pick best matching alias from route matrix
        originParam = fromStation.aliases.find(a => FARE_DATA.getOrigins(routeId).includes(a)) || fromStation.aliases[0];
        destParam = toStation.aliases.find(a => FARE_DATA.getDestinations(routeId, originParam).includes(a)) || toStation.aliases[0];
      } else {
        // Bulakan -> Malolos
        routeId = "bulakan-malolos";
        originParam = fromStation.aliases.find(a => FARE_DATA.getOrigins(routeId).includes(a)) || fromStation.aliases[0];
        destParam = toStation.aliases.find(a => FARE_DATA.getDestinations(routeId, originParam).includes(a)) || toStation.aliases[0];
      }
    } else if (this.activeLine === "balagtas") {
      if (fromIdx < toIdx) {
        routeId = "balagtas-bulakan";
      } else {
        routeId = "bulakan-balagtas";
      }
      originParam = fromStation.aliases.find(a => FARE_DATA.getOrigins(routeId).includes(a)) || fromStation.aliases[0];
      destParam = toStation.aliases.find(a => FARE_DATA.getDestinations(routeId, originParam).includes(a)) || toStation.aliases[0];
    } else if (this.activeLine === "guiguinto") {
      if (fromIdx < toIdx) {
        routeId = "guiguinto-bulakan";
      } else {
        routeId = "bulakan-guiguinto";
      }
      originParam = fromStation.aliases.find(a => FARE_DATA.getOrigins(routeId).includes(a)) || fromStation.aliases[0];
      destParam = toStation.aliases.find(a => FARE_DATA.getDestinations(routeId, originParam).includes(a)) || toStation.aliases[0];
    }

    let fareObj = FARE_DATA.getFare(routeId, originParam, destParam);

    // If direct lookup missed due to alias wording, search fallback aliases
    if (!fareObj) {
      for (const a1 of fromStation.aliases) {
        for (const a2 of toStation.aliases) {
          const tryFare = FARE_DATA.getFare(routeId, a1, a2);
          if (tryFare) {
            fareObj = tryFare;
            originParam = a1;
            destParam = a2;
            break;
          }
        }
        if (fareObj) break;
      }
    }

    const pax = Calculator.state.passengers || 5;
    const isDiscounted = Calculator.state.fareType === "discounted";

    if (fareObj) {
      const unitFare = isDiscounted ? fareObj.discounted : fareObj.regular;
      return {
        valid: true,
        routeId,
        fromStation,
        toStation,
        fromLabel: fromStation.fullLabel,
        toLabel: toStation.fullLabel,
        originParam,
        destParam,
        regular: fareObj.regular,
        discounted: fareObj.discounted,
        unitFare,
        pax,
        total: unitFare * pax,
        isDiscounted
      };
    }

    return {
      valid: false,
      routeId,
      fromStation,
      toStation,
      fromLabel: fromStation.fullLabel,
      toLabel: toStation.fullLabel,
      originParam,
      destParam,
      regular: 14,
      discounted: 12,
      unitFare: 14,
      pax,
      total: 14 * pax,
      isDiscounted
    };
  },

  // Update CURRENT TRIP Card UI
  updateTripCard() {
    const res = this.resolveFare();

    // Elements in CURRENT TRIP card
    const fromLabelEl = document.getElementById("mapTripFrom");
    const toLabelEl = document.getElementById("mapTripTo");
    const totalEl = document.getElementById("mapTripTotal");
    const breakdownEl = document.getElementById("mapTripBreakdown");
    const regBtn = document.getElementById("mapFareTypeRegular");
    const discBtn = document.getElementById("mapFareTypeDiscounted");

    if (fromLabelEl) {
      fromLabelEl.textContent = res.fromStation ? res.fromStation.label : "Select";
      fromLabelEl.title = res.fromLabel;
    }
    if (toLabelEl) {
      toLabelEl.textContent = res.toStation ? res.toStation.label : "Select";
      toLabelEl.title = res.toLabel;
    }

    if (totalEl) {
      totalEl.textContent = res.valid ? `₱${res.total}` : "—";
    }

    if (breakdownEl) {
      if (res.valid) {
        const fareTypeLabel = res.isDiscounted ? "Student/Senior" : "Regular";
        breakdownEl.textContent = `${res.pax} pax × ₱${res.unitFare} (${fareTypeLabel})`;
      } else {
        breakdownEl.textContent = "Select stops to calculate fare";
      }
    }

    // Update fare type buttons
    if (regBtn && discBtn) {
      regBtn.classList.toggle("active", !res.isDiscounted);
      discBtn.classList.toggle("active", res.isDiscounted);
    }

    // Update passengers keypad buttons in map card
    const paxBtns = document.querySelectorAll(".btn-map-pax");
    paxBtns.forEach(btn => {
      const count = parseInt(btn.dataset.count, 10);
      btn.classList.toggle("active", count === res.pax);
    });

    // Update favorite pin icon
    const pinBtn = document.getElementById("btnMapPinFav");
    if (pinBtn && res.valid) {
      const isFav = Calculator.favorites.some(f =>
        f.routeId === res.routeId &&
        f.origin === res.originParam &&
        f.destination === res.destParam
      );
      pinBtn.classList.toggle("pinned", isFav);
      pinBtn.innerHTML = isFav
        ? `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`
        : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`;
    }

    // Bidirectional background sync to calculator state
    if (res.valid) {
      this.syncToCalculator(res.routeId, res.originParam, res.destParam);
    }
  },

  // Build the active highlighted segment SVG path
  buildActiveSegmentPath(lineDef, startIdx, endIdx) {
    if (startIdx === -1 || endIdx === -1) return "";
    const minIdx = Math.min(startIdx, endIdx);
    const maxIdx = Math.max(startIdx, endIdx);

    if (minIdx === maxIdx) return "";

    const pts = [];
    for (let i = minIdx; i <= maxIdx; i++) {
      pts.push(lineDef.stations[i]);
    }

    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      d += ` L ${pts[i].x} ${pts[i].y}`;
    }
    return d;
  },

  // Main Render of SVG Schematic Map
  render() {
    const container = document.getElementById("svgMapWrapper");
    if (!container) return;

    if (this.activeLine === "all") {
      this.renderNetworkView(container);
      return;
    }

    const lineDef = this.lines[this.activeLine] || this.lines.malolos;

    // Update header titles
    const titleEl = document.getElementById("mapLineTitle");
    const subEl = document.getElementById("mapLineSub");
    if (titleEl) titleEl.textContent = lineDef.name;
    if (subEl) subEl.textContent = lineDef.subtitle;

    const fromStation = lineDef.stations.find(s => s.id === this.selectedFromId);
    const toStation = lineDef.stations.find(s => s.id === this.selectedToId);

    const fromIdx = fromStation ? lineDef.stations.indexOf(fromStation) : -1;
    const toIdx = toStation ? lineDef.stations.indexOf(toStation) : -1;

    const minIdx = (fromIdx !== -1 && toIdx !== -1) ? Math.min(fromIdx, toIdx) : -1;
    const maxIdx = (fromIdx !== -1 && toIdx !== -1) ? Math.max(fromIdx, toIdx) : -1;

    const activeSegmentPathD = (minIdx !== -1 && maxIdx !== -1 && minIdx !== maxIdx)
      ? this.buildActiveSegmentPath(lineDef, minIdx, maxIdx)
      : "";

    let svgHtml = `
      <svg class="schematic-svg" viewBox="${lineDef.viewBox}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <!-- Active Line Glow Filter -->
          <filter id="lineGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          <!-- Terminal Pin Glow Filter -->
          <filter id="pinGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        <!-- Base Background Track (Muted Grey) -->
        <path d="${lineDef.pathD}"
              class="map-track-base"
              fill="none"
              stroke="#2c303c"
              stroke-width="9"
              stroke-linecap="round"
              stroke-linejoin="round" />

        <!-- Line Base Color Underlay -->
        <path d="${lineDef.pathD}"
              class="map-track-line-dim"
              fill="none"
              stroke="${lineDef.color}"
              stroke-width="4"
              stroke-opacity="0.35"
              stroke-linecap="round"
              stroke-linejoin="round" />
    `;

    // Active Highlighted Journey Segment (if both From and To are chosen)
    if (activeSegmentPathD) {
      svgHtml += `
        <!-- Active Segment Glowing Halo -->
        <path d="${activeSegmentPathD}"
              class="map-track-glow"
              fill="none"
              stroke="${lineDef.colorLight}"
              stroke-width="12"
              stroke-opacity="0.4"
              stroke-linecap="round"
              stroke-linejoin="round"
              filter="url(#lineGlow)" />

        <!-- Active Segment Vibrant Core -->
        <path d="${activeSegmentPathD}"
              class="map-track-active"
              fill="none"
              stroke="${lineDef.colorLight}"
              stroke-width="5"
              stroke-linecap="round"
              stroke-linejoin="round" />
      `;
    }

    // Stations
    lineDef.stations.forEach((st, idx) => {
      const isFrom = st.id === this.selectedFromId;
      const isTo = st.id === this.selectedToId;
      const isInTrip = (minIdx !== -1 && maxIdx !== -1 && idx >= minIdx && idx <= maxIdx);

      let nodeColor = "#4b5563";
      let nodeBorder = "#1f222a";
      let nodeRadius = 6;
      let labelClass = "station-text";

      if (isFrom) {
        nodeColor = "#10b981"; // Vibrant Emerald Green for FROM
        nodeBorder = "#ffffff";
        nodeRadius = 9;
        labelClass += " active-from";
      } else if (isTo) {
        nodeColor = "#ef4444"; // Vivid Red/Coral for TO
        nodeBorder = "#ffffff";
        nodeRadius = 9;
        labelClass += " active-to";
      } else if (isInTrip) {
        nodeColor = lineDef.colorLight;
        nodeBorder = "#ffffff";
        nodeRadius = 6.5;
        labelClass += " in-trip";
      }

      svgHtml += `
        <g class="station-group ${isFrom ? "is-from" : ""} ${isTo ? "is-to" : ""} ${isInTrip ? "is-in-trip" : ""}"
           data-station-id="${st.id}"
           role="button"
           tabindex="0"
           aria-label="Station ${st.fullLabel}">

          <!-- Invisible Large Hitbox for Easy Thumb Tapping (44px target) -->
          <circle cx="${st.x}" cy="${st.y}" r="22" class="station-hitbox" fill="transparent" />

          <!-- Outer Ring for FROM / TO Terminals -->
          ${isFrom ? `
            <circle cx="${st.x}" cy="${st.y}" r="15" fill="none" stroke="#10b981" stroke-width="2.5" class="pin-ring from-pulse" opacity="0.8" />
          ` : ""}
          ${isTo ? `
            <circle cx="${st.x}" cy="${st.y}" r="15" fill="none" stroke="#ef4444" stroke-width="2.5" class="pin-ring to-pulse" opacity="0.8" />
          ` : ""}

          <!-- Station Center Node -->
          <circle cx="${st.x}" cy="${st.y}" r="${nodeRadius}"
                  fill="${nodeColor}"
                  stroke="${nodeBorder}"
                  stroke-width="2.5"
                  class="station-node" />

          <!-- Station Role Tag / Badge -->
          ${isFrom ? `
            <g transform="translate(${st.x}, ${st.y - 18})">
              <rect x="-18" y="-12" width="36" height="15" rx="4" fill="#10b981" />
              <text x="0" y="-2" text-anchor="middle" font-size="9" font-weight="900" fill="#ffffff" font-family="sans-serif">FROM</text>
            </g>
          ` : ""}

          ${isTo ? `
            <g transform="translate(${st.x}, ${st.y - 18})">
              <rect x="-12" y="-12" width="24" height="15" rx="4" fill="#ef4444" />
              <text x="0" y="-2" text-anchor="middle" font-size="9" font-weight="900" fill="#ffffff" font-family="sans-serif">TO</text>
            </g>
          ` : ""}

          <!-- Station Label -->
          <text x="${st.labelX}" y="${st.labelY}"
                text-anchor="${st.textAnchor}"
                class="${labelClass}"
                font-family="sans-serif"
                font-weight="${(isFrom || isTo || isInTrip) ? "800" : "600"}"
                font-size="11.5">
            ${st.label}
          </text>

          <!-- Optional Secondary Sub-label -->
          ${st.subLabel && !isFrom && !isTo ? `
            <text x="${st.labelX}" y="${st.labelY + 12}"
                  text-anchor="${st.textAnchor}"
                  class="station-subtext"
                  font-family="sans-serif"
                  font-size="9"
                  fill="#9ca3af">
              ${st.subLabel}
            </text>
          ` : ""}
        </g>
      `;
    });

    svgHtml += `</svg>`;
    container.innerHTML = svgHtml;

    // Attach click events to station groups
    const stationGroups = container.querySelectorAll(".station-group");
    stationGroups.forEach(grp => {
      grp.addEventListener("click", () => {
        const sId = grp.dataset.stationId;
        this.handleStationClick(sId);
      });
      grp.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.handleStationClick(grp.dataset.stationId);
        }
      });
    });
  },

  // Render Full Network Hub (All 3 lines meeting at San Jose / Bagumbayan)
  renderNetworkView(container) {
    const titleEl = document.getElementById("mapLineTitle");
    const subEl = document.getElementById("mapLineSub");
    if (titleEl) titleEl.textContent = "FULL TRANSIT NETWORK";
    if (subEl) subEl.textContent = "Bulakan Jeepney Hub & Interchanges";

    let svgHtml = `
      <svg class="schematic-svg" viewBox="0 0 380 340" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="hubGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        <!-- Track 1: Malolos Line (Amber) -->
        <path d="M 40 50 L 260 50 L 260 160 L 210 210 L 210 270"
              fill="none" stroke="#f59e0b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />

        <!-- Track 2: Balagtas Line (Green) -->
        <path d="M 340 70 L 300 130 L 210 270"
              fill="none" stroke="#10b981" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />

        <!-- Track 3: Guiguinto Line (Blue) -->
        <path d="M 40 270 L 210 270"
              fill="none" stroke="#0ea5e9" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />

        <!-- Terminal Labels -->
        <text x="40" y="35" fill="#f59e0b" font-weight="800" font-size="11">MALOLOS (Sto. Rosario)</text>
        <text x="340" y="55" text-anchor="end" fill="#10b981" font-weight="800" font-size="11">BALAGTAS (Wawa)</text>
        <text x="40" y="295" fill="#0ea5e9" font-weight="800" font-size="11">GUIGUINTO (Bayan)</text>

        <!-- Central Bulakan Hub -->
        <g transform="translate(210, 270)">
          <circle cx="0" cy="0" r="14" fill="#16181e" stroke="#ffffff" stroke-width="3" filter="url(#hubGlow)" />
          <circle cx="0" cy="0" r="8" fill="#f59e0b" />
          <text x="0" y="32" text-anchor="middle" fill="#ffffff" font-weight="900" font-size="13">BULAKAN HUB</text>
          <text x="0" y="44" text-anchor="middle" fill="#9ca3af" font-weight="600" font-size="10">San Jose / Bagumbayan</text>
        </g>
      </svg>
    `;

    container.innerHTML = svgHtml;
  },

  bindEvents() {
    // Line pill switchers
    const pills = document.querySelectorAll(".line-pill-btn");
    pills.forEach(pill => {
      pill.addEventListener("click", () => {
        this.setLine(pill.dataset.line);
      });
    });

    // Reset button
    document.getElementById("btnResetMapSelection")?.addEventListener("click", () => {
      this.resetSelection();
    });

    // Swap button in CURRENT TRIP card
    document.getElementById("btnMapSwap")?.addEventListener("click", () => {
      this.swapStops();
    });

    // Favorite pin in CURRENT TRIP card
    document.getElementById("btnMapPinFav")?.addEventListener("click", () => {
      Calculator.toggleCurrentFavorite();
      this.updateTripCard();
    });

    // Fare Type buttons in CURRENT TRIP card
    document.getElementById("mapFareTypeRegular")?.addEventListener("click", () => {
      Calculator.setFareType("regular");
      this.updateTripCard();
    });

    document.getElementById("mapFareTypeDiscounted")?.addEventListener("click", () => {
      Calculator.setFareType("discounted");
      this.updateTripCard();
    });

    // Passengers keypad in CURRENT TRIP card
    const paxBtns = document.querySelectorAll(".btn-map-pax");
    paxBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        Calculator.setPassengers(btn.dataset.count);
        this.updateTripCard();
      });
    });

    // Open in Calculator button
    document.getElementById("btnSendToCalculator")?.addEventListener("click", () => {
      App.switchTab("calc");
    });

    // Open in Matrix button
    document.getElementById("btnSendToMatrix")?.addEventListener("click", () => {
      App.switchTab("matrix");
    });
  }
};
