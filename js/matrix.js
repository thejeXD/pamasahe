/**
 * MATRIX - Recreated HTML/CSS Fare Matrix Tables
 * Directly reads from FARE_DATA to guarantee 100% data consistency.
 */

const MatrixView = {
  activeRouteId: "bulakan-malolos",

  init() {
    this.renderRouteSelector();
    this.renderActiveMatrix();
    this.bindEvents();
  },

  renderRouteSelector() {
    const select = document.getElementById("matrixRouteSelect");
    if (!select) return;
    select.innerHTML = "";

    FARE_DATA.routes.forEach(route => {
      const opt = document.createElement("option");
      opt.value = route.id;
      opt.textContent = route.name;
      if (route.id === this.activeRouteId) opt.selected = true;
      select.appendChild(opt);
    });
  },

  renderActiveMatrix() {
    const container = document.getElementById("matrixTableContainer");
    if (!container) return;

    const route = FARE_DATA.getRoute(this.activeRouteId);
    if (!route) return;

    const origins = route.origins;
    const destinations = route.destinations;

    let html = `
      <div class="matrix-scroll-wrapper">
        <table class="fare-matrix-table">
          <thead>
            <tr>
              <th>DESTINATION \\ ORIGIN</th>
    `;

    origins.forEach(orig => {
      html += `<th>${orig}</th>`;
    });

    html += `
            </tr>
          </thead>
          <tbody>
    `;

    destinations.forEach(dest => {
      html += `
        <tr>
          <th>${dest}</th>
      `;

      origins.forEach(orig => {
        const fare = FARE_DATA.getFare(route.id, orig, dest);
        if (fare) {
          html += `
            <td title="${orig} → ${dest} (Regular: ₱${fare.regular}, Disc: ₱${fare.discounted})"
                data-origin="${orig}"
                data-dest="${dest}"
                data-route="${route.id}">
              <div class="fare-cell-content">
                <span class="cell-reg">${fare.regular}</span>
                <span class="cell-slash">/</span>
                <span class="cell-disc">${fare.discounted}</span>
              </div>
            </td>
          `;
        } else {
          html += `
            <td>
              <span class="fare-cell-empty">—</span>
            </td>
          `;
        }
      });

      html += `</tr>`;
    });

    html += `
          </tbody>
        </table>
      </div>
    `;

    container.innerHTML = html;

    // Optional: click a fare cell to calculate it immediately
    const cells = container.querySelectorAll("td[data-origin]");
    cells.forEach(cell => {
      cell.style.cursor = "pointer";
      cell.addEventListener("click", () => {
        const orig = cell.dataset.origin;
        const dest = cell.dataset.dest;
        const routeId = cell.dataset.route;

        Calculator.state.routeId = routeId;
        Calculator.state.origin = orig;
        Calculator.state.destination = dest;
        Calculator.state.calcMode = "route";
        Calculator.renderRouteDropdown();
        Calculator.updateCalculation();
        Calculator.saveState();
        Calculator.recordRecent();

        App.switchTab("calc");
      });
    });
  },

  setRoute(routeId) {
    this.activeRouteId = routeId;
    this.renderActiveMatrix();
  },

  bindEvents() {
    const select = document.getElementById("matrixRouteSelect");
    select?.addEventListener("change", (e) => {
      this.setRoute(e.target.value);
    });
  }
};
