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

  PRIVACY_KEY: "pamasahe_trips_privacy_acknowledged",

  state: {
    version: 5,
    selectedVehicleId: "sarao-custombuilt-m2",
    currentWallet: { coins: null, cash: null },
    playerStats: { cash: null, coins: null, exp: null, reputation: null, updatedAt: null, source: null },
    activeTrip: null,
    trips: [],
    // UI filter state
    currentFilter: "today",
    filterRoute: "all",
    filterJeep: "all"
  },

  activeTimerInterval: null,
  activeModule: "fares", // "fares" or "trips"
  tripType: "full",
  sabitCount: 0,
  customPassengerCount: null,
  tripCustomOriginName: null,
  tripCustomDestName: null,
  pendingImport: null,
  dataLoadIssue: null,
  endTripWarningAcknowledged: false,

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
    const storage = window.TripsStorage;
    if (!storage) {
      this.dataLoadIssue = { message: "Trip storage service is unavailable." };
      return;
    }
    const result = storage.load();
    this.state = { ...this.state, ...result.state };
    if (!this.JEEPS.some(jeep => jeep.id === this.state.selectedVehicleId)) {
      this.state.selectedVehicleId = this.JEEPS[0].id;
    }
    if (!result.ok || result.invalidRecords?.length || result.saveError) {
      this.dataLoadIssue = {
        message: result.saveError ? "Migrated trip data could not be saved." : result.ok ? `${result.invalidRecords.length} invalid record(s) were skipped.` : "Saved trip data could not be read.",
        recoverable: result.recoverable
      };
    }
  },

  saveState() {
    const result = window.TripsStorage?.save(this.state);
    if (!result?.ok) {
      this.showToast("Trip data could not be saved. Your browser storage may be full or unavailable.", "error", 8000);
      return false;
    }
    this.state = { ...this.state, ...result.state };
    return true;
  },

  showToast(message, type = "info", duration = 4500) {
    const region = document.getElementById("toastRegion");
    if (!region) return;
    const toast = document.createElement("div");
    toast.className = `app-toast ${type}`;
    toast.setAttribute("role", type === "error" ? "alert" : "status");
    toast.innerHTML = `<span>${message}</span><button type="button" aria-label="Dismiss notification">×</button>`;
    const dismiss = () => toast.remove();
    toast.querySelector("button").addEventListener("click", dismiss);
    region.appendChild(toast);
    if (duration) window.setTimeout(dismiss, duration);
  },

  readRequiredNumber(input) {
    if (!input || input.value.trim() === "") return null;
    const value = Number(input.value);
    return Number.isFinite(value) && value >= 0 ? Math.round(value) : null;
  },

  readOptionalNumber(input) {
    if (!input || input.value.trim() === "") return null;
    return this.readRequiredNumber(input);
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
      const previousVehicleId = this.state.selectedVehicleId;
      this.state.selectedVehicleId = selected.dataset.jeepId;
      if (!this.saveState()) {
        this.state.selectedVehicleId = previousVehicleId;
        return;
      }
      const jeep = this.getSelectedJeep();
      this.customPassengerCount = jeep.capacity;
      this.closeJeepSetupModal();
      this.renderAll();
      this.showToast(`${jeep.name} selected · ${jeep.capacity}-passenger capacity.`, "success");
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
    this.renderTripLoadSetup();
  },

  getTransitBoard() {
    return window.TransitBoard || (typeof TransitBoard !== "undefined" ? TransitBoard : null);
  },

  getTripRouteStations(trip) {
    const tb = this.getTransitBoard();
    const stations = tb?.lines?.[trip?.routeId]?.[trip?.direction]?.stations || [];
    if (!stations.length) return [];
    const originIndex = stations.findIndex(stop => stop.name === trip.originStop);
    const destinationIndex = stations.findIndex(stop => stop.name === trip.destinationStop);
    if (originIndex < 0 || destinationIndex <= originIndex) return [];
    return stations.slice(originIndex + 1, destinationIndex + 1);
  },

  logCustomStop(stopName) {
    const trip = this.state.activeTrip;
    if (!trip || trip.tripType !== "custom") return;
    const candidates = this.getTripRouteStations(trip);
    const stopIndex = candidates.findIndex(item => item.name === stopName);
    const lastLoggedIndex = (trip.stopLogs || []).reduce((highest, item) => Math.max(highest, candidates.findIndex(stop => stop.name === item.name)), -1);
    const stop = candidates[stopIndex];
    if (stopIndex <= lastLoggedIndex) return;
    if (!stop || (trip.stopLogs || []).some(item => item.name === stop.name)) return;
    const previous = structuredClone(trip.stopLogs || []);
    trip.stopLogs = [...previous, { name: stop.name, label: stop.label, code: stop.code, reachedAt: Date.now(), passengerLoad: trip.currentPassengerLoad }];
    if (!this.saveState()) {
      this.state.activeTrip.stopLogs = previous;
      return;
    }
    this.renderActiveCustomStops();
    this.showToast(`${stop.label} logged.`, "success");
  },

  undoLastCustomStop() {
    const trip = this.state.activeTrip;
    if (!trip || trip.tripType !== "custom" || !trip.stopLogs?.length) return;
    const previous = structuredClone(trip.stopLogs);
    const removed = trip.stopLogs[trip.stopLogs.length - 1];
    trip.stopLogs = trip.stopLogs.slice(0, -1);
    if (!this.saveState()) {
      this.state.activeTrip.stopLogs = previous;
      return;
    }
    this.renderActiveCustomStops();
    this.showToast(`${removed.label || removed.name} removed from this trip.`, "info");
  },

  adjustActiveCustomPassengers(delta) {
    const trip = this.state.activeTrip;
    if (!trip || trip.tripType !== "custom") return;
    const capacity = trip.vehicleCapacity || 0;
    const current = trip.currentPassengerLoad ?? trip.passengerLoad ?? capacity;
    const next = Math.min(capacity, Math.max(0, current + delta));
    if (next === current) return;
    trip.currentPassengerLoad = next;
    if (!this.saveState()) {
      this.state.activeTrip.currentPassengerLoad = current;
      return;
    }
    this.renderActiveCustomStops();
  },

  renderActiveCustomStops() {
    const panel = document.getElementById("activeCustomStopPanel");
    const trip = this.state.activeTrip;
    if (!panel) return;
    const isCustom = trip?.tripType === "custom";
    panel.hidden = !isCustom;
    if (!isCustom) return;

    const candidates = this.getTripRouteStations(trip);
    const logs = trip.stopLogs || [];
    const loggedNames = new Set(logs.map(item => item.name));
    const lastLoggedIndex = logs.reduce((highest, item) => Math.max(highest, candidates.findIndex(stop => stop.name === item.name)), -1);
    const remaining = candidates.slice(lastLoggedIndex + 1).filter(stop => !loggedNames.has(stop.name));
    const buttonWrap = document.getElementById("activeCustomStopButtons");
    const timeline = document.getElementById("activeCustomStopTimeline");
    const count = document.getElementById("activeCustomStopCount");
    const undo = document.getElementById("btnUndoCustomStop");
    const passengerCount = trip.currentPassengerLoad ?? trip.passengerLoad ?? trip.vehicleCapacity;
    const passengerCountEl = document.getElementById("activeCustomPassengerCount");
    const passengerCapacityEl = document.getElementById("activeCustomPassengerCapacity");
    const passengerMinus = document.getElementById("btnActivePassengerMinus");
    const passengerPlus = document.getElementById("btnActivePassengerPlus");

    if (count) count.textContent = `${logs.length} LOGGED`;
    if (passengerCountEl) passengerCountEl.textContent = passengerCount;
    if (passengerCapacityEl) passengerCapacityEl.textContent = `MAX ${trip.vehicleCapacity}`;
    if (passengerMinus) passengerMinus.disabled = passengerCount <= 0;
    if (passengerPlus) passengerPlus.disabled = passengerCount >= trip.vehicleCapacity;
    if (buttonWrap) {
      buttonWrap.innerHTML = remaining.length ? remaining.map((stop, index) => `
        <button type="button" class="btn-log-custom-stop${index === 0 ? " next" : ""}" data-log-custom-stop="${stop.name}">
          <small>${stop.code}</small><span>${index === 0 ? "LOG NEXT · " : ""}${stop.label}</span>
        </button>`).join("") : '<span class="empty-sub">No later stops remain on this custom trip.</span>';
      buttonWrap.querySelectorAll("[data-log-custom-stop]").forEach(button => {
        button.addEventListener("click", () => this.logCustomStop(button.dataset.logCustomStop));
      });
    }
    if (timeline) {
      timeline.innerHTML = logs.map(item => `<span class="logged-stop-chip"><strong>${item.code || "STOP"}</strong>${item.label || item.name} · ${item.passengerLoad ?? "—"} onboard · ${this.formatTime(item.reachedAt)}</span>`).join("");
    }
    if (undo) undo.hidden = logs.length === 0;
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

    routeSelect.onchange = () => {
      this.tripCustomOriginName = null;
      this.tripCustomDestName = null;
      this.updateStopsFromRoute();
    };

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
    const stations = dir.stations;
    if (!stations.length) return;

    if (this.tripType === "full") {
      const origin = stations[0];
      const destination = stations[stations.length - 1];
      this.updateTripStopField("origin", origin, dir.originDisplay);
      this.updateTripStopField("destination", destination, `${dir.destDisplay} / ${destination.label}`);
    } else {
      const validOrigins = stations.slice(0, -1);
      let origin = validOrigins.find(stop => stop.name === this.tripCustomOriginName) || validOrigins[0];
      let originIndex = stations.findIndex(stop => stop.name === origin.name);
      const validDestinations = stations.slice(originIndex + 1);
      let destination = validDestinations.find(stop => stop.name === this.tripCustomDestName) || validDestinations[validDestinations.length - 1];
      this.tripCustomOriginName = origin.name;
      this.tripCustomDestName = destination.name;
      this.updateTripStopField("origin", origin);
      this.updateTripStopField("destination", destination);
    }

    const isFull = this.tripType === "full";
    document.getElementById("tripOriginPicker").disabled = isFull;
    document.getElementById("tripDestPicker").disabled = isFull;
  },

  updateTripStopField(kind, station, displayLabel = station.label) {
    const isOrigin = kind === "origin";
    const input = document.getElementById(isOrigin ? "tripOriginInput" : "tripDestInput");
    const button = document.getElementById(isOrigin ? "tripOriginPicker" : "tripDestPicker");
    if (input) input.value = displayLabel;
    if (button) {
      button.dataset.stopName = station.name;
      const code = button.querySelector(".stop-picker-code");
      const label = button.querySelector("strong");
      if (code) code.textContent = station.code;
      if (label) label.textContent = displayLabel;
    }
  },

  setTripType(type) {
    this.tripType = type === "custom" ? "custom" : "full";
    if (this.tripType === "custom" && this.customPassengerCount === null) {
      this.customPassengerCount = this.getSelectedJeep().capacity;
    }
    document.querySelectorAll("[data-trip-type]").forEach(button => {
      button.classList.toggle("active", button.dataset.tripType === this.tripType);
    });
    this.updateStopsFromRoute();
    this.renderTripLoadSetup();
  },

  setSabitCount(count) {
    this.sabitCount = Math.min(3, Math.max(0, Math.round(Number(count) || 0)));
    this.renderTripLoadSetup();
  },

  updateSabitFromControls() {
    const selected = Number(document.getElementById("tripSabitCount")?.value || 0);
    this.sabitCount = Math.min(3, Math.max(0, Math.round(selected)));
    this.renderTripLoadSetup();
  },

  setCustomPassengerCount(count) {
    const capacity = this.getSelectedJeep().capacity;
    this.customPassengerCount = Math.min(capacity, Math.max(0, Math.round(Number(count) || 0)));
    this.renderTripLoadSetup();
  },

  adjustCustomPassengerCount(delta) {
    const capacity = this.getSelectedJeep().capacity;
    const current = this.customPassengerCount ?? capacity;
    this.setCustomPassengerCount(current + delta);
  },

  renderTripLoadSetup() {
    const fullCard = document.getElementById("fullRouteLoadCard");
    const customCard = document.getElementById("customRouteLoadCard");
    if (fullCard) fullCard.hidden = this.tripType !== "full";
    if (customCard) customCard.hidden = this.tripType !== "custom";
    const capacity = this.getSelectedJeep().capacity;
    const total = capacity + this.sabitCount;
    const totalEl = document.getElementById("fullRoutePassengerLoad");
    const noteEl = document.getElementById("fullRouteCapacityNote");
    if (totalEl) totalEl.textContent = `${total} PASSENGER${total === 1 ? "" : "S"}`;
    if (noteEl) noteEl.textContent = this.sabitCount ? `Capacity ${capacity} + ${this.sabitCount} sabit` : `Jeep capacity ${capacity}`;
    const sabitSelect = document.getElementById("tripSabitCount");
    if (sabitSelect) sabitSelect.value = String(this.sabitCount);

    const customCount = Math.min(capacity, Math.max(0, this.customPassengerCount ?? capacity));
    this.customPassengerCount = customCount;
    const customLoad = document.getElementById("customRoutePassengerLoad");
    const customCountEl = document.getElementById("customPassengerCount");
    const customNote = document.getElementById("customRouteCapacityNote");
    if (customLoad) customLoad.textContent = `${customCount} PASSENGER${customCount === 1 ? "" : "S"}`;
    if (customCountEl) customCountEl.textContent = customCount;
    if (customNote) customNote.textContent = `Maximum capacity ${capacity}`;
    const minus = document.getElementById("btnCustomPassengerMinus");
    const plus = document.getElementById("btnCustomPassengerPlus");
    if (minus) minus.disabled = customCount <= 0;
    if (plus) plus.disabled = customCount >= capacity;
  },

  updateStaffForm() {
    const conductorEnabled = document.getElementById("tripHasConductor")?.checked;
    const barkerEnabled = document.getElementById("tripHasBarker")?.checked;
    const conductorFields = document.getElementById("conductorFields");
    const barkerFields = document.getElementById("barkerFields");
    if (conductorFields) conductorFields.hidden = !conductorEnabled;
    if (barkerFields) barkerFields.hidden = !barkerEnabled;
    const conductorPayment = conductorEnabled ? this.readRequiredNumber(document.getElementById("tripConductorPayment")) || 0 : 0;
    const barkerPayment = barkerEnabled ? this.readRequiredNumber(document.getElementById("tripBarkerPayment")) || 0 : 0;
    const total = document.getElementById("tripStaffCostPreview");
    if (total) total.textContent = `₱${(conductorPayment + barkerPayment).toLocaleString()}`;
  },

  openTripStopPicker(kind) {
    if (this.tripType !== "custom") return;
    const routeSelect = document.getElementById("tripRouteSelect");
    const tb = this.getTransitBoard();
    if (!routeSelect || !tb) return;
    const [lineKey, direction] = routeSelect.value.split("|");
    const dir = tb.lines[lineKey]?.[direction];
    if (!dir) return;

    const isOrigin = kind === "origin";
    const originIndex = Math.max(0, dir.stations.findIndex(stop => stop.name === this.tripCustomOriginName));
    const stops = isOrigin ? dir.stations.slice(0, -1) : dir.stations.slice(originIndex + 1);
    tb.openStopPicker({
      title: isOrigin ? "SELECT TRIP START" : "SELECT TRIP END",
      stops,
      selected: isOrigin ? this.tripCustomOriginName : this.tripCustomDestName,
      onSelect: stop => {
        if (isOrigin) {
          this.tripCustomOriginName = stop.name;
          const newOriginIndex = dir.stations.findIndex(item => item.name === stop.name);
          const validDestinations = dir.stations.slice(newOriginIndex + 1);
          if (!validDestinations.some(item => item.name === this.tripCustomDestName)) {
            this.tripCustomDestName = validDestinations[validDestinations.length - 1]?.name || null;
          }
        } else {
          this.tripCustomDestName = stop.name;
        }
        this.updateStopsFromRoute();
      }
    });
  },

  reverseTripStops() {
    const routeSelect = document.getElementById("tripRouteSelect");
    if (!routeSelect) return;

    // Toggle routeSelect direction option if matching
    const [lineKey, dir] = routeSelect.value.split("|");
    const nextDir = dir === "forward" ? "reverse" : "forward";
    const nextVal = `${lineKey}|${nextDir}`;
    if (Array.from(routeSelect.options).some(o => o.value === nextVal)) {
      routeSelect.value = nextVal;
      const oldOrigin = this.tripCustomOriginName;
      this.tripCustomOriginName = this.tripCustomDestName;
      this.tripCustomDestName = oldOrigin;
      this.updateStopsFromRoute();
    }
  },

  syncWithTransitBoard() {
    const tb = this.getTransitBoard();
    if (!tb) return;
    const lineKey = tb.activeLineKey || "malolos";
    const dir = tb.isReverse ? "reverse" : "forward";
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
      this.showToast("Your trip is still running.", "info");
      return;
    }

    const routeSelect = document.getElementById("tripRouteSelect");
    const originInput = document.getElementById("tripOriginInput");
    const destInput = document.getElementById("tripDestInput");
    const coinsInput = document.getElementById("tripStartCoins");
    const cashInput = document.getElementById("tripStartCash");
    const expInput = document.getElementById("tripStartExp");
    const reputationInput = document.getElementById("tripStartReputation");

    const origin = (originInput?.value || "BULAKAN / SAN JOSE").trim();
    const destination = (destInput?.value || "MALOLOS").trim();
    const originStop = document.getElementById("tripOriginPicker")?.dataset.stopName || origin;
    const destinationStop = document.getElementById("tripDestPicker")?.dataset.stopName || destination;
    const [routeId, direction] = (routeSelect?.value || "malolos|forward").split("|");

    const startingCoins = this.readRequiredNumber(coinsInput);
    const startingCash = this.readRequiredNumber(cashInput);
    const startingExp = this.readOptionalNumber(expInput);
    const startingReputation = this.readOptionalNumber(reputationInput);
    if (startingCash === null || startingCoins === null) {
      this.showToast("Enter your starting Cash and Coins.", "error", 6500);
      (startingCash === null ? cashInput : coinsInput)?.focus();
      return;
    }
    if ((expInput?.value.trim() && startingExp === null) || (reputationInput?.value.trim() && startingReputation === null)) {
      this.showToast("Optional EXP and Reputation must be valid non-negative numbers.", "error", 6500);
      return;
    }

    const staff = [];
    for (const type of ["conductor", "barker"]) {
      const prefix = type === "conductor" ? "Conductor" : "Barker";
      const enabled = document.getElementById(`tripHas${prefix}`)?.checked;
      if (!enabled) continue;
      const paymentInput = document.getElementById(`trip${prefix}Payment`);
      const payment = this.readRequiredNumber(paymentInput);
      if (payment === null) {
        this.showToast(`Enter the ${type} payment, or turn off hired ${type}.`, "error", 6500);
        paymentInput?.focus();
        return;
      }
      staff.push({
        type,
        payment,
        basis: document.getElementById(`trip${prefix}Basis`)?.value || "per-trip",
        note: document.getElementById(`trip${prefix}Note`)?.value.trim() || "",
        alreadyDeducted: false
      });
    }

    const jeep = this.getSelectedJeep();
    const isFullRoute = this.tripType === "full";

    const tripObj = {
      id: "trip_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7),
      vehicleId: jeep.id,
      vehicleName: jeep.name,
      vehicleCapacity: jeep.capacity,
      routeId,
      direction,
      origin,
      destination,
      originStop,
      destinationStop,
      tripType: this.tripType,
      basePassengerLoad: isFullRoute ? jeep.capacity : null,
      sabitCount: isFullRoute ? this.sabitCount : 0,
      passengerLoad: isFullRoute ? jeep.capacity + this.sabitCount : (this.customPassengerCount ?? jeep.capacity),
      currentPassengerLoad: isFullRoute ? jeep.capacity + this.sabitCount : (this.customPassengerCount ?? jeep.capacity),
      endingPassengerLoad: null,
      stopLogs: [],
      startingCoins,
      startingCash,
      startingExp,
      startingReputation,
      staff,
      startedAt: Date.now(),
      status: "active"
    };

    const previousActiveTrip = this.state.activeTrip;
    const previousWallet = this.state.currentWallet;
    this.state.activeTrip = tripObj;
    this.state.currentWallet = { coins: startingCoins, cash: startingCash };
    if (!this.saveState()) {
      this.state.activeTrip = previousActiveTrip;
      this.state.currentWallet = previousWallet;
      return;
    }

    this.startActiveTimer();
    this.renderAll();
    this.getTransitBoard()?.renderActiveDriveContext();
    this.showToast("Trip started.", "success");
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
    const operationSummary = trip.tripType === "full" && trip.passengerLoad !== null
      ? ` · Load ${trip.passengerLoad}${trip.sabitCount ? ` incl. ${trip.sabitCount} sabit` : ""}`
      : trip.tripType === "custom" ? ` · ${trip.currentPassengerLoad ?? trip.passengerLoad ?? 0} onboard · ${trip.stopLogs?.length || 0} drop-off${trip.stopLogs?.length === 1 ? "" : "s"} logged` : "";
    document.getElementById("endModalTripTiming").textContent = `Started ${this.formatTime(trip.startedAt)} · Elapsed ${this.formatDuration(Date.now() - trip.startedAt)}${operationSummary}`;
    document.getElementById("endModalStartCoins").textContent = `${trip.startingCoins} Coins`;
    document.getElementById("endModalStartCash").textContent = `₱${trip.startingCash.toLocaleString()}`;

    const coinsInput = document.getElementById("tripEndingCoins");
    const cashInput = document.getElementById("tripEndingCash");

    coinsInput.value = trip.startingCoins;
    cashInput.value = trip.startingCash;

    const expGroup = document.getElementById("endingExpGroup");
    const reputationGroup = document.getElementById("endingReputationGroup");
    const expInput = document.getElementById("tripEndingExp");
    const reputationInput = document.getElementById("tripEndingReputation");
    if (expGroup) expGroup.hidden = trip.startingExp === null;
    if (reputationGroup) reputationGroup.hidden = trip.startingReputation === null;
    if (expInput) expInput.value = trip.startingExp ?? "";
    if (reputationInput) reputationInput.value = trip.startingReputation ?? "";

    const treatment = document.getElementById("endStaffTreatment");
    const treatmentRows = document.getElementById("endStaffTreatmentRows");
    if (treatment) treatment.hidden = !trip.staff?.length;
    if (treatmentRows) {
      treatmentRows.innerHTML = (trip.staff || []).map(item => `
        <fieldset class="staff-treatment-row" data-staff-treatment="${item.type}">
          <legend><strong>${item.type.toUpperCase()}</strong><span>₱${item.payment.toLocaleString()} · ${item.basis.replace("-", " ")}</span></legend>
          <label><input type="radio" name="staffTreatment_${item.type}" value="yes"> YES, ALREADY PAID</label>
          <label><input type="radio" name="staffTreatment_${item.type}" value="no"> NO, DEDUCT IT</label>
        </fieldset>`).join("");
      treatmentRows.querySelectorAll("input").forEach(input => input.addEventListener("change", () => {
        this.endTripWarningAcknowledged = false;
        const warning = document.getElementById("endTripWarning");
        if (warning) warning.hidden = true;
        const label = document.getElementById("btnConfirmEndTripLabel");
        if (label) label.textContent = "SAVE TRIP";
        this.updateEndTripPreview();
      }));
    }

    this.endTripWarningAcknowledged = false;
    const warning = document.getElementById("endTripWarning");
    if (warning) warning.hidden = true;
    const confirmLabel = document.getElementById("btnConfirmEndTripLabel");
    if (confirmLabel) confirmLabel.textContent = "SAVE TRIP";

    this.updateEndTripPreview();
    modal.style.display = "flex";
  },

  updateEndTripPreview() {
    if (!this.state.activeTrip) return;
    const trip = this.state.activeTrip;

    const coinsInput = document.getElementById("tripEndingCoins");
    const cashInput = document.getElementById("tripEndingCash");

    const endCoins = this.readRequiredNumber(coinsInput);
    const endCash = this.readRequiredNumber(cashInput);

    const coinDelta = endCoins === null ? null : endCoins - trip.startingCoins;
    const cashDelta = endCash === null ? null : endCash - trip.startingCash;

    const coinDeltaEl = document.getElementById("endModalCoinDelta");
    const cashDeltaEl = document.getElementById("endModalCashDelta");

    if (coinDeltaEl) {
      coinDeltaEl.textContent = coinDelta === null ? "—" : (coinDelta >= 0 ? `+${coinDelta}` : `${coinDelta}`) + " Coins";
      coinDeltaEl.className = `preview-delta ${coinDelta === null || coinDelta >= 0 ? "positive" : "negative"}`;
    }

    if (cashDeltaEl) {
      cashDeltaEl.textContent = cashDelta === null ? "—" : (cashDelta >= 0 ? `+₱${cashDelta.toLocaleString()}` : `-₱${Math.abs(cashDelta).toLocaleString()}`);
      cashDeltaEl.className = `preview-delta ${cashDelta === null || cashDelta >= 0 ? "positive" : "negative"}`;
    }

    const totalExpenses = (trip.staff || []).reduce((sum, item) => sum + item.payment, 0);
    let treatmentComplete = true;
    const unreflectedExpenses = (trip.staff || []).reduce((sum, item) => {
      const choice = document.querySelector(`input[name="staffTreatment_${item.type}"]:checked`)?.value;
      if (!choice) treatmentComplete = false;
      return sum + (choice === "no" ? item.payment : 0);
    }, 0);
    const adjustedNet = cashDelta === null || !treatmentComplete ? null : cashDelta - unreflectedExpenses;
    const expenseEl = document.getElementById("endModalStaffExpenses");
    const adjustedEl = document.getElementById("endModalAdjustedNet");
    if (expenseEl) expenseEl.textContent = `−₱${totalExpenses.toLocaleString()}`;
    if (adjustedEl) adjustedEl.textContent = adjustedNet === null ? "Choose payment treatment" : this.formatSignedCurrency(adjustedNet);

    const expEnd = this.readOptionalNumber(document.getElementById("tripEndingExp"));
    const reputationEnd = this.readOptionalNumber(document.getElementById("tripEndingReputation"));
    this.updateOptionalDelta("endModalExp", trip.startingExp, expEnd);
    this.updateOptionalDelta("endModalReputation", trip.startingReputation, reputationEnd);
  },

  updateOptionalDelta(prefix, start, end) {
    const row = document.getElementById(`${prefix}Row`);
    const value = document.getElementById(`${prefix}Delta`);
    if (row) row.hidden = start === null;
    if (value && start !== null) value.textContent = end === null ? "—" : this.formatSignedNumber(end - start);
  },

  confirmEndTrip() {
    if (!this.state.activeTrip) return;
    const trip = this.state.activeTrip;

    const coinsInput = document.getElementById("tripEndingCoins");
    const cashInput = document.getElementById("tripEndingCash");

    const endingCoins = this.readRequiredNumber(coinsInput);
    const endingCash = this.readRequiredNumber(cashInput);
    if (endingCoins === null || endingCash === null) {
      this.showToast("Ending wallet is incomplete.", "error", 6500);
      (endingCash === null ? cashInput : coinsInput)?.focus();
      return;
    }

    const endingExp = trip.startingExp === null ? null : this.readRequiredNumber(document.getElementById("tripEndingExp"));
    const endingReputation = trip.startingReputation === null ? null : this.readRequiredNumber(document.getElementById("tripEndingReputation"));
    if (trip.startingExp !== null && endingExp === null) {
      this.showToast("Enter ending EXP or go back and correct the trip setup.", "error", 6500);
      return;
    }
    if (trip.startingReputation !== null && endingReputation === null) {
      this.showToast("Enter ending Reputation or go back and correct the trip setup.", "error", 6500);
      return;
    }

    const staff = (trip.staff || []).map(item => {
      const choice = document.querySelector(`input[name="staffTreatment_${item.type}"]:checked`)?.value;
      return { ...item, alreadyDeducted: choice === "yes", treatmentSelected: Boolean(choice) };
    });
    if (staff.some(item => !item.treatmentSelected)) {
      this.showToast("Choose how each staff payment should be treated.", "error", 6500);
      return;
    }

    const warnings = [];
    if (endingCash === 0 && trip.startingCash >= 1000) warnings.push(`Ending Cash is ₱0, recording a ₱${trip.startingCash.toLocaleString()} decrease.`);
    if (endingCoins === 0 && trip.startingCoins >= 100) warnings.push(`Ending Coins are 0, recording a ${trip.startingCoins.toLocaleString()} decrease.`);
    if (warnings.length && !this.endTripWarningAcknowledged) {
      const warning = document.getElementById("endTripWarning");
      if (warning) {
        warning.textContent = `${warnings.join(" ")} Is this correct?`;
        warning.hidden = false;
      }
      const confirmLabel = document.getElementById("btnConfirmEndTripLabel");
      if (confirmLabel) confirmLabel.textContent = "YES, SAVE";
      this.endTripWarningAcknowledged = true;
      return;
    }

    const endedAt = Date.now();
    const durationMs = Math.max(1000, endedAt - trip.startedAt);
    const stopLogs = [...(trip.stopLogs || [])];
    if (trip.tripType === "custom" && !stopLogs.some(item => item.name === trip.destinationStop)) {
      const destination = this.getTripRouteStations(trip).find(item => item.name === trip.destinationStop);
      stopLogs.push({
        name: trip.destinationStop,
        label: destination?.label || trip.destination,
        code: destination?.code || "",
        reachedAt: endedAt,
        passengerLoad: trip.currentPassengerLoad
      });
    }

    const completedTrip = {
      id: trip.id,
      vehicleId: trip.vehicleId,
      vehicleName: trip.vehicleName,
      vehicleCapacity: trip.vehicleCapacity,
      routeId: trip.routeId,
      direction: trip.direction,
      origin: trip.origin,
      destination: trip.destination,
      originStop: trip.originStop,
      destinationStop: trip.destinationStop,
      tripType: trip.tripType,
      basePassengerLoad: trip.basePassengerLoad,
      sabitCount: trip.sabitCount,
      passengerLoad: trip.passengerLoad,
      currentPassengerLoad: trip.currentPassengerLoad,
      endingPassengerLoad: trip.currentPassengerLoad,
      stopLogs,
      startingCoins: trip.startingCoins,
      endingCoins,
      coinDelta: endingCoins - trip.startingCoins,
      startingCash: trip.startingCash,
      endingCash,
      walletChange: endingCash - trip.startingCash,
      cashDelta: endingCash - trip.startingCash,
      startingExp: trip.startingExp,
      endingExp,
      expDelta: trip.startingExp === null ? null : endingExp - trip.startingExp,
      startingReputation: trip.startingReputation,
      endingReputation,
      reputationDelta: trip.startingReputation === null ? null : endingReputation - trip.startingReputation,
      staff: staff.map(({ treatmentSelected, ...item }) => item),
      startedAt: trip.startedAt,
      endedAt,
      durationMs,
      status: "completed"
    };

    const normalizedTrip = window.TripsStorage.normalizeTrip(completedTrip);
    this.state.trips.unshift(normalizedTrip);

    // Update wallet convenience: Ending wallet becomes suggested starting wallet for next trip!
    const previousWallet = structuredClone(this.state.currentWallet);
    const previousPlayerStats = structuredClone(this.state.playerStats);
    this.state.currentWallet = { coins: endingCoins, cash: endingCash };
    this.state.playerStats = {
      cash: endingCash,
      coins: endingCoins,
      exp: endingExp ?? this.state.playerStats.exp,
      reputation: endingReputation ?? this.state.playerStats.reputation,
      updatedAt: endedAt,
      source: "trip"
    };
    this.state.activeTrip = null;

    if (this.activeTimerInterval) clearInterval(this.activeTimerInterval);

    if (!this.saveState()) {
      this.state.trips = this.state.trips.filter(item => item.id !== normalizedTrip.id);
      this.state.activeTrip = trip;
      this.state.currentWallet = previousWallet;
      this.state.playerStats = previousPlayerStats;
      return;
    }

    // Close End Trip Modal
    const endModal = document.getElementById("endTripModal");
    if (endModal) endModal.style.display = "none";

    // Show Trip Complete Result Card
    this.showTripResultModal(normalizedTrip);
    this.resetStartTripInputs();
    this.renderAll();
    this.getTransitBoard()?.renderActiveDriveContext();
    this.showToast("Trip saved.", "success");
  },

  resetStartTripInputs() {
    ["tripStartCash", "tripStartCoins", "tripStartExp", "tripStartReputation"].forEach(id => {
      const input = document.getElementById(id);
      if (input) input.value = "";
    });
    ["tripHasConductor", "tripHasBarker"].forEach(id => {
      const input = document.getElementById(id);
      if (input) input.checked = false;
    });
    ["tripConductorPayment", "tripBarkerPayment", "tripConductorNote", "tripBarkerNote"].forEach(id => {
      const input = document.getElementById(id);
      if (input) input.value = "";
    });
    this.setSabitCount(0);
    this.setCustomPassengerCount(this.getSelectedJeep().capacity);
    this.updateStaffForm();
  },

  showTripResultModal(trip) {
    const modal = document.getElementById("tripResultModal");
    if (!modal) return;

    const serial = String(trip.id ?? Date.now()).replace(/\D/g, "").slice(-5).padStart(5, "0");
    document.getElementById("resModalTicketSerial").textContent = `TRIP #${serial}`;
    document.getElementById("resModalRoute").textContent = `${trip.origin} ➔ ${trip.destination}`;
    document.getElementById("resModalDuration").textContent = this.formatDuration(trip.durationMs);

    document.getElementById("resModalCashProgression").textContent = `₱${trip.startingCash.toLocaleString()} → ₱${trip.endingCash.toLocaleString()}`;
    const cashBadge = document.getElementById("resModalCashDelta");
    cashBadge.textContent = `${this.formatSignedCurrency(trip.cashDelta)} Wallet`;
    cashBadge.className = `res-delta-badge ${trip.cashDelta >= 0 ? "positive" : "negative"}`;

    const coinSign = trip.coinDelta >= 0 ? "+" : "";
    document.getElementById("resModalCoinProgression").textContent = `${trip.startingCoins} → ${trip.endingCoins}`;
    const coinBadge = document.getElementById("resModalCoinDelta");
    coinBadge.textContent = `${coinSign}${trip.coinDelta} Coins`;
    coinBadge.className = `res-delta-badge ${trip.coinDelta >= 0 ? "positive" : "negative"}`;

    const operationSummary = trip.tripType === "full" && trip.passengerLoad !== null
      ? ` · Load ${trip.passengerLoad}${trip.sabitCount ? ` (${trip.sabitCount} sabit)` : ""}`
      : trip.tripType === "custom" ? ` · ${trip.passengerLoad ?? 0} → ${trip.endingPassengerLoad ?? 0} passengers · ${trip.stopLogs?.length || 0} stop${trip.stopLogs?.length === 1 ? "" : "s"}` : "";
    document.getElementById("resModalJeepInfo").textContent = `${trip.vehicleName} · Capacity ${trip.vehicleCapacity}${operationSummary}`;

    const staffRow = document.getElementById("resModalStaffRow");
    const staffText = document.getElementById("resModalStaff");
    if (staffRow) staffRow.hidden = !trip.staff?.length;
    if (staffText && trip.staff?.length) {
      staffText.textContent = trip.staff.map(item => `${item.type} −₱${item.payment.toLocaleString()}`).join(" · ");
    }
    const adjustedNet = document.getElementById("resModalAdjustedNet");
    if (adjustedNet) adjustedNet.textContent = this.formatSignedCurrency(trip.adjustedNet || 0);
    this.renderOptionalResult("Exp", trip.expDelta);
    this.renderOptionalResult("Reputation", trip.reputationDelta);

    modal.style.display = "flex";
  },

  renderOptionalResult(name, delta) {
    const row = document.getElementById(`resModal${name}ResultRow`);
    const value = document.getElementById(`resModal${name}Result`);
    if (row) row.hidden = delta === null || delta === undefined;
    if (value && delta !== null && delta !== undefined) value.textContent = this.formatSignedNumber(delta);
  },

  closeTripResultModal() {
    const modal = document.getElementById("tripResultModal");
    if (modal) modal.style.display = "none";
  },

  promptCancelTrip() {
    const trip = this.state.activeTrip;
    if (!trip) return;
    const summary = document.getElementById("cancelTripSummary");
    if (summary) summary.innerHTML = `<strong>${trip.origin} → ${trip.destination}</strong><span>Started ${this.formatTime(trip.startedAt)} · Elapsed ${this.formatDuration(Date.now() - trip.startedAt)}</span>`;
    const modal = document.getElementById("cancelTripConfirmModal");
    if (modal) modal.style.display = "flex";
  },

  confirmCancelTrip() {
    const cancelledTrip = this.state.activeTrip;
    this.state.activeTrip = null;
    if (this.activeTimerInterval) clearInterval(this.activeTimerInterval);
    if (!this.saveState()) {
      this.state.activeTrip = cancelledTrip;
      this.startActiveTimer();
      return;
    }

    const modal = document.getElementById("cancelTripConfirmModal");
    if (modal) modal.style.display = "none";

    this.sabitCount = 0;
    this.customPassengerCount = this.getSelectedJeep().capacity;
    this.renderAll();
    this.getTransitBoard()?.renderActiveDriveContext();
    this.showToast("Active trip cancelled. It was not added to your history.", "info");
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
    document.getElementById("editStartExpInput").value = trip.startingExp ?? "";
    document.getElementById("editEndExpInput").value = trip.endingExp ?? "";
    document.getElementById("editStartReputationInput").value = trip.startingReputation ?? "";
    document.getElementById("editEndReputationInput").value = trip.endingReputation ?? "";
    const conductor = trip.staff?.find(item => item.type === "conductor");
    const barker = trip.staff?.find(item => item.type === "barker");
    document.getElementById("editConductorPayment").value = conductor?.payment ?? "";
    document.getElementById("editConductorDeducted").checked = conductor?.alreadyDeducted === true;
    document.getElementById("editBarkerPayment").value = barker?.payment ?? "";
    document.getElementById("editBarkerDeducted").checked = barker?.alreadyDeducted === true;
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
    const startCoins = this.readRequiredNumber(document.getElementById("editStartCoinsInput"));
    const endCoins = this.readRequiredNumber(document.getElementById("editEndCoinsInput"));
    const startCash = this.readRequiredNumber(document.getElementById("editStartCashInput"));
    const endCash = this.readRequiredNumber(document.getElementById("editEndCashInput"));
    if ([startCoins, endCoins, startCash, endCash].some(value => value === null)) {
      this.showToast("Cash and Coins are required when correcting a trip.", "error", 6500);
      return;
    }
    const startExp = this.readOptionalNumber(document.getElementById("editStartExpInput"));
    const endExp = this.readOptionalNumber(document.getElementById("editEndExpInput"));
    const startReputation = this.readOptionalNumber(document.getElementById("editStartReputationInput"));
    const endReputation = this.readOptionalNumber(document.getElementById("editEndReputationInput"));
    if ((startExp === null) !== (endExp === null) || (startReputation === null) !== (endReputation === null)) {
      this.showToast("Enter both starting and ending values for optional stats, or leave both blank.", "error", 6500);
      return;
    }
    const jeepId = document.getElementById("editJeepSelect").value;
    const jeep = this.JEEPS.find(j => j.id === jeepId) || this.JEEPS[0];

    const previousTrip = structuredClone(trip);
    const previousPlayerStats = structuredClone(this.state.playerStats);
    const previousWallet = structuredClone(this.state.currentWallet);
    trip.origin = origin || trip.origin;
    trip.destination = destination || trip.destination;
    trip.startingCoins = startCoins;
    trip.endingCoins = endCoins;
    trip.coinDelta = endCoins - startCoins;
    trip.startingCash = startCash;
    trip.endingCash = endCash;
    trip.cashDelta = endCash - startCash;
    trip.walletChange = trip.cashDelta;
    trip.startingExp = startExp;
    trip.endingExp = endExp;
    trip.expDelta = startExp === null ? null : endExp - startExp;
    trip.startingReputation = startReputation;
    trip.endingReputation = endReputation;
    trip.reputationDelta = startReputation === null ? null : endReputation - startReputation;
    const existingConductor = trip.staff?.find(item => item.type === "conductor") || {};
    const existingBarker = trip.staff?.find(item => item.type === "barker") || {};
    const conductorPayment = this.readOptionalNumber(document.getElementById("editConductorPayment"));
    const barkerPayment = this.readOptionalNumber(document.getElementById("editBarkerPayment"));
    trip.staff = [];
    if (conductorPayment !== null) trip.staff.push({ type: "conductor", payment: conductorPayment, basis: existingConductor.basis || "custom", note: existingConductor.note || "", alreadyDeducted: document.getElementById("editConductorDeducted").checked });
    if (barkerPayment !== null) trip.staff.push({ type: "barker", payment: barkerPayment, basis: existingBarker.basis || "custom", note: existingBarker.note || "", alreadyDeducted: document.getElementById("editBarkerDeducted").checked });
    trip.vehicleId = jeep.id;
    trip.vehicleName = jeep.name;
    trip.vehicleCapacity = jeep.capacity;
    if (trip.tripType === "full") {
      trip.basePassengerLoad = jeep.capacity;
      trip.passengerLoad = jeep.capacity + (trip.sabitCount || 0);
      trip.currentPassengerLoad = trip.passengerLoad;
      trip.endingPassengerLoad = trip.passengerLoad;
    } else if (trip.tripType === "custom") {
      trip.passengerLoad = Math.min(jeep.capacity, trip.passengerLoad ?? jeep.capacity);
      trip.currentPassengerLoad = Math.min(jeep.capacity, trip.currentPassengerLoad ?? trip.endingPassengerLoad ?? trip.passengerLoad);
      trip.endingPassengerLoad = trip.currentPassengerLoad;
      trip.stopLogs = (trip.stopLogs || []).map(stop => ({
        ...stop,
        passengerLoad: stop.passengerLoad === null || stop.passengerLoad === undefined ? null : Math.min(jeep.capacity, stop.passengerLoad)
      }));
    }

    Object.assign(trip, window.TripsStorage.normalizeTrip(trip));
    if (this.state.trips[0]?.id === trip.id && this.state.playerStats.source === "trip") {
      this.state.playerStats = {
        cash: trip.endingCash,
        coins: trip.endingCoins,
        exp: trip.endingExp ?? this.state.playerStats.exp,
        reputation: trip.endingReputation ?? this.state.playerStats.reputation,
        updatedAt: trip.endedAt,
        source: "trip"
      };
      this.state.currentWallet = { cash: trip.endingCash, coins: trip.endingCoins };
    }
    if (!this.saveState()) {
      Object.assign(trip, previousTrip);
      this.state.playerStats = previousPlayerStats;
      this.state.currentWallet = previousWallet;
      return;
    }
    this.closeEditTripModal();
    this.renderAll();
    this.showToast("Trip updated.", "success");
  },

  // Delete Trip
  promptDeleteTrip(tripId) {
    const modal = document.getElementById("deleteTripConfirmModal");
    if (!modal) return;
    modal.dataset.tripId = tripId;
    const trip = this.state.trips.find(item => item.id === tripId);
    const summary = document.getElementById("deleteTripSummary");
    if (summary && trip) summary.innerHTML = `<strong>${trip.origin} → ${trip.destination}</strong><span>${this.formatTime(trip.startedAt)} · ${this.formatDuration(trip.durationMs)}</span>`;
    modal.style.display = "flex";
  },

  confirmDeleteTrip() {
    const modal = document.getElementById("deleteTripConfirmModal");
    if (!modal) return;
    const tripId = modal.dataset.tripId;
    const previousTrips = this.state.trips;
    const previousPlayerStats = structuredClone(this.state.playerStats);
    const previousWallet = structuredClone(this.state.currentWallet);
    this.state.trips = this.state.trips.filter(t => t.id !== tripId);
    this.reconcilePlayerStatsAfterHistoryChange();
    if (!this.saveState()) {
      this.state.trips = previousTrips;
      this.state.playerStats = previousPlayerStats;
      this.state.currentWallet = previousWallet;
      return;
    }
    modal.style.display = "none";
    this.renderAll();
    this.showToast("Trip deleted. Overview recalculated.", "success");
  },

  reconcilePlayerStatsAfterHistoryChange() {
    if (this.state.playerStats?.source !== "trip") return;
    const sorted = [...this.state.trips].sort((a, b) => b.endedAt - a.endedAt);
    const latest = sorted[0];
    const latestExp = sorted.find(trip => trip.endingExp !== null && trip.endingExp !== undefined);
    const latestReputation = sorted.find(trip => trip.endingReputation !== null && trip.endingReputation !== undefined);
    this.state.playerStats = latest ? {
      cash: latest.endingCash,
      coins: latest.endingCoins,
      exp: latestExp?.endingExp ?? null,
      reputation: latestReputation?.endingReputation ?? null,
      updatedAt: latest.endedAt,
      source: "trip"
    } : { cash: null, coins: null, exp: null, reputation: null, updatedAt: null, source: null };
    this.state.currentWallet = { cash: this.state.playerStats.cash, coins: this.state.playerStats.coins };
  },

  // Export / Import
  exportTripData(filenamePrefix = "pamasahe-backup") {
    const tb = this.getTransitBoard();
    const exportObj = window.TripsStorage.createBackup(this.state, {
      fareGuide: tb ? { lineKey: tb.activeLineKey, isReverse: tb.isReverse, fareMode: tb.fareMode, passengerCount: tb.passengerCount } : {}
    });
    exportObj.selectedVehicle = this.getSelectedJeep();

    const dateStr = new Date().toISOString().split("T")[0];
    const filename = `${filenamePrefix}-${dateStr}.json`;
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
    this.showToast("Backup created.", "success");
    return exportObj;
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
    const status = document.getElementById("importStatusMessage");
    if (status) status.textContent = "";
    const preview = document.getElementById("importPreviewPanel");
    const actions = document.getElementById("importActionButtons");
    if (preview) preview.hidden = true;
    if (actions) actions.hidden = true;
    this.pendingImport = null;
    this.replaceImportArmed = false;
    const replaceLabel = document.querySelector("#btnRunReplaceImport span");
    if (replaceLabel) replaceLabel.textContent = "REPLACE ALL";
  },

  prepareFileImport(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = window.TripsStorage.parseBackup(e.target.result, file.name);
      const status = document.getElementById("importStatusMessage");
      if (!result.ok) {
        this.pendingImport = null;
        if (status) status.textContent = result.error;
        this.showToast(result.error, "error", 7000);
        document.getElementById("importPreviewPanel").hidden = true;
        document.getElementById("importActionButtons").hidden = true;
        return;
      }
      this.pendingImport = result;
      document.getElementById("importPreviewFile").textContent = result.filename;
      document.getElementById("importPreviewDate").textContent = result.exportedAt ? new Date(result.exportedAt).toLocaleString() : "Date unavailable";
      const parts = [`${result.state.trips.length} Trips`, "1 Selected Jeep"];
      if (result.state.playerStats) parts.push("Player Stats");
      if (result.state.activeTrip) parts.push("1 Active Trip");
      document.getElementById("importPreviewContents").textContent = parts.join(" · ");
      document.getElementById("importPreviewVersion").textContent = `v${result.sourceVersion} → v${result.currentVersion}`;
      document.getElementById("importPreviewWarning").textContent = result.invalidRecords.length
        ? `${result.invalidRecords.length} invalid record(s) cannot be restored.`
        : result.sourceVersion < result.currentVersion ? "Pamasahe can migrate this backup." : "Backup is compatible.";
      document.getElementById("importPreviewPanel").hidden = false;
      document.getElementById("importActionButtons").hidden = false;
      if (status) status.textContent = "Review the backup, then choose Merge or Replace.";
    };
    reader.onerror = () => this.showToast("That backup file could not be read.", "error", 7000);
    reader.readAsText(file);
  },

  applyPendingImport(mode) {
    if (!this.pendingImport) {
      this.showToast("Choose a valid Pamasahe backup first.", "error");
      return;
    }
    if (mode === "replace" && !this.replaceImportArmed) {
      this.replaceImportArmed = true;
      const status = document.getElementById("importStatusMessage");
      if (status) status.textContent = "Replace will overwrite current trip/stat data. A safety backup will download first. Press REPLACE again to confirm.";
      document.querySelector("#btnRunReplaceImport span").textContent = "CONFIRM REPLACE";
      return;
    }
    const previousState = structuredClone(this.state);
    if (mode === "replace") this.exportTripData("pamasahe-safety-backup");
    const restored = window.TripsStorage.restore(this.state, this.pendingImport.state, mode);
    this.state = { ...this.state, ...restored };
    if (!this.JEEPS.some(jeep => jeep.id === this.state.selectedVehicleId)) this.state.selectedVehicleId = this.JEEPS[0].id;
    if (!this.saveState()) {
      this.state = previousState;
      return;
    }
    const farePreferences = this.pendingImport.preferences?.fareGuide;
    const tb = this.getTransitBoard();
    if (tb && farePreferences) {
      if (farePreferences.lineKey && tb.lines[farePreferences.lineKey]) tb.activeLineKey = farePreferences.lineKey;
      if (typeof farePreferences.isReverse === "boolean") tb.isReverse = farePreferences.isReverse;
      if (["all", "from-stop", "quick"].includes(farePreferences.fareMode)) tb.fareMode = farePreferences.fareMode;
      if (Number.isInteger(farePreferences.passengerCount)) tb.passengerCount = Math.min(5, Math.max(1, farePreferences.passengerCount));
      tb.ensureValidStops(true);
      tb.render();
      tb.saveState();
    }
    this.closeExportImportModal();
    if (this.activeTimerInterval) clearInterval(this.activeTimerInterval);
    if (this.state.activeTrip) this.startActiveTimer();
    this.renderAll();
    this.showToast("Backup restored.", "success");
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
      const previousTrips = this.state.trips;
      const previousActive = this.state.activeTrip;
      const previousPlayerStats = structuredClone(this.state.playerStats);
      const previousWallet = structuredClone(this.state.currentWallet);
      this.state.trips = [];
      this.state.activeTrip = null;
      this.reconcilePlayerStatsAfterHistoryChange();
      if (this.activeTimerInterval) clearInterval(this.activeTimerInterval);
      if (!this.saveState()) {
        this.state.trips = previousTrips;
        this.state.activeTrip = previousActive;
        this.state.playerStats = previousPlayerStats;
        this.state.currentWallet = previousWallet;
        if (previousActive) this.startActiveTimer();
        return;
      }
      this.dataLoadIssue = null;
      this.closeClearHistoryModal();
      this.renderAll();
      this.getTransitBoard()?.renderActiveDriveContext();
      this.showToast("Trip history cleared.", "success");
    } else {
      this.showToast('Type "CLEAR" to confirm deletion.', "error");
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
    let totalStaffExpenses = 0;
    let conductorExpenses = 0;
    let barkerExpenses = 0;
    let adjustedNet = 0;
    let expChange = 0;
    let reputationChange = 0;
    let expRecords = 0;
    let reputationRecords = 0;
    let totalDurationMs = 0;
    const customStopCounts = new Map();

    trips.forEach(t => {
      totalCash += (t.walletChange ?? t.cashDelta ?? 0);
      netCoins += (t.coinDelta || 0);
      totalStaffExpenses += (t.staffExpenses || 0);
      adjustedNet += (t.adjustedNet ?? t.cashDelta ?? 0);
      (t.staff || []).forEach(item => {
        if (item.type === "conductor") conductorExpenses += item.payment || 0;
        if (item.type === "barker") barkerExpenses += item.payment || 0;
      });
      if (t.expDelta !== null && t.expDelta !== undefined) { expChange += t.expDelta; expRecords += 1; }
      if (t.reputationDelta !== null && t.reputationDelta !== undefined) { reputationChange += t.reputationDelta; reputationRecords += 1; }
      totalDurationMs += (t.durationMs || 0);
      if (t.tripType === "custom") {
        (t.stopLogs || []).forEach(stop => {
          const current = customStopCounts.get(stop.name) || { name: stop.label || stop.name, count: 0 };
          current.count += 1;
          customStopCounts.set(stop.name, current);
        });
      }
    });

    const avgCash = totalTrips > 0 ? Math.round(totalCash / totalTrips) : 0;
    const avgDurationMs = totalTrips > 0 ? Math.round(totalDurationMs / totalTrips) : 0;

    // Cash per hour = (totalCash / totalDrivingHours)
    const totalDrivingHours = totalDurationMs / (3600 * 1000);
    const cashPerHour = totalDrivingHours > 0.05 ? Math.round(totalCash / totalDrivingHours) : (totalTrips > 0 ? avgCash * 4 : 0);
    const topCustomStop = [...customStopCounts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))[0] || null;

    return {
      totalTrips,
      totalCash,
      netCoins,
      totalStaffExpenses,
      conductorExpenses,
      barkerExpenses,
      adjustedNet,
      expChange: expRecords ? expChange : null,
      reputationChange: reputationRecords ? reputationChange : null,
      totalDurationMs,
      avgCash,
      avgDurationMs,
      cashPerHour,
      topCustomStop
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

  formatSignedCurrency(value) {
    const number = Number(value) || 0;
    return `${number >= 0 ? "+" : "−"}₱${Math.abs(number).toLocaleString()}`;
  },

  formatSignedNumber(value) {
    const number = Number(value) || 0;
    return `${number >= 0 ? "+" : "−"}${Math.abs(number).toLocaleString()}`;
  },

  openUpdateStatsModal() {
    const stats = this.state.playerStats || {};
    document.getElementById("manualStatsCash").value = stats.cash ?? "";
    document.getElementById("manualStatsCoins").value = stats.coins ?? "";
    document.getElementById("manualStatsExp").value = stats.exp ?? "";
    document.getElementById("manualStatsReputation").value = stats.reputation ?? "";
    document.getElementById("updateStatsModal").style.display = "flex";
  },

  closeUpdateStatsModal() {
    const modal = document.getElementById("updateStatsModal");
    if (modal) modal.style.display = "none";
  },

  saveCurrentStats() {
    const current = this.state.playerStats || {};
    const fields = {
      cash: this.readOptionalNumber(document.getElementById("manualStatsCash")),
      coins: this.readOptionalNumber(document.getElementById("manualStatsCoins")),
      exp: this.readOptionalNumber(document.getElementById("manualStatsExp")),
      reputation: this.readOptionalNumber(document.getElementById("manualStatsReputation"))
    };
    const next = { ...current };
    let changed = false;
    Object.entries(fields).forEach(([key, value]) => {
      if (value !== null && value !== current[key]) {
        next[key] = value;
        changed = true;
      }
    });
    if (!changed) {
      this.showToast("Nothing was changed.", "info");
      return;
    }
    const previous = structuredClone(this.state.playerStats);
    const previousWallet = structuredClone(this.state.currentWallet);
    next.updatedAt = Date.now();
    next.source = "manual";
    this.state.playerStats = next;
    this.state.currentWallet = { cash: next.cash, coins: next.coins };
    if (!this.saveState()) {
      this.state.playerStats = previous;
      this.state.currentWallet = previousWallet;
      return;
    }
    this.closeUpdateStatsModal();
    this.renderAll();
    this.showToast("Current stats updated.", "success");
  },

  renderPlayerOverview() {
    const stats = this.state.playerStats || {};
    const values = {
      overviewCurrentCash: stats.cash === null ? "—" : `₱${stats.cash.toLocaleString()}`,
      overviewCurrentCoins: stats.coins === null ? "—" : stats.coins.toLocaleString(),
      overviewCurrentExp: stats.exp === null ? "—" : stats.exp.toLocaleString(),
      overviewCurrentReputation: stats.reputation === null ? "—" : stats.reputation.toLocaleString()
    };
    Object.entries(values).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element) element.textContent = value;
    });
    const updated = document.getElementById("playerStatsUpdatedAt");
    if (updated) updated.textContent = stats.updatedAt ? `Latest recorded values · Last updated ${this.formatTime(stats.updatedAt)}` : "No player stats recorded yet";
    const hint = document.getElementById("playerStatsEmptyHint");
    if (hint) hint.hidden = stats.exp !== null && stats.reputation !== null;
  },

  renderDataRecovery() {
    const banner = document.getElementById("tripDataRecovery");
    if (banner) banner.hidden = !this.dataLoadIssue;
  },

  tryTripRecovery() {
    const recovered = window.TripsStorage?.recover();
    if (!recovered?.ok) {
      this.showToast(recovered?.error || "The damaged local data could not be recovered automatically.", "error", 8000);
      return;
    }
    this.state = { ...this.state, ...recovered.state };
    if (!this.saveState()) return;
    this.dataLoadIssue = null;
    this.renderAll();
    this.showToast("Trip data recovered.", "success");
  },

  // Main UI Renders
  renderAll() {
    this.renderJeepDisplay();
    this.renderPlayerOverview();
    this.renderDataRecovery();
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
        const loadSummary = trip.tripType === "full" && trip.passengerLoad !== null
          ? ` · P2P load ${trip.passengerLoad}${trip.sabitCount ? ` incl. ${trip.sabitCount} sabit` : ""}`
          : trip.tripType === "custom" && trip.currentPassengerLoad !== null
            ? ` · ${trip.currentPassengerLoad}/${trip.vehicleCapacity} onboard`
            : "";
        document.getElementById("activeTripJeepDesc").textContent = `${trip.vehicleName} · Capacity ${trip.vehicleCapacity}${loadSummary}`;
        document.getElementById("activeTripStartWallet").textContent = `${trip.startingCoins} Coins • ₱${trip.startingCash.toLocaleString()} Cash`;
        const help = (trip.staff || []).map(item => item.type).join(" + ") || "No hired help";
        document.getElementById("activeTripStaff").textContent = help;
        this.renderActiveCustomStops();
      }
    } else {
      if (activePanel) activePanel.style.display = "none";
      const stopPanel = document.getElementById("activeCustomStopPanel");
      if (stopPanel) stopPanel.hidden = true;
      if (setupPanel) {
        setupPanel.style.display = "block";

        // Pre-fill starting wallet with current suggested values
        const coinsInput = document.getElementById("tripStartCoins");
        const cashInput = document.getElementById("tripStartCash");

        if (coinsInput && !coinsInput.value && this.state.playerStats.coins !== null) {
          coinsInput.value = this.state.playerStats.coins;
        }
        if (cashInput && !cashInput.value && this.state.playerStats.cash !== null) {
          cashInput.value = this.state.playerStats.cash;
        }
        const expInput = document.getElementById("tripStartExp");
        const reputationInput = document.getElementById("tripStartReputation");
        if (expInput && !expInput.value && this.state.playerStats.exp !== null) expInput.value = this.state.playerStats.exp;
        if (reputationInput && !reputationInput.value && this.state.playerStats.reputation !== null) reputationInput.value = this.state.playerStats.reputation;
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
      preview.textContent = "—";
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
    const elStaff = document.getElementById("metricStaffExpenses");
    const elStaffBreakdown = document.getElementById("metricStaffBreakdown");
    const elAdjustedNet = document.getElementById("metricAdjustedNet");
    const elExp = document.getElementById("metricExpChange");
    const elReputation = document.getElementById("metricReputationChange");
    const elTime = document.getElementById("metricDrivingTime");
    const elAvgTime = document.getElementById("metricAvgDrivingTime");
    const elAvgTimeSub = document.getElementById("metricAvgDrivingTimeSub");
    const elTopStop = document.getElementById("metricTopCustomStop");
    const elTopStopSub = document.getElementById("metricTopCustomStopSub");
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

    if (elStaff) elStaff.textContent = `₱${stats.totalStaffExpenses.toLocaleString()}`;
    if (elStaffBreakdown) elStaffBreakdown.textContent = `CONDUCTOR ₱${stats.conductorExpenses.toLocaleString()} · BARKER ₱${stats.barkerExpenses.toLocaleString()}`;
    if (elAdjustedNet) {
      elAdjustedNet.textContent = this.formatSignedCurrency(stats.adjustedNet);
      elAdjustedNet.className = `metric-value ${stats.adjustedNet >= 0 ? "positive" : "negative"}`;
    }
    if (elExp) elExp.textContent = stats.expChange === null ? "—" : this.formatSignedNumber(stats.expChange);
    if (elReputation) elReputation.textContent = stats.reputationChange === null ? "—" : this.formatSignedNumber(stats.reputationChange);

    if (elTime) {
      elTime.textContent = this.formatDuration(stats.totalDurationMs);
    }
    if (elAvgTime) elAvgTime.textContent = this.formatDuration(stats.avgDurationMs);
    if (elAvgTimeSub) elAvgTimeSub.textContent = stats.totalTrips ? `BASED ON ${stats.totalTrips} COMPLETED TRIP${stats.totalTrips === 1 ? "" : "S"}` : "NO COMPLETED TRIPS YET";
    if (elTopStop) elTopStop.textContent = stats.topCustomStop?.name || "—";
    if (elTopStopSub) elTopStopSub.textContent = stats.topCustomStop ? `${stats.topCustomStop.count} CUSTOM DROP-OFF${stats.topCustomStop.count === 1 ? "" : "S"}` : "CUSTOM TRIPS ONLY";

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
      const hasAnyTrips = this.state.trips.length > 0;
      listContainer.innerHTML = `
        <div class="empty-history-notice">
          <img class="empty-jeepney-motif" src="./icons/jeepney-line.svg" alt="" aria-hidden="true">
          <strong class="empty-title">${hasAnyTrips ? "NO TRIPS MATCH THESE FILTERS." : "NO BIYAHE RECORDED YET."}</strong>
          <span class="empty-kalsada-line">${hasAnyTrips ? "Try a wider history period." : "Your local route logbook is ready."}</span>
          <span class="empty-sub">${hasAnyTrips ? "Your saved trips are still here." : "Start your first trip to begin tracking driving history and observed player changes."}</span>
          ${hasAnyTrips ? '<button type="button" class="btn-trip-control" data-clear-history-filters>CLEAR FILTERS</button>' : '<button type="button" class="btn-trip-control" data-start-first-trip>START A TRIP</button>'}
        </div>
      `;
      listContainer.querySelector("[data-clear-history-filters]")?.addEventListener("click", () => {
        this.state.currentFilter = "all";
        document.querySelectorAll(".trip-filter-pill").forEach(pill => pill.classList.toggle("active", pill.dataset.filter === "all"));
        this.renderMetricsBoard();
        this.renderTripHistory();
      });
      listContainer.querySelector("[data-start-first-trip]")?.addEventListener("click", () => document.getElementById("startTripPanel")?.scrollIntoView({ behavior: "smooth" }));
      return;
    }

    trips.forEach((trip, index) => {
      const cashSign = trip.cashDelta >= 0 ? "+" : "";
      const coinSign = trip.coinDelta >= 0 ? "+" : "";
      const staffLines = (trip.staff || []).map(item => `<span>${item.type === "conductor" ? "Conductor" : "Barker"} −₱${item.payment.toLocaleString()}</span>`).join("");
      const optionalChanges = [
        trip.expDelta === null ? "" : `<span>EXP ${this.formatSignedNumber(trip.expDelta)}</span>`,
        trip.reputationDelta === null ? "" : `<span>REP ${this.formatSignedNumber(trip.reputationDelta)}</span>`
      ].join("");
      const operationInfo = trip.tripType === "full" && trip.passengerLoad !== null
        ? `FULL ROUTE · ${trip.passengerLoad} passenger${trip.passengerLoad === 1 ? "" : "s"}${trip.sabitCount ? ` · ${trip.sabitCount} sabit` : ""}`
        : trip.tripType === "custom"
          ? `CUSTOM · ${trip.passengerLoad ?? "—"} start → ${trip.endingPassengerLoad ?? "—"} end${trip.stopLogs?.length ? ` · ${trip.stopLogs.map(stop => stop.label || stop.name).join(" → ")}` : ""}`
          : "";

      const row = document.createElement("div");
      row.className = `trip-history-card${index === 0 ? " ticket-highlight" : ""}`;
      row.dataset.tripSerial = String(trip.id ?? index + 1).replace(/\D/g, "").slice(-4).padStart(4, "0");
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
          ${operationInfo ? `<div class="trip-operation-sub">${operationInfo}</div>` : ""}
        </div>

        <div class="trip-card-earnings-col">
          <div class="earning-cash ${trip.cashDelta >= 0 ? "positive" : "negative"}">
            Wallet ${cashSign}₱${trip.cashDelta.toLocaleString()}
          </div>
          <div class="earning-coins ${trip.coinDelta >= 0 ? "positive" : "negative"}">
            ${coinSign}${trip.coinDelta} Coins
          </div>
          ${staffLines ? `<div class="trip-staff-lines">${staffLines}</div>` : ""}
          <div class="earning-adjusted ${trip.adjustedNet >= 0 ? "positive" : "negative"}">Net ${this.formatSignedCurrency(trip.adjustedNet)}</div>
          ${optionalChanges ? `<div class="trip-optional-lines">${optionalChanges}</div>` : ""}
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

    document.querySelectorAll("[data-trip-type]").forEach(button => {
      button.addEventListener("click", () => this.setTripType(button.dataset.tripType));
    });
    document.getElementById("tripSabitCount")?.addEventListener("input", () => this.updateSabitFromControls());
    document.getElementById("tripSabitCount")?.addEventListener("change", () => this.updateSabitFromControls());
    document.getElementById("btnCustomPassengerMinus")?.addEventListener("click", () => this.adjustCustomPassengerCount(-1));
    document.getElementById("btnCustomPassengerPlus")?.addEventListener("click", () => this.adjustCustomPassengerCount(1));
    document.getElementById("btnActivePassengerMinus")?.addEventListener("click", () => this.adjustActiveCustomPassengers(-1));
    document.getElementById("btnActivePassengerPlus")?.addEventListener("click", () => this.adjustActiveCustomPassengers(1));
    document.getElementById("btnUndoCustomStop")?.addEventListener("click", () => this.undoLastCustomStop());
    ["tripHasConductor", "tripHasBarker", "tripConductorPayment", "tripBarkerPayment"].forEach(id => {
      document.getElementById(id)?.addEventListener("input", () => this.updateStaffForm());
      document.getElementById(id)?.addEventListener("change", () => this.updateStaffForm());
    });
    document.getElementById("tripOriginPicker")?.addEventListener("click", () => this.openTripStopPicker("origin"));
    document.getElementById("tripDestPicker")?.addEventListener("click", () => this.openTripStopPicker("destination"));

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

    ["tripEndingCoins", "tripEndingCash", "tripEndingExp", "tripEndingReputation"].forEach(id => {
      document.getElementById(id)?.addEventListener("input", () => {
        this.endTripWarningAcknowledged = false;
        const warning = document.getElementById("endTripWarning");
        if (warning) warning.hidden = true;
        const label = document.getElementById("btnConfirmEndTripLabel");
        if (label) label.textContent = "SAVE TRIP";
        this.updateEndTripPreview();
      });
    });

    document.getElementById("btnConfirmEndTrip")?.addEventListener("click", () => {
      this.confirmEndTrip();
    });
    document.getElementById("btnCloseEndTripModal")?.addEventListener("click", () => {
      const modal = document.getElementById("endTripModal");
      if (modal) modal.style.display = "none";
    });
    document.getElementById("btnGoBackEndTrip")?.addEventListener("click", () => {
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

    document.getElementById("btnOpenUpdateStats")?.addEventListener("click", () => this.openUpdateStatsModal());
    document.getElementById("btnCloseUpdateStats")?.addEventListener("click", () => this.closeUpdateStatsModal());
    document.getElementById("btnSaveCurrentStats")?.addEventListener("click", () => this.saveCurrentStats());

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

    document.getElementById("importFileInput")?.addEventListener("change", event => {
      const file = event.target.files?.[0];
      if (file) this.prepareFileImport(file);
    });
    document.getElementById("btnRunMergeImport")?.addEventListener("click", () => this.applyPendingImport("merge"));
    document.getElementById("btnRunReplaceImport")?.addEventListener("click", () => this.applyPendingImport("replace"));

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

    document.getElementById("btnTryTripRecovery")?.addEventListener("click", () => this.tryTripRecovery());
    document.getElementById("btnRecoveryImport")?.addEventListener("click", () => this.openExportImportModal());
    document.getElementById("btnResetTripData")?.addEventListener("click", () => this.openClearHistoryModal());
  }
};

// Global/CommonJS exports for integration and validation.
if (typeof window !== "undefined") window.TripsManager = TripsManager;
if (typeof module !== "undefined" && module.exports) module.exports = TripsManager;
