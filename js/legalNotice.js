/**
 * PAMASAHE • Legal & Informational Notice Controller
 * Community Fare Companion for Diesel N Steel on Roblox
 * Developed by Wolf under GREY
 */

const LegalNotice = {
  NOTICE_VERSION: "1.0",
  currentTab: "about",

  init() {
    this.bindEvents();
    this.checkFirstVisit();
    this.checkInitialHash();
  },

  checkFirstVisit() {
    try {
      const ack = localStorage.getItem("pamasahe_notice_acknowledged");
      const ver = localStorage.getItem("pamasahe_notice_version");
      
      // If not yet acknowledged or version updated, show first-visit notice
      if (ack !== "true" || ver !== this.NOTICE_VERSION) {
        // Delay slightly for smooth appearance
        setTimeout(() => {
          this.openFirstVisitModal();
        }, 150);
      }
    } catch (e) {
      console.warn("Storage access failed:", e);
    }
  },

  openFirstVisitModal() {
    const modal = document.getElementById("firstVisitModal");
    if (!modal) return;
    modal.style.display = "flex";
    document.body.classList.add("modal-open");

    // Trap focus inside modal
    const continueBtn = document.getElementById("btnContinuePamasahe");
    if (continueBtn) continueBtn.focus();
  },

  closeFirstVisitModal() {
    const modal = document.getElementById("firstVisitModal");
    if (!modal) return;
    modal.style.display = "none";
    document.body.classList.remove("modal-open");

    try {
      localStorage.setItem("pamasahe_notice_acknowledged", "true");
      localStorage.setItem("pamasahe_notice_version", this.NOTICE_VERSION);
    } catch (e) {
      console.warn("Storage write failed:", e);
    }
  },

  openInfoModal(tabId = "about") {
    const modal = document.getElementById("infoModal");
    if (!modal) return;

    this.switchInfoTab(tabId);
    modal.style.display = "flex";
    document.body.classList.add("modal-open");

    // Update URL hash without jumping page
    if (window.location.hash !== `#${tabId}`) {
      window.history.pushState(null, null, `#${tabId}`);
    }

    const closeBtn = document.getElementById("btnCloseInfoModal");
    if (closeBtn) closeBtn.focus();
  },

  closeInfoModal() {
    const modal = document.getElementById("infoModal");
    if (!modal) return;
    modal.style.display = "none";
    document.body.classList.remove("modal-open");

    // Clear hash if it was a legal route
    if (["#about", "#disclaimer", "#terms", "#privacy", "#credits"].includes(window.location.hash)) {
      window.history.pushState(null, null, window.location.pathname + window.location.search);
    }
  },

  switchInfoTab(tabId) {
    const validTabs = ["about", "disclaimer", "terms", "privacy", "credits"];
    const target = validTabs.includes(tabId) ? tabId : "about";
    this.currentTab = target;

    // Update tab buttons
    document.querySelectorAll(".info-tab-btn").forEach(btn => {
      const isActive = (btn.dataset.tab === target);
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    // Update tab panes
    document.querySelectorAll(".info-tab-pane").forEach(pane => {
      const isTarget = (pane.id === `infoTab-${target}`);
      pane.style.display = isTarget ? "block" : "none";
      if (isTarget) {
        pane.classList.add("active");
      } else {
        pane.classList.remove("active");
      }
    });

    // Scroll pane to top
    const bodyScroll = document.querySelector(".info-body-scroll");
    if (bodyScroll) bodyScroll.scrollTop = 0;
  },

  checkInitialHash() {
    const hash = window.location.hash.replace("#", "").toLowerCase();
    if (["about", "disclaimer", "terms", "privacy", "credits"].includes(hash)) {
      this.openInfoModal(hash);
    }
  },

  bindEvents() {
    // Continue from first-visit notice
    document.getElementById("btnContinuePamasahe")?.addEventListener("click", () => {
      this.closeFirstVisitModal();
    });

    // Close info modal buttons
    document.getElementById("btnCloseInfoModal")?.addEventListener("click", () => {
      this.closeInfoModal();
    });

    document.querySelectorAll(".btn-dismiss-dialog").forEach(btn => {
      btn.addEventListener("click", () => {
        this.closeInfoModal();
      });
    });

    // Open legal/info tabs from any link or button
    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-open-info]");
      if (trigger) {
        e.preventDefault();
        const tab = trigger.dataset.openInfo;
        this.openInfoModal(tab);
      }
    });

    // Inside info modal tab switches
    document.querySelectorAll(".info-tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.tab;
        this.switchInfoTab(tab);
        window.history.pushState(null, null, `#${tab}`);
      });
    });

    // Backdrop click to close (only on infoModal; firstVisit requires explicit acknowledgment)
    document.getElementById("infoModal")?.addEventListener("click", (e) => {
      if (e.target.id === "infoModal") {
        this.closeInfoModal();
      }
    });

    // Escape key handling
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const infoModal = document.getElementById("infoModal");
        if (infoModal && infoModal.style.display === "flex") {
          this.closeInfoModal();
        }
      }
    });

    // Listen to hash changes (browser back / forward buttons)
    window.addEventListener("hashchange", () => {
      const hash = window.location.hash.replace("#", "").toLowerCase();
      if (["about", "disclaimer", "terms", "privacy", "credits"].includes(hash)) {
        this.openInfoModal(hash);
      } else if (!window.location.hash) {
        this.closeInfoModal();
      }
    });
  }
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = LegalNotice;
}
