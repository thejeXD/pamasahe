/**
 * PAMASAHE • My Trips & Earnings Companion Module
 * Local-First Personal Driver Logbook for Diesel N Steel on Roblox
 * Developed by Wolf under GREY
 */

const TripsManager = {
  // Reusable Vehicle Dataset - capacities are strictly preserved verbatim
  JEEPS: [
    { id: "sarao-custombuilt-m2", name: "Sarao Custombuilt Model 2", capacity: 18 },
    { id: "df-devera-long", name: "DF Devera Long Model", capacity: 32 },
    { id: "morales-10-seater", name: "Morales 10 Seater", capacity: 22 },
    { id: "milwaukee-sports-11", name: "Milwaukee Motor Sports 11 Seater", capacity: 24 },
    { id: "xlt-auv-12", name: "XLT AUV 12 Seater", capacity: 26 },
    { id: "90s-milwaukee-11", name: "90s Milwaukee 11 Seater", capacity: 24 },
    { id: "wild-country-9", name: "Wild Country 9 Seater", capacity: 20 }
  ],

  STORAGE_KEY: "pamasahe_trips_data_v1",
  PRIVACY_KEY: "pamasahe_trips_privacy_acknowledged",

  state: {
    version: 1,
    selectedVehicleId: "sarao-custombuilt-m2",
    currentWallet: {
      coins: 0,
      cash: 0
    },
    activeTrip: null,
    trips: [],
    // UI filter state
    currentFilter: "today",
    filterRoute: "all",
    filterJeep: "all"
  },

  activeTimerInterval: null,
  activeModule: "fares", // "fares" or "trips"

  init() {
    this.loadState();
    this.bindNavigation();
    this.bindTripsEvents();
    this.renderJeepSelectorOptions();
    this.renderRouteOptions();
    this.syncWithTransitBoard();
    this.renderAll();

    // Check if URL hash opens trips directly
    if (window.location.hash.toLowerCase() === "#trips") {
      this.switchModule("trips");
    } else {
      this.switchModule("fares");
    }

    // Check first-time privacy notice
    this.checkPrivacyNotice();

    // Resume timer if active trip is running
    if (this.state.activeTrip) {
      this.startActiveTimer();
    }
  },

  loadState() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          this.state.version = parsed.version || 1;
          this.state.selectedVehicleId = parsed.selectedVehicleId || this.JEEPS[0].id;
          this.state.currentWallet = parsed.currentWallet || { coins: 0, cash: 0 };
          this.state.activeTrip = parsed.activeTrip || null;
          this.state.trips = Array.isArray(parsed.trips) ? parsed.trips : [];
        }
      }
    } catch (e) {
      console.warn("Could not load trips state:", e);
    }
  },

  saveState() {
    try {
      const payload = {
        version: this.state.version,
        selectedVehicleId: this.state.selectedVehicleId,
        currentWallet: this.state.currentWallet,
        activeTrip: this.state.activeTrip,
        trips: this.state.trips
      };
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      console.warn("Could not save trips state:", e);
    }
  },

  checkPrivacyNotice() {
    try {
      const ack = localStorage.getItem(this.PRIVACY_KEY);
      if (ack !== "true" && this.activeModule === "trips") {
        this.openPrivacyModal();
      }
    } catch (e) {
      console.warn("Storage check failed:", e);
    }
  },

  openPrivacyModal() {
    const modal = document.getElementById("tripsPrivacyModal");
    if (modal) modal.style.display = "flex";
  },

  closePrivacyModal() {
    const modal = document.getElementById("tripsPrivacyModal");
    if (modal) modal.style.display = "none";
    try {
      localStorage.setItem(this.PRIVACY_KEY, "true");
    } catch (e) {}
  },

  // Primary Navigation: FARES vs TRIPS
  bindNavigation() {
    document.querySelectorAll("[data-nav-module]").forEach(btn => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.navModule;
        this.switchModule(target);
      });
    });

    window.addEventListener("hashchange", () => {
      const hash = window.location.hash.toLowerCase();
      if (hash === "#trips") {
        this.switchModule("trips", false);
      } else if (hash === "#fares" || hash === "") {
        this.switchModule("fares", false);
      }
    });
  },

  switchModule(moduleName, updateHash = true) {
    this.activeModule = moduleName === "trips" ? "trips" : "fares";
    
    // Toggle modules
    const faresMod = document.getElementById("fareGuideModule");
    const tripsMod = document.getElementById("tripsModule");

    if (faresMod) faresMod.style.display = this.activeModule === "fares" ? "block" : "none";
    if (tripsMod) tripsMod.style.display = this.activeModule === "trips" ? "block" : "none";

    // Update nav buttons
    document.querySelectorAll("[data-nav-module]").forEach(btn => {
      const isActive = btn.dataset.navModule === this.activeModule;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    if (updateHash) {
      window.history.replaceState(null, null, `#${this.activeModule}`);
    }

    if (this.activeModule === "trips") {
      this.checkPrivacyNotice();
      this.renderRouteOptions();
      this.syncWithTransitBoard();
      // If user hasn't selected a jeep yet, prompt setup
      if (!this.state.selectedVehicleId) {
        this.openJeepSetupModal();
      }
      this.renderAll();
    }
  },

  getSelectedJeep() {
    return this.JEEPS.find(j => j.id === this.state.selectedVehicleId) || this.JEEPS[0];
  },

  renderJeepSelectorOptions() {
    const container = document.getElementById("jeepOptionsList");
    if (!container) return;

    container.innerHTML = "";
    this.JEEPS.forEach(jeep => {
      const isSelected = jeep.id === this.state.selectedVehicleId;
      const card = document.createElement("button");
      card.type = "button";
      card.className = `jeep-setup-item ${isSelected ? "selected" : ""}`;
      card.dataset.jeepId = jeep.id;
      card.innerHTML = `
        <div class="jeep-item-radio">
          <span class="transit-radio-indicator"></span>
        </div>
        <div class="jeep-item-info">
          <strong class="jeep-item-name">${jeep.name}</strong>
          <span class="jeep-item-cap">PASSENGER CAPACITY: <strong>${jeep.capacity}</strong></span>
        </div>
      `;
      card.addEventListener("click", () => {
        container.querySelectorAll(".jeep-setup-item").forEach(c => c.classList.remove("selected"));
        card.classList.add("selected");
      });
      container.appendChild(card);
    });
  },

  openJeepSetupModal() {
    this.renderJeepSelectorOptions();
    const modal = document.getElementById("jeepSetupModal");
    if (modal) modal.style.display = "flex";
  },

  closeJeepSetupModal() {
    const modal = document.getElementById("jeepSetupModal");
    if (modal) modal.style.display = "none";
  },

  confirmJeepSelection() {
    const selected = document.querySelector("#jeepOptionsList .jeep-setup-item.selected");
    if (selected && selected.dataset.jeepId) {
      this.state.selectedVehicleId = selected.dataset.jeepId;
      this.saveState();
      this.closeJeepSetupModal();
      this.renderJeepDisplay();
    }
  },

  renderJeepDisplay() {
    const jeep = this.getSelectedJeep();
    const nameEl = document.getElementById("driverJeepName");
    const capEl = document.getElementById("driverJeepCapacity");
    if (nameEl) nameEl.textContent = jeep.name;
    if (capEl) capEl.textContent = `CAPACITY ${jeep.capacity}`;

    // Also update setup card indicator
    const setupJeepName = document.getElementById("setupJeepBadgeName");
    if (setupJeepName) setupJeepName.textContent = `${jeep.name} (Cap ${jeep.capacity})`;
  },

  getTransitBoard() {
    return window.TransitBoard || (typeof TransitBoard !== "undefined" ? TransitBoard : null);
  },

  // Route selector in Start Trip panel
  renderRouteOptions() {
    const routeSelect = document.getElementById("tripRouteSelect");
    const tb = this.getTransitBoard();
    if (!routeSelect || !tb || !tb.lines) return;

    routeSelect.innerHTML = "";
    Object.keys(tb.lines).forEach(lineKey => {
      const line = tb.lines[lineKey];
      const optFwd = document.createElement("option");
      optFwd.value = `${lineKey}|forward`;
      optFwd.textContent = `${line.name}: ${line.forward.originDisplay} ➔ ${line.forward.destDisplay}`;
      routeSelect.appendChild(optFwd);

      const optRev = document.createElement("option");
      optRev.value = `${lineKey}|reverse`;
      optRev.textContent = `${line.name}: ${line.reverse.originDisplay} ➔ ${line.reverse.destDisplay}`;
      routeSelect.appendChild(optRev);
    });

    routeSelect.addEventListener("change", () => {
      this.updateStopsFromRoute();
    });

    this.updateStopsFromRoute();
  },

  updateStopsFromRoute() {
    const routeSelect = document.getElementById("tripRouteSelect");
    const originInput = document.getElementById("tripOriginInput");
    const destInput = document.getElementById("tripDestInput");
    const tb = this.getTransitBoard();
    if (!routeSelect || !originInput || !destInput || !tb || !tb.lines) return;

    const [lineKey, direction] = routeSelect.value.split("|");
    const line = tb.lines[lineKey];
    if (!line) return;

    const dir = line[direction] || line.forward;
    originInput.value = dir.originDisplay;
    destInput.value = dir.destDisplay;
  },

  reverseTripStops() {
    const originInput = document.getElementById("tripOriginInput");
    const destInput = document.getElementById("tripDestInput");
    const routeSelect = document.getElementById("tripRouteSelect");
    if (!originInput || !destInput || !routeSelect) return;

    const temp = originInput.value;
    originInput.value = destInput.value;
    destInput.value = temp;

    // Toggle routeSelect direction option if matching
    const [lineKey, dir] = routeSelect.value.split("|");
    const nextDir = dir === "forward" ? "reverse" : "forward";
    const nextVal = `${lineKey}|${nextDir}`;
    if (Array.from(routeSelect.options).some(o => o.value === nextVal)) {
      routeSelect.value = nextVal;
    }
  },

  syncWithTransitBoard() {
    const tb = this.getTransitBoard();
    if (!tb || !tb.state) return;
    const lineKey = tb.state.currentLineId || "malolos";
    const dir = tb.state.currentDirection || "forward";
    const routeSelect = document.getElementById("tripRouteSelect");
    if (routeSelect) {
      const matchVal = `${lineKey}|${dir}`;
      if (Array.from(routeSelect.options).some(o => o.value === matchVal)) {
        routeSelect.value = matchVal;
        this.updateStopsFromRoute();
      }
    }
  },

  // Start Trip
  startTrip() {
    if (this.state.activeTrip) {
      alert("A trip is already in progress. End or cancel it first.");
      return;
    }

    const routeSelect = document.getElementById("tripRouteSelect");
    const originInput = document.getElementById("tripOriginInput");
    const destInput = document.getElementById("tripDestInput");
    const coinsInput = document.getElementById("tripStartCoins");
    const cashInput = document.getElementById("tripStartCash");

    const origin = (originInput?.value || "BULAKAN / SAN JOSE").trim();
    const destination = (destInput?.value || "MALOLOS").trim();
    const [routeId, direction] = (routeSelect?.value || "malolos|forward").split("|");

    const startingCoins = parseInt(coinsInput?.value, 10) || 0;
    const startingCash = parseInt(cashInput?.value, 10) || 0;

    const jeep = this.getSelectedJeep();

    const tripObj = {
      id: "trip_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7),
      vehicleId: jeep.id,
      vehicleName: jeep.name,
      vehicleCapacity: jeep.capacity,
      routeId,
      direction,
      origin,
      destination,
      startingCoins,
      startingCash,
      startedAt: Date.now(),
      status: "active"
    };

    this.state.activeTrip = tripObj;
    this.state.currentWallet = { coins: startingCoins, cash: startingCash };
    this.saveState();

    this.startActiveTimer();
    this.renderAll();
  },

  startActiveTimer() {
    if (this.activeTimerInterval) clearInterval(this.activeTimerInterval);

    const updateTimer = () => {
      if (!this.state.activeTrip) {
        clearInterval(this.activeTimerInterval);
        return;
      }
      const elapsedMs = Date.now() - this.state.activeTrip.startedAt;
      const timeStr = this.formatDuration(elapsedMs);
      const timerEl = document.getElementById("activeTripElapsedTimer");
      if (timerEl) timerEl.textContent = timeStr;
    };

    updateTimer();
    this.activeTimerInterval = setInterval(updateTimer, 1000);
  },

  promptEndTrip() {
    if (!this.state.activeTrip) return;
    const trip = this.state.activeTrip;

    // Fill modal fields
    const modal = document.getElementById("endTripModal");
    if (!modal) return;

    document.getElementById("endModalRouteTitle").textContent = `${trip.origin} ➔ ${trip.destination}`;
    document.getElementById("endModalStartCoins").textContent = `${trip.startingCoins} Coins`;
    document.getElementById("endModalStartCash").textContent = `₱${trip.startingCash.toLocaleString()}`;

    const coinsInput = document.getElementById("tripEndingCoins");
    const cashInput = document.getElementById("tripEndingCash");

    // Suggest previous ending or starting wallet as starting baseline
    coinsInput.value = this.state.currentWallet.coins || trip.startingCoins;
    cashInput.value = this.state.currentWallet.cash || trip.startingCash;

    this.updateEndTripPreview();
    modal.style.display = "flex";
  },

  updateEndTripPreview() {
    if (!this.state.activeTrip) return;
    const trip = this.state.activeTrip;

    const coinsInput = document.getElementById("tripEndingCoins");
    const cashInput = document.getElementById("tripEndingCash");

    const endCoins = parseInt(coinsInput.value, 10) || 0;
    const endCash = parseInt(cashInput.value, 10) || 0;

    const coinDelta = endCoins - trip.startingCoins;
    const cashDelta = endCash - trip.startingCash;

    const coinDeltaEl = document.getElementById("endModalCoinDelta");
    const cashDeltaEl = document.getElementById("endModalCashDelta");

    if (coinDeltaEl) {
      coinDeltaEl.textContent = (coinDelta >= 0 ? `+${coinDelta}` : `${coinDelta}`) + " Coins";
      coinDeltaEl.className = `preview-delta ${coinDelta >= 0 ? "positive" : "negative"}`;
    }

    if (cashDeltaEl) {
      cashDeltaEl.textContent = (cashDelta >= 0 ? `+₱${cashDelta.toLocaleString()}` : `-₱${Math.abs(cashDelta).toLocaleString()}`) + " Cash";
      cashDeltaEl.className = `preview-delta ${cashDelta >= 0 ? "positive" : "negative"}`;
    }
  },

  confirmEndTrip() {
    if (!this.state.activeTrip) return;
    const trip = this.state.activeTrip;

    const coinsInput = document.getElementById("tripEndingCoins");
    const cashInput = document.getElementById("tripEndingCash");

    const endingCoins = parseInt(coinsInput.value, 10) || 0;
    const endingCash = parseInt(cashInput.value, 10) || 0;

    const endedAt = Date.now();
    const durationMs = Math.max(1000, endedAt - trip.startedAt);

    const completedTrip = {
      id: trip.id,
      vehicleId: trip.vehicleId,
      vehicleName: trip.vehicleName,
      vehicleCapacity: trip.vehicleCapacity,
      routeId: trip.routeId,
      direction: trip.direction,
      origin: trip.origin,
      destination: trip.destination,
      startingCoins: trip.startingCoins,
      endingCoins,
      coinDelta: endingCoins - trip.startingCoins,
      startingCash: trip.startingCash,
      endingCash,
      cashDelta: endingCash - trip.startingCash,
      startedAt: trip.startedAt,
      endedAt,
      durationMs,
      status: "completed"
    };

    // Save trip to history (prepend latest)
    this.state.trips.unshift(completedTrip);

    // Update wallet convenience: Ending wallet becomes suggested starting wallet for next trip!
    this.state.currentWallet = { coins: endingCoins, cash: endingCash };
    this.state.activeTrip = null;

    if (this.activeTimerInterval) clearInterval(this.activeTimerInterval);

    this.saveState();

    // Close End Trip Modal
    const endModal = document.getElementById("endTripModal");
    if (endModal) endModal.style.display = "none";

    // Show Trip Complete Result Card
    this.showTripResultModal(completedTrip);
    this.renderAll();
  },

  showTripResultModal(trip) {
    const modal = document.getElementById("tripResultModal");
    if (!modal) return;

    document.getElementById("resModalRoute").textContent = `${trip.origin} ➔ ${trip.destination}`;
    document.getElementById("resModalDuration").textContent = this.formatDuration(trip.durationMs);

    const cashSign = trip.cashDelta >= 0 ? "+" : "";
    document.getElementById("resModalCashProgression").textContent = `₱${trip.startingCash.toLocaleString()} → ₱${trip.endingCash.toLocaleString()}`;
    const cashBadge = document.getElementById("resModalCashDelta");
    cashBadge.textContent = `${cashSign}₱${trip.cashDelta.toLocaleString()} Cash`;
    cashBadge.className = `res-delta-badge ${trip.cashDelta >= 0 ? "positive" : "negative"}`;

    const coinSign = trip.coinDelta >= 0 ? "+" : "";
    document.getElementById("resModalCoinProgression").textContent = `${trip.startingCoins} → ${trip.endingCoins}`;
    const coinBadge = document.getElementById("resModalCoinDelta");
    coinBadge.textContent = `${coinSign}${trip.coinDelta} Coins`;
    coinBadge.className = `res-delta-badge ${trip.coinDelta >= 0 ? "positive" : "negative"}`;

    document.getElementById("resModalJeepInfo").textContent = `${trip.vehicleName} • Capacity ${trip.vehicleCapacity}`;

    modal.style.display = "flex";
  },

  closeTripResultModal() {
    const modal = document.getElementById("tripResultModal");
    if (modal) modal.style.display = "none";
  },

  promptCancelTrip() {
    const modal = document.getElementById("cancelTripConfirmModal");
    if (modal) modal.style.display = "flex";
  },

  confirmCancelTrip() {
    this.state.activeTrip = null;
    if (this.activeTimerInterval) clearInterval(this.activeTimerInterval);
    this.saveState();

    const modal = document.getElementById("cancelTripConfirmModal");
    if (modal) modal.style.display = "none";

    this.renderAll();
  },

  // Edit Trip
  openEditTripModal(tripId) {
    const trip = this.state.trips.find(t => t.id === tripId);
    if (!trip) return;

    const modal = document.getElementById("editTripModal");
    if (!modal) return;

    modal.dataset.tripId = trip.id;
    document.getElementById("editOriginInput").value = trip.origin;
    document.getElementById("editDestInput").value = trip.destination;
    document.getElementById("editStartCoinsInput").value = trip.startingCoins;
    document.getElementById("editEndCoinsInput").value = trip.endingCoins;
    document.getElementById("editStartCashInput").value = trip.startingCash;
    document.getElementById("editEndCashInput").value = trip.endingCash;

    const jeepSelect = document.getElementById("editJeepSelect");
    if (jeepSelect) {
      jeepSelect.innerHTML = "";
      this.JEEPS.forEach(j => {
        const opt = document.createElement("option");
        opt.value = j.id;
        opt.textContent = `${j.name} (Cap ${j.capacity})`;
        if (j.id === trip.vehicleId) opt.selected = true;
        jeepSelect.appendChild(opt);
      });
    }

    modal.style.display = "flex";
  },

  closeEditTripModal() {
    const modal = document.getElementById("editTripModal");
    if (modal) modal.style.display = "none";
  },

  saveTripEdit() {
    const modal = document.getElementById("editTripModal");
    if (!modal) return;
    const tripId = modal.dataset.tripId;
    const trip = this.state.trips.find(t => t.id === tripId);
    if (!trip) return;

    const origin = document.getElementById("editOriginInput").value.trim();
    const destination = document.getElementById("editDestInput").value.trim();
    const startCoins = parseInt(document.getElementById("editStartCoinsInput").value, 10) || 0;
    const endCoins = parseInt(document.getElementById("editEndCoinsInput").value, 10) || 0;
    const startCash = parseInt(document.getElementById("editStartCashInput").value, 10) || 0;
    const endCash = parseInt(document.getElementById("editEndCashInput").value, 10) || 0;
    const jeepId = document.getElementById("editJeepSelect").value;
    const jeep = this.JEEPS.find(j => j.id === jeepId) || this.JEEPS[0];

    trip.origin = origin || trip.origin;
    trip.destination = destination || trip.destination;
    trip.startingCoins = startCoins;
    trip.endingCoins = endCoins;
    trip.coinDelta = endCoins - startCoins;
    trip.startingCash = startCash;
    trip.endingCash = endCash;
    trip.cashDelta = endCash - startCash;
    trip.vehicleId = jeep.id;
    trip.vehicleName = jeep.name;
    trip.vehicleCapacity = jeep.capacity;

    this.saveState();
    this.closeEditTripModal();
    this.renderAll();
  },

  // Delete Trip
  promptDeleteTrip(tripId) {
    const modal = document.getElementById("deleteTripConfirmModal");
    if (!modal) return;
    modal.dataset.tripId = tripId;
    modal.style.display = "flex";
  },

  confirmDeleteTrip() {
    const modal = document.getElementById("deleteTripConfirmModal");
    if (!modal) return;
    const tripId = modal.dataset.tripId;
    this.state.trips = this.state.trips.filter(t => t.id !== tripId);
    this.saveState();
    modal.style.display = "none";
    this.renderAll();
  },

  // Export / Import
  exportTripData() {
    const exportObj = {
      app: "Pamasahe",
      version: this.state.version,
      exportedAt: new Date().toISOString(),
      selectedVehicle: this.getSelectedJeep(),
      currentWallet: this.state.currentWallet,
      trips: this.state.trips
    };

    const dateStr = new Date().toISOString().split("T")[0];
    const filename = `pamasahe-trips-${dateStr}.json`;
    const jsonStr = JSON.stringify(exportObj, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  openExportImportModal() {
    const modal = document.getElementById("exportImportModal");
    if (modal) modal.style.display = "flex";
  },

  closeExportImportModal() {
    const modal = document.getElementById("exportImportModal");
    if (modal) modal.style.display = "none";
    const fileInput = document.getElementById("importFileInput");
    if (fileInput) fileInput.value = "";
    document.getElementById("importStatusMessage").textContent = "";
  },

  handleFileImport(file, mode = "merge") {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed || !Array.isArray(parsed.trips)) {
          alert("Invalid Pamasahe trip backup file.");
          return;
        }

        const newTrips = parsed.trips;
        if (mode === "replace") {
          this.state.trips = newTrips;
        } else {
          // Merge unique trip IDs
          const existingIds = new Set(this.state.trips.map(t => t.id));
          const uniqueNew = newTrips.filter(t => !existingIds.has(t.id));
          this.state.trips = [...uniqueNew, ...this.state.trips];
        }

        if (parsed.selectedVehicle && parsed.selectedVehicle.id) {
          this.state.selectedVehicleId = parsed.selectedVehicle.id;
        }

        this.saveState();
        this.closeExportImportModal();
        this.renderAll();
        alert(`Successfully imported ${newTrips.length} trip(s) using ${mode.toUpperCase()} mode.`);
      } catch (err) {
        alert("Failed to parse file: " + err.message);
      }
    };
    reader.readAsText(file);
  },

  // Clear Trip History
  openClearHistoryModal() {
    const modal = document.getElementById("clearHistoryModal");
    const input = document.getElementById("confirmClearInput");
    if (input) input.value = "";
    if (modal) modal.style.display = "flex";
  },

  closeClearHistoryModal() {
    const modal = document.getElementById("clearHistoryModal");
    if (modal) modal.style.display = "none";
  },

  confirmClearHistory() {
    const input = document.getElementById("confirmClearInput");
    if (input && input.value.trim().toUpperCase() === "CLEAR") {
      this.state.trips = [];
      this.state.activeTrip = null;
      if (this.activeTimerInterval) clearInterval(this.activeTimerInterval);
      this.saveState();
      this.closeClearHistoryModal();
      this.renderAll();
    } else {
      alert("Please type CLEAR to confirm deletion.");
    }
  },

  // Filter & Metric Calculations
  getFilteredTrips() {
    const now = Date.now();
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);
    const todayTimestamp = todayMidnight.getTime();

    let list = this.state.trips;

    // Time filters
    switch (this.state.currentFilter) {
      case "today":
        list = list.filter(t => t.startedAt >= todayTimestamp);
        break;
      case "1h":
        list = list.filter(t => t.startedAt >= (now - 3600 * 1000));
        break;
      case "3h":
        list = list.filter(t => t.startedAt >= (now - 3 * 3600 * 1000));
        break;
      case "24h":
        list = list.filter(t => t.startedAt >= (now - 24 * 3600 * 1000));
        break;
      case "7d":
        list = list.filter(t => t.startedAt >= (now - 7 * 86400 * 1000));
        break;
      case "session":
        // Group consecutive trips where gap is less than 2 hours
        if (list.length > 0) {
          const sessionTrips = [];
          for (let i = 0; i < list.length; i++) {
            sessionTrips.push(list[i]);
            if (i < list.length - 1) {
              const gap = list[i].startedAt - (list[i + 1].endedAt || list[i + 1].startedAt);
              if (gap > 2 * 3600 * 1000) break; // gap exceeds 2 hours
            }
          }
          list = sessionTrips;
        }
        break;
      case "all":
      default:
        break;
    }

    // Secondary filters
    if (this.state.filterRoute !== "all") {
      list = list.filter(t => t.routeId === this.state.filterRoute);
    }

    if (this.state.filterJeep !== "all") {
      list = list.filter(t => t.vehicleId === this.state.filterJeep);
    }

    return list;
  },

  calculateStats(trips) {
    const totalTrips = trips.length;
    let totalCash = 0;
    let netCoins = 0;
    let totalDurationMs = 0;

    trips.forEach(t => {
      totalCash += (t.cashDelta || 0);
      netCoins += (t.coinDelta || 0);
      totalDurationMs += (t.durationMs || 0);
    });

    const avgCash = totalTrips > 0 ? Math.round(totalCash / totalTrips) : 0;
    const avgDurationMs = totalTrips > 0 ? Math.round(totalDurationMs / totalTrips) : 0;

    // Cash per hour = (totalCash / totalDrivingHours)
    const totalDrivingHours = totalDurationMs / (3600 * 1000);
    const cashPerHour = totalDrivingHours > 0.05 ? Math.round(totalCash / totalDrivingHours) : (totalTrips > 0 ? avgCash * 4 : 0);

    return {
      totalTrips,
      totalCash,
      netCoins,
      totalDurationMs,
      avgCash,
      avgDurationMs,
      cashPerHour
    };
  },

  // Formatting helpers
  formatDuration(ms) {
    const totalSec = Math.floor(ms / 1000);
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;

    if (hours > 0) {
      return `${hours}h ${minutes.toString().padStart(2, "0")}m ${seconds.toString().padStart(2, "0")}s`;
    }
    return `${minutes}m ${seconds.toString().padStart(2, "0")}s`;
  },

  formatTime(epochMs) {
    if (!epochMs) return "—";
    const d = new Date(epochMs);
    let hours = d.getHours();
    const minutes = d.getMinutes().toString().padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${hours}:${minutes} ${ampm}`;
  },

  formatCompactNumber(num) {
    if (Math.abs(num) >= 1000000) {
      return (num / 1000000).toFixed(1) + "M";
    }
    if (Math.abs(num) >= 1000) {
      return (num / 1000).toFixed(1) + "k";
    }
    return num.toLocaleString();
  },

  // Main UI Renders
  renderAll() {
    this.renderJeepDisplay();
    this.renderActiveOrSetupPanel();
    this.renderMetricsBoard();
    this.renderTripHistory();
    this.updateHeaderActiveIndicator();
  },

  updateHeaderActiveIndicator() {
    const dot = document.getElementById("headerActiveTripDot");
    if (dot) {
      dot.style.display = this.state.activeTrip ? "inline-block" : "none";
    }
  },

  renderActiveOrSetupPanel() {
    const setupPanel = document.getElementById("startTripPanel");
    const activePanel = document.getElementById("activeTripPanel");

    if (this.state.activeTrip) {
      if (setupPanel) setupPanel.style.display = "none";
      if (activePanel) {
        activePanel.style.display = "block";
        const trip = this.state.activeTrip;

        document.getElementById("activeTripOrigin").textContent = trip.origin;
        document.getElementById("activeTripDest").textContent = trip.destination;
        document.getElementById("activeTripStartTime").textContent = this.formatTime(trip.startedAt);
        document.getElementById("activeTripJeepDesc").textContent = `${trip.vehicleName} • Capacity ${trip.vehicleCapacity}`;
        document.getElementById("activeTripStartWallet").textContent = `${trip.startingCoins} Coins • ₱${trip.startingCash.toLocaleString()} Cash`;
      }
    } else {
      if (activePanel) activePanel.style.display = "none";
      if (setupPanel) {
        setupPanel.style.display = "block";

        // Pre-fill starting wallet with current suggested values
        const coinsInput = document.getElementById("tripStartCoins");
        const cashInput = document.getElementById("tripStartCash");

        if (coinsInput && !coinsInput.value) {
          coinsInput.value = this.state.currentWallet.coins || 0;
        }
        if (cashInput && !cashInput.value) {
          cashInput.value = this.state.currentWallet.cash || 0;
        }
        this.updateCashPreview(cashInput?.value);
      }
    }
  },

  updateCashPreview(val) {
    const preview = document.getElementById("cashFormattedPreview");
    if (!preview) return;
    const num = parseInt(val, 10);
    if (!isNaN(num)) {
      preview.textContent = `₱${num.toLocaleString()}`;
    } else {
      preview.textContent = "₱0";
    }
  },

  renderMetricsBoard() {
    const filteredTrips = this.getFilteredTrips();
    const stats = this.calculateStats(filteredTrips);

    // Update filter title label
    const filterLabel = document.getElementById("activeFilterLabel");
    if (filterLabel) {
      const labels = {
        today: "TODAY",
        session: "THIS SESSION",
        "1h": "LAST 1 HOUR",
        "3h": "LAST 3 HOURS",
        "24h": "LAST 24 HOURS",
        "7d": "LAST 7 DAYS",
        all: "ALL TRIPS"
      };
      filterLabel.textContent = labels[this.state.currentFilter] || "SUMMARY";
    }

    // Metric items
    const elTrips = document.getElementById("metricTotalTrips");
    const elCash = document.getElementById("metricTotalCash");
    const elCoins = document.getElementById("metricNetCoins");
    const elTime = document.getElementById("metricDrivingTime");
    const elAvgCash = document.getElementById("metricAvgCash");
    const elRate = document.getElementById("metricCashRate");

    if (elTrips) elTrips.textContent = stats.totalTrips;

    if (elCash) {
      const sign = stats.totalCash >= 0 ? "+" : "";
      elCash.textContent = `${sign}₱${stats.totalCash.toLocaleString()}`;
      elCash.className = `metric-value ${stats.totalCash >= 0 ? "positive" : "negative"}`;
    }

    if (elCoins) {
      const sign = stats.netCoins >= 0 ? "+" : "";
      elCoins.textContent = `${sign}${stats.netCoins}`;
      elCoins.className = `metric-value ${stats.netCoins >= 0 ? "positive" : "negative"}`;
    }

    if (elTime) {
      elTime.textContent = this.formatDuration(stats.totalDurationMs);
    }

    if (elAvgCash) {
      elAvgCash.textContent = `₱${stats.avgCash.toLocaleString()}`;
    }

    if (elRate) {
      elRate.textContent = `₱${stats.cashPerHour.toLocaleString()}/hr`;
    }
  },

  renderTripHistory() {
    const listContainer = document.getElementById("tripHistoryList");
    if (!listContainer) return;

    const trips = this.getFilteredTrips();
    listContainer.innerHTML = "";

    if (trips.length === 0) {
      listContainer.innerHTML = `
        <div class="empty-history-notice">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="empty-icon-svg"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
          <strong class="empty-title">NO TRIPS RECORDED</strong>
          <span class="empty-sub">Complete a trip to track your earnings, driving time, and wallet changes locally on this device.</span>
        </div>
      `;
      return;
    }

    trips.forEach(trip => {
      const cashSign = trip.cashDelta >= 0 ? "+" : "";
      const coinSign = trip.coinDelta >= 0 ? "+" : "";

      const row = document.createElement("div");
      row.className = "trip-history-card";
      row.innerHTML = `
        <div class="trip-card-time-col">
          <div class="trip-time-range">${this.formatTime(trip.startedAt)} → ${this.formatTime(trip.endedAt)}</div>
          <div class="trip-duration-badge">${this.formatDuration(trip.durationMs)}</div>
        </div>

        <div class="trip-card-route-col">
          <div class="trip-route-display">
            <strong>${trip.origin}</strong>
            <svg class="arrow-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            <strong>${trip.destination}</strong>
          </div>
          <div class="trip-vehicle-sub">${trip.vehicleName} • Cap ${trip.vehicleCapacity}</div>
        </div>

        <div class="trip-card-earnings-col">
          <div class="earning-cash ${trip.cashDelta >= 0 ? "positive" : "negative"}">
            ${cashSign}₱${trip.cashDelta.toLocaleString()} Cash
          </div>
          <div class="earning-coins ${trip.coinDelta >= 0 ? "positive" : "negative"}">
            ${coinSign}${trip.coinDelta} Coins
          </div>
        </div>

        <div class="trip-card-actions-col">
          <button type="button" class="btn-trip-action btn-edit-trip" data-trip-id="${trip.id}" title="Edit Trip">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            <span>EDIT</span>
          </button>
          <button type="button" class="btn-trip-action btn-del-trip" data-trip-id="${trip.id}" title="Delete Trip">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            <span>DEL</span>
          </button>
        </div>
      `;

      listContainer.appendChild(row);
    });

    // Bind edit / del clicks
    listContainer.querySelectorAll(".btn-edit-trip").forEach(btn => {
      btn.addEventListener("click", () => {
        this.openEditTripModal(btn.dataset.tripId);
      });
    });

    listContainer.querySelectorAll(".btn-del-trip").forEach(btn => {
      btn.addEventListener("click", () => {
        this.promptDeleteTrip(btn.dataset.tripId);
      });
    });
  },

  // Event bindings
  bindTripsEvents() {
    // Change Jeep
    document.getElementById("btnChangeDriverJeep")?.addEventListener("click", () => {
      this.openJeepSetupModal();
    });
    document.getElementById("btnConfirmJeepSetup")?.addEventListener("click", () => {
      this.confirmJeepSelection();
    });
    document.getElementById("btnCloseJeepSetup")?.addEventListener("click", () => {
      this.closeJeepSetupModal();
    });

    // Privacy notice
    document.getElementById("btnAcknowledgeTripsPrivacy")?.addEventListener("click", () => {
      this.closePrivacyModal();
    });

    // Reverse Route Stops
    document.getElementById("btnReverseTripStops")?.addEventListener("click", () => {
      this.reverseTripStops();
    });

    // Live preview of cash formatting in input
    document.getElementById("tripStartCash")?.addEventListener("input", (e) => {
      this.updateCashPreview(e.target.value);
    });

    // Start Trip
    document.getElementById("btnStartTripAction")?.addEventListener("click", () => {
      this.startTrip();
    });

    // End Trip
    document.getElementById("btnActiveTripEnd")?.addEventListener("click", () => {
      this.promptEndTrip();
    });

    document.getElementById("tripEndingCoins")?.addEventListener("input", () => {
      this.updateEndTripPreview();
    });
    document.getElementById("tripEndingCash")?.addEventListener("input", () => {
      this.updateEndTripPreview();
    });

    document.getElementById("btnConfirmEndTrip")?.addEventListener("click", () => {
      this.confirmEndTrip();
    });
    document.getElementById("btnCloseEndTripModal")?.addEventListener("click", () => {
      const modal = document.getElementById("endTripModal");
      if (modal) modal.style.display = "none";
    });

    // Trip Result Done
    document.getElementById("btnTripResultDone")?.addEventListener("click", () => {
      this.closeTripResultModal();
    });

    // Cancel Trip
    document.getElementById("btnActiveTripCancel")?.addEventListener("click", () => {
      this.promptCancelTrip();
    });
    document.getElementById("btnConfirmCancelTrip")?.addEventListener("click", () => {
      this.confirmCancelTrip();
    });
    document.getElementById("btnDismissCancelTrip")?.addEventListener("click", () => {
      const modal = document.getElementById("cancelTripConfirmModal");
      if (modal) modal.style.display = "none";
    });

    // Edit Modal
    document.getElementById("btnSaveTripEdit")?.addEventListener("click", () => {
      this.saveTripEdit();
    });
    document.getElementById("btnCloseEditTripModal")?.addEventListener("click", () => {
      this.closeEditTripModal();
    });

    // Delete Modal
    document.getElementById("btnConfirmDeleteTrip")?.addEventListener("click", () => {
      this.confirmDeleteTrip();
    });
    document.getElementById("btnDismissDeleteTrip")?.addEventListener("click", () => {
      const modal = document.getElementById("deleteTripConfirmModal");
      if (modal) modal.style.display = "none";
    });

    // Filter Buttons
    document.querySelectorAll(".trip-filter-pill").forEach(pill => {
      pill.addEventListener("click", () => {
        document.querySelectorAll(".trip-filter-pill").forEach(p => p.classList.remove("active"));
        pill.classList.add("active");
        this.state.currentFilter = pill.dataset.filter || "today";
        this.renderMetricsBoard();
        this.renderTripHistory();
      });
    });

    // Export / Import
    document.getElementById("btnExportTrips")?.addEventListener("click", () => {
      this.exportTripData();
    });
    document.getElementById("btnOpenExportImport")?.addEventListener("click", () => {
      this.openExportImportModal();
    });
    document.getElementById("btnCloseExportImport")?.addEventListener("click", () => {
      this.closeExportImportModal();
    });

    document.getElementById("btnRunMergeImport")?.addEventListener("click", () => {
      const fileInput = document.getElementById("importFileInput");
      if (fileInput && fileInput.files[0]) {
        this.handleFileImport(fileInput.files[0], "merge");
      } else {
        alert("Please choose a JSON file to import.");
      }
    });

    document.getElementById("btnRunReplaceImport")?.addEventListener("click", () => {
      const fileInput = document.getElementById("importFileInput");
      if (fileInput && fileInput.files[0]) {
        if (confirm("Replace entire trip history with the imported file?")) {
          this.handleFileImport(fileInput.files[0], "replace");
        }
      } else {
        alert("Please choose a JSON file to import.");
      }
    });

    // Clear History
    document.getElementById("btnOpenClearHistory")?.addEventListener("click", () => {
      this.openClearHistoryModal();
    });
    document.getElementById("btnCloseClearHistory")?.addEventListener("click", () => {
      this.closeClearHistoryModal();
    });
    document.getElementById("btnExecuteClearHistory")?.addEventListener("click", () => {
      this.confirmClearHistory();
    });
  }
};

// Global export for integration
window.TripsManager = TripsManager;
