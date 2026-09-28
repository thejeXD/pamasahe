/**
 * CALCULATOR - Core Fare Logic, State Management, and Event Handling
 */

const STORAGE_KEY = "pamasahe_calculator_state_v1";
const RECENTS_KEY = "pamasahe_recent_fares_v1";
const FAVORITES_KEY = "pamasahe_favorite_routes_v1";

const Calculator = {
  state: {
    calcMode: "route", // 'route' | 'quick'
    routeId: "bulakan-malolos",
    origin: "San Jose",
    destination: "Matimbo",
    fareType: "regular", // 'regular' | 'discounted'
    passengers: 1,
    quickBaseFare: 14,
    currentFare: null,
    totalFare: 0
  },

  recents: [],
  favorites: [],

  init() {
    this.loadFavorites();
    this.loadRecents();
    this.loadState();

    this.renderQuickFareButtons();
    this.renderRouteDropdown();
    this.renderFavorites();
    this.updateCalculation();
    this.bindEvents();
  },

  // Load persisted state
  loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.routeId && FARE_DATA.getRoute(parsed.routeId)) {
          this.state.routeId = parsed.routeId;
        }
        if (parsed.fareType) this.state.fareType = parsed.fareType;
        if (parsed.passengers >= 1 && parsed.passengers <= 5) this.state.passengers = parsed.passengers;
        if (parsed.calcMode) this.state.calcMode = parsed.calcMode;
        if (parsed.quickBaseFare) this.state.quickBaseFare = parsed.quickBaseFare;

        // Verify origin and destination exist in route
        const origins = FARE_DATA.getOrigins(this.state.routeId);
        if (origins.includes(parsed.origin)) {
          this.state.origin = parsed.origin;
          const dests = FARE_DATA.getDestinations(this.state.routeId, this.state.origin);
          if (dests.includes(parsed.destination)) {
            this.state.destination = parsed.destination;
          } else {
            this.state.destination = dests[0] || "";
          }
        } else {
          this.state.origin = origins[0] || "";
          const dests = FARE_DATA.getDestinations(this.state.routeId, this.state.origin);
          this.state.destination = dests[0] || "";
        }
      }
    } catch (e) {
      console.warn("Failed to load state from localStorage:", e);
    }
  },

  saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        routeId: this.state.routeId,
        origin: this.state.origin,
        destination: this.state.destination,
        fareType: this.state.fareType,
        passengers: this.state.passengers,
        calcMode: this.state.calcMode,
        quickBaseFare: this.state.quickBaseFare
      }));
    } catch (e) {
      console.warn("Failed to save state:", e);
    }
  },

  loadRecents() {
    try {
      const data = localStorage.getItem(RECENTS_KEY);
      this.recents = data ? JSON.parse(data) : [];
    } catch (e) {
      this.recents = [];
    }
  },

  saveRecents() {
    try {
      localStorage.setItem(RECENTS_KEY, JSON.stringify(this.recents.slice(0, 10)));
    } catch (e) {
      console.warn("Failed to save recents:", e);
    }
  },

  loadFavorites() {
    try {
      const data = localStorage.getItem(FAVORITES_KEY);
      this.favorites = data ? JSON.parse(data) : [
        // Default popular routes
        { routeId: "bulakan-malolos", origin: "San Jose", destination: "Matimbo" },
        { routeId: "bulakan-malolos", origin: "San Jose", destination: "Sto. Rosario / San Juan" },
        { routeId: "malolos-bulakan", origin: "Sto. Rosario", destination: "Bagumbayan / San Jose" }
      ];
    } catch (e) {
      this.favorites = [];
    }
  },

  saveFavorites() {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(this.favorites));
    } catch (e) {
      console.warn("Failed to save favorites:", e);
    }
  },

  renderRouteDropdown() {
    const select = document.getElementById("routeSelect");
    if (!select) return;
    select.innerHTML = "";
    FARE_DATA.routes.forEach(route => {
      const opt = document.createElement("option");
      opt.value = route.id;
      opt.textContent = route.name;
      if (route.id === this.state.routeId) opt.selected = true;
      select.appendChild(opt);
    });
  },

  renderQuickFareButtons() {
    const container = document.getElementById("quickFareButtons");
    if (!container) return;
    container.innerHTML = "";
    const baseFares = FARE_DATA.getAllBaseFares(); // [12, 14, 16, 18, 20, 22, 24, 26]

    baseFares.forEach(fare => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `btn-quick-fare ${fare === this.state.quickBaseFare ? "active" : ""}`;
      btn.textContent = `₱${fare}`;
      btn.dataset.fare = fare;
      btn.addEventListener("click", () => {
        this.setQuickBaseFare(fare);
      });
      container.appendChild(btn);
    });
  },

  renderFavorites() {
    const container = document.getElementById("quickPinsContainer");
    if (!container) return;
    container.innerHTML = "";

    this.favorites.forEach((fav, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quick-pin-pill";
      btn.innerHTML = `<svg class="star-icon-svg" viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg> <span>${fav.origin} → ${fav.destination}</span>`;
      btn.addEventListener("click", () => {
        this.loadFavoriteTrip(fav);
      });
      container.appendChild(btn);
    });
  },

  loadFavoriteTrip(fav) {
    this.state.routeId = fav.routeId;
    this.state.origin = fav.origin;
    this.state.destination = fav.destination;
    this.state.calcMode = "route";
    this.renderRouteDropdown();
    this.updateCalculation();
    this.saveState();
    this.recordRecent();
  },

  isCurrentTripFavorite() {
    return this.favorites.some(f =>
      f.routeId === this.state.routeId &&
      f.origin === this.state.origin &&
      f.destination === this.state.destination
    );
  },

  toggleCurrentFavorite() {
    const isFav = this.isCurrentTripFavorite();
    if (isFav) {
      this.favorites = this.favorites.filter(f =>
        !(f.routeId === this.state.routeId &&
          f.origin === this.state.origin &&
          f.destination === this.state.destination)
      );
    } else {
      this.favorites.push({
        routeId: this.state.routeId,
        origin: this.state.origin,
        destination: this.state.destination
      });
    }
    this.saveFavorites();
    this.renderFavorites();
    this.updateFavoriteButton();
  },

  updateFavoriteButton() {
    const btn = document.getElementById("btnPinFav");
    if (!btn) return;
    const isFav = this.isCurrentTripFavorite();
    btn.classList.toggle("pinned", isFav);
    btn.innerHTML = isFav
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`
      : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`;
  },

  setRoute(routeId) {
    if (!FARE_DATA.getRoute(routeId)) return;
    this.state.routeId = routeId;
    const origins = FARE_DATA.getOrigins(routeId);

    // Keep origin if valid, otherwise pick first
    if (!origins.includes(this.state.origin)) {
      this.state.origin = origins[0] || "";
    }

    const dests = FARE_DATA.getDestinations(routeId, this.state.origin);
    if (!dests.includes(this.state.destination)) {
      this.state.destination = dests[0] || "";
    }

    this.renderRouteDropdown();
    this.updateCalculation();
    this.saveState();
  },

  swapRouteDirection() {
    const currentRoute = FARE_DATA.getRoute(this.state.routeId);
    if (!currentRoute || !currentRoute.reverseRouteId) return;

    const reverseId = currentRoute.reverseRouteId;
    const oldOrigin = this.state.origin;
    const oldDest = this.state.destination;

    this.state.routeId = reverseId;
    const newOrigins = FARE_DATA.getOrigins(reverseId);

    // Try to set new origin as old destination
    let candidateOrigin = newOrigins.find(o =>
      o.toLowerCase().trim() === oldDest.toLowerCase().trim() ||
      oldDest.toLowerCase().includes(o.toLowerCase()) ||
      o.toLowerCase().includes(oldDest.toLowerCase())
    );

    if (candidateOrigin) {
      this.state.origin = candidateOrigin;
    } else {
      this.state.origin = newOrigins[0] || "";
    }

    const newDests = FARE_DATA.getDestinations(reverseId, this.state.origin);
    let candidateDest = newDests.find(d =>
      d.toLowerCase().trim() === oldOrigin.toLowerCase().trim() ||
      oldOrigin.toLowerCase().includes(d.toLowerCase()) ||
      d.toLowerCase().includes(oldOrigin.toLowerCase())
    );

    if (candidateDest) {
      this.state.destination = candidateDest;
    } else {
      this.state.destination = newDests[0] || "";
    }

    this.renderRouteDropdown();
    this.updateCalculation();
    this.saveState();
    this.recordRecent();
  },

  swapStops() {
    // If the reversed stops exist in the current route, swap directly.
    const destsFromCurrentDest = FARE_DATA.getDestinations(this.state.routeId, this.state.destination);
    if (destsFromCurrentDest.includes(this.state.origin)) {
      const temp = this.state.origin;
      this.state.origin = this.state.destination;
      this.state.destination = temp;
      this.updateCalculation();
      this.saveState();
      this.recordRecent();
      return;
    }

    // Otherwise, reverse the whole route direction!
    this.swapRouteDirection();
  },

  setOrigin(origin) {
    this.state.origin = origin;
    const validDests = FARE_DATA.getDestinations(this.state.routeId, origin);

    // Keep destination if valid for new origin, else pick first valid
    if (!validDests.includes(this.state.destination)) {
      this.state.destination = validDests[0] || "";
    }

    this.updateCalculation();
    this.saveState();
    this.recordRecent();
  },

  setDestination(destination) {
    this.state.destination = destination;
    this.updateCalculation();
    this.saveState();
    this.recordRecent();
  },

  setFareType(type) {
    if (type !== "regular" && type !== "discounted") return;
    this.state.fareType = type;
    this.updateCalculation();
    this.saveState();
    this.recordRecent();
  },

  setPassengers(count) {
    count = parseInt(count, 10);
    if (count < 1 || count > 5) return;
    this.state.passengers = count;
    this.updateCalculation();
    this.saveState();
    this.recordRecent();
  },

  setQuickBaseFare(fare) {
    this.state.quickBaseFare = parseInt(fare, 10);
    this.updateQuickFareButtons();
    this.updateCalculation();
    this.saveState();
    this.recordRecent();
  },

  setCalcMode(mode) {
    this.state.calcMode = mode;
    const routeModeBtn = document.getElementById("modeBtnRoute");
    const quickModeBtn = document.getElementById("modeBtnQuick");
    const routeSection = document.getElementById("routeModeSection");
    const quickSection = document.getElementById("quickModeSection");

    if (mode === "quick") {
      routeModeBtn.classList.remove("active");
      quickModeBtn.classList.add("active");
      routeSection.style.display = "none";
      quickSection.style.display = "flex";
    } else {
      routeModeBtn.classList.add("active");
      quickModeBtn.classList.remove("active");
      routeSection.style.display = "flex";
      quickSection.style.display = "none";
    }

    this.updateCalculation();
    this.saveState();
  },

  updateQuickFareButtons() {
    const buttons = document.querySelectorAll(".btn-quick-fare");
    buttons.forEach(btn => {
      const fare = parseInt(btn.dataset.fare, 10);
      btn.classList.toggle("active", fare === this.state.quickBaseFare);
    });
  },

  updateCalculation() {
    let farePerPax = 0;
    let total = 0;
    let hasFare = false;

    if (this.state.calcMode === "quick") {
      farePerPax = this.state.quickBaseFare;
      total = farePerPax * this.state.passengers;
      hasFare = true;
    } else {
      const fare = FARE_DATA.getFare(this.state.routeId, this.state.origin, this.state.destination);
      if (fare) {
        farePerPax = this.state.fareType === "discounted" ? fare.discounted : fare.regular;
        total = farePerPax * this.state.passengers;
        hasFare = true;
      }
    }

    this.state.currentFare = farePerPax;
    this.state.totalFare = total;

    // Update DOM UI elements
    const originLabel = document.getElementById("originDisplay");
    const destLabel = document.getElementById("destDisplay");
    if (originLabel) originLabel.textContent = this.state.origin || "Select origin";
    if (destLabel) destLabel.textContent = this.state.destination || "Select destination";

    // Update Fare Type buttons
    const regBtn = document.getElementById("fareTypeRegular");
    const discBtn = document.getElementById("fareTypeDiscounted");
    if (regBtn && discBtn) {
      regBtn.classList.toggle("active", this.state.fareType === "regular");
      discBtn.classList.toggle("active", this.state.fareType === "discounted");
    }

    // Update Passenger keypad
    const paxBtns = document.querySelectorAll(".btn-pax");
    paxBtns.forEach(btn => {
      const count = parseInt(btn.dataset.count, 10);
      btn.classList.toggle("active", count === this.state.passengers);
    });

    // Update Total Display
    const totalAmount = document.getElementById("totalFareAmount");
    const totalCard = document.getElementById("totalFareCard");
    const breakdown = document.getElementById("totalFareBreakdown");

    const quickTotalAmount = document.getElementById("quickTotalFareAmount");
    const quickBreakdown = document.getElementById("quickTotalFareBreakdown");

    if (hasFare) {
      if (totalAmount) totalAmount.textContent = `₱${total}`;
      if (quickTotalAmount) quickTotalAmount.textContent = `₱${total}`;

      if (totalCard) {
        totalCard.classList.add("has-fare");
        totalCard.classList.toggle("discount-active", this.state.fareType === "discounted" && this.state.calcMode === "route");
      }

      if (breakdown) {
        const typeText = this.state.fareType === "discounted" ? " (Discounted)" : " (Regular)";
        breakdown.innerHTML = `
          <span>${this.state.passengers} pax</span>
          <span>×</span>
          <span class="fare-chip">₱${farePerPax}${typeText}</span>
        `;
      }

      if (quickBreakdown) {
        quickBreakdown.innerHTML = `
          <span>${this.state.passengers} pax</span>
          <span>×</span>
          <span class="fare-chip">₱${this.state.quickBaseFare}</span>
        `;
      }
    } else {
      if (totalAmount) totalAmount.textContent = "—";
      if (quickTotalAmount) quickTotalAmount.textContent = "—";
      if (totalCard) {
        totalCard.classList.remove("has-fare");
        totalCard.classList.remove("discount-active");
      }
      if (breakdown) {
        breakdown.textContent = "No valid fare available";
      }
      if (quickBreakdown) {
        quickBreakdown.textContent = "—";
      }
    }

    this.updateFavoriteButton();
  },

  recordRecent() {
    if (this.state.calcMode === "quick") {
      const entry = {
        mode: "quick",
        quickBaseFare: this.state.quickBaseFare,
        passengers: this.state.passengers,
        total: this.state.quickBaseFare * this.state.passengers,
        timestamp: Date.now()
      };
      // Check if duplicate of top entry
      if (this.recents.length > 0 &&
          this.recents[0].mode === "quick" &&
          this.recents[0].quickBaseFare === entry.quickBaseFare &&
          this.recents[0].passengers === entry.passengers) {
        return;
      }
      this.recents.unshift(entry);
    } else {
      const fare = FARE_DATA.getFare(this.state.routeId, this.state.origin, this.state.destination);
      if (!fare) return;
      const farePerPax = this.state.fareType === "discounted" ? fare.discounted : fare.regular;
      const entry = {
        mode: "route",
        routeId: this.state.routeId,
        origin: this.state.origin,
        destination: this.state.destination,
        fareType: this.state.fareType,
        passengers: this.state.passengers,
        farePerPax,
        total: farePerPax * this.state.passengers,
        timestamp: Date.now()
      };

      // Check if duplicate of top entry
      if (this.recents.length > 0 &&
          this.recents[0].mode === "route" &&
          this.recents[0].routeId === entry.routeId &&
          this.recents[0].origin === entry.origin &&
          this.recents[0].destination === entry.destination &&
          this.recents[0].fareType === entry.fareType &&
          this.recents[0].passengers === entry.passengers) {
        return;
      }
      this.recents.unshift(entry);
    }

    this.saveRecents();
    this.renderRecentsList();
  },

  renderRecentsList() {
    const list = document.getElementById("recentList");
    if (!list) return;

    if (this.recents.length === 0) {
      list.innerHTML = `<div class="empty-state">No recent calculations yet. Calculated fares will appear here for fast 1-tap recall.</div>`;
      return;
    }

    list.innerHTML = "";
    this.recents.slice(0, 10).forEach(item => {
      const card = document.createElement("div");
      card.className = "recent-card";

      if (item.mode === "quick") {
        card.innerHTML = `
          <div class="recent-trip-info">
            <div class="recent-route-title">
              <span>Quick Fare: ₱${item.quickBaseFare}</span>
            </div>
            <div class="recent-tags">
              <span class="recent-tag">${item.passengers} passenger${item.passengers > 1 ? "s" : ""}</span>
              <span class="recent-tag">₱${item.quickBaseFare} / pax</span>
            </div>
          </div>
          <div class="recent-fare-display">
            <div class="recent-total">₱${item.total}</div>
            <div class="recent-per-pax">${item.passengers} × ₱${item.quickBaseFare}</div>
          </div>
        `;
        card.addEventListener("click", () => {
          this.setCalcMode("quick");
          this.setQuickBaseFare(item.quickBaseFare);
          this.setPassengers(item.passengers);
          App.switchTab("calc");
        });
      } else {
        const isDisc = item.fareType === "discounted";
        card.innerHTML = `
          <div class="recent-trip-info">
            <div class="recent-route-title">
              <span>${item.origin}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              <span>${item.destination}</span>
            </div>
            <div class="recent-tags">
              <span class="recent-tag ${isDisc ? "disc" : ""}">${isDisc ? "Student / Senior" : "Regular"}</span>
              <span class="recent-tag">${item.passengers} passenger${item.passengers > 1 ? "s" : ""}</span>
            </div>
          </div>
          <div class="recent-fare-display">
            <div class="recent-total ${isDisc ? "discounted" : ""}">₱${item.total}</div>
            <div class="recent-per-pax">${item.passengers} × ₱${item.farePerPax}</div>
          </div>
        `;
        card.addEventListener("click", () => {
          this.setCalcMode("route");
          this.state.routeId = item.routeId;
          this.state.origin = item.origin;
          this.state.destination = item.destination;
          this.state.fareType = item.fareType;
          this.state.passengers = item.passengers;
          this.renderRouteDropdown();
          this.updateCalculation();
          this.saveState();
          App.switchTab("calc");
        });
      }

      list.appendChild(card);
    });
  },

  clearRecent() {
    this.recents = [];
    this.saveRecents();
    this.renderRecentsList();
  },

  bindEvents() {
    // Mode toggles
    document.getElementById("modeBtnRoute")?.addEventListener("click", () => this.setCalcMode("route"));
    document.getElementById("modeBtnQuick")?.addEventListener("click", () => this.setCalcMode("quick"));

    // Route dropdown change
    document.getElementById("routeSelect")?.addEventListener("change", (e) => {
      this.setRoute(e.target.value);
    });

    // Swap buttons
    document.getElementById("btnSwapRoute")?.addEventListener("click", () => this.swapRouteDirection());
    document.getElementById("btnSwapStops")?.addEventListener("click", () => this.swapStops());

    // Fare type toggles
    document.getElementById("fareTypeRegular")?.addEventListener("click", () => this.setFareType("regular"));
    document.getElementById("fareTypeDiscounted")?.addEventListener("click", () => this.setFareType("discounted"));

    // Passenger keypad buttons
    const paxBtns = document.querySelectorAll(".btn-pax");
    paxBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        this.setPassengers(btn.dataset.count);
      });
    });

    // Favorite button
    document.getElementById("btnPinFav")?.addEventListener("click", () => {
      this.toggleCurrentFavorite();
    });

    // Clear Recents
    document.getElementById("btnClearRecent")?.addEventListener("click", () => {
      this.clearRecent();
    });

    // Location Picker Openers
    document.getElementById("btnPickOrigin")?.addEventListener("click", () => {
      App.openLocationPicker("origin");
    });

    document.getElementById("btnPickDestination")?.addEventListener("click", () => {
      App.openLocationPicker("destination");
    });
  }
};
