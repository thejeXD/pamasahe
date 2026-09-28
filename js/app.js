/**
 * APP - Core UI Controller, Navigation, Sheet Picker & PWA Service Worker
 */

const App = {
  currentTab: "calc",
  pickerType: null, // 'origin' | 'destination'
  pickerItems: [],

  init() {
    this.bindTabNavigation();
    this.bindLocationPicker();
    this.bindKeyboardShortcuts();
    this.initPWA();
    this.updateOnlineStatus();

    window.addEventListener("online", () => this.updateOnlineStatus());
    window.addEventListener("offline", () => this.updateOnlineStatus());
  },

  switchTab(tabId) {
    this.currentTab = tabId;

    // Update bottom nav and top nav active state
    const navButtons = document.querySelectorAll(".nav-tab-btn, .top-tab-btn");
    navButtons.forEach(btn => {
      const isActive = btn.dataset.tab === tabId;
      btn.classList.toggle("active", isActive);
      if (btn.hasAttribute("aria-selected")) {
        btn.setAttribute("aria-selected", isActive ? "true" : "false");
      }
    });

    // Update visible view
    const views = document.querySelectorAll(".view-panel");
    views.forEach(v => v.classList.remove("active"));

    if (tabId === "calc") {
      document.getElementById("viewCalculator")?.classList.add("active");
      Calculator.updateCalculation();
    } else if (tabId === "map") {
      document.getElementById("viewFareMap")?.classList.add("active");
      FareMap.syncFromCalculator();
    } else if (tabId === "matrix") {
      document.getElementById("viewMatrix")?.classList.add("active");
      MatrixView.setRoute(Calculator.state.routeId);
      const sel = document.getElementById("matrixRouteSelect");
      if (sel) sel.value = Calculator.state.routeId;
    } else if (tabId === "recent") {
      document.getElementById("viewRecent")?.classList.add("active");
      Calculator.renderRecentsList();
    }
  },

  bindTabNavigation() {
    const tabButtons = document.querySelectorAll(".nav-tab-btn, .top-tab-btn");
    tabButtons.forEach(btn => {
      btn.addEventListener("click", () => {
        this.switchTab(btn.dataset.tab);
      });
    });
  },

  openLocationPicker(type) {
    this.pickerType = type;
    const backdrop = document.getElementById("sheetBackdrop");
    const titleEl = document.getElementById("sheetTitle");
    const searchInput = document.getElementById("sheetSearchInput");

    if (type === "origin") {
      titleEl.textContent = "Choose Starting Location (FROM)";
      this.pickerItems = FARE_DATA.getOrigins(Calculator.state.routeId);
    } else {
      titleEl.textContent = "Choose Destination (TO)";
      this.pickerItems = FARE_DATA.getDestinations(Calculator.state.routeId, Calculator.state.origin);
    }

    if (searchInput) {
      searchInput.value = "";
      // Show search box only if more than 4 items to save space
      const searchBox = document.getElementById("sheetSearchBox");
      if (searchBox) {
        searchBox.style.display = this.pickerItems.length > 4 ? "block" : "none";
      }
    }

    this.renderPickerList("");
    backdrop.classList.add("active");

    if (this.pickerItems.length > 4 && searchInput) {
      setTimeout(() => searchInput.focus(), 150);
    }
  },

  closeLocationPicker() {
    const backdrop = document.getElementById("sheetBackdrop");
    backdrop.classList.remove("active");
    this.pickerType = null;
  },

  renderPickerList(query) {
    const container = document.getElementById("sheetListContainer");
    if (!container) return;

    const filterText = (query || "").toLowerCase().trim();
    const currentVal = this.pickerType === "origin" ? Calculator.state.origin : Calculator.state.destination;

    const filtered = this.pickerItems.filter(item =>
      item.toLowerCase().includes(filterText)
    );

    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">No locations matching "${query}"</div>`;
      return;
    }

    let html = "";
    filtered.forEach(item => {
      const isSelected = item === currentVal;
      html += `
        <button type="button" class="sheet-item-btn ${isSelected ? "selected" : ""}" data-val="${item}">
          <span>${item}</span>
          ${isSelected ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>` : ""}
        </button>
      `;
    });

    container.innerHTML = html;

    // Attach item clicks
    const btns = container.querySelectorAll(".sheet-item-btn");
    btns.forEach(b => {
      b.addEventListener("click", () => {
        const val = b.dataset.val;
        if (this.pickerType === "origin") {
          Calculator.setOrigin(val);
        } else if (this.pickerType === "destination") {
          Calculator.setDestination(val);
        }
        this.closeLocationPicker();
      });
    });
  },

  bindLocationPicker() {
    const backdrop = document.getElementById("sheetBackdrop");
    const closeBtn = document.getElementById("btnCloseSheet");
    const searchInput = document.getElementById("sheetSearchInput");

    closeBtn?.addEventListener("click", () => this.closeLocationPicker());

    backdrop?.addEventListener("click", (e) => {
      if (e.target === backdrop) {
        this.closeLocationPicker();
      }
    });

    searchInput?.addEventListener("input", (e) => {
      this.renderPickerList(e.target.value);
    });
  },

  bindKeyboardShortcuts() {
    window.addEventListener("keydown", (e) => {
      // If modal search input is focused, don't hijack number keys
      const activeEl = document.activeElement;
      if (activeEl && activeEl.tagName === "INPUT") {
        if (e.key === "Escape") {
          this.closeLocationPicker();
        }
        return;
      }

      if (e.key === "Escape") {
        this.closeLocationPicker();
      } else if (["1", "2", "3", "4", "5"].includes(e.key)) {
        Calculator.setPassengers(e.key);
      } else if (e.key.toLowerCase() === "r") {
        Calculator.setFareType("regular");
      } else if (e.key.toLowerCase() === "s" || e.key.toLowerCase() === "d") {
        Calculator.setFareType("discounted");
      }
    });
  },

  updateOnlineStatus() {
    const badge = document.getElementById("offlineBadge");
    if (!badge) return;
    if (navigator.onLine) {
      badge.innerHTML = `<span class="badge-offline-dot"></span> Ready`;
      badge.classList.remove("offline");
      badge.title = "App cached and offline ready";
    } else {
      badge.innerHTML = `<span class="badge-offline-dot"></span> Offline`;
      badge.classList.add("offline");
      badge.title = "Running offline from local cache";
    }
  },

  initPWA() {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./service-worker.js")
          .then(reg => {
            console.log("Service Worker registered successfully:", reg.scope);
          })
          .catch(err => {
            console.log("Service Worker registration failed:", err);
          });
      });
    }
  }
};

// Bootstrap when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  Calculator.init();
  FareMap.init();
  MatrixView.init();
  App.init();
});
