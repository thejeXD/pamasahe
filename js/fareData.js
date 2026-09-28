/**
 * FARE DATA - Centralized Single Source of Truth
 * Transcribed verbatim from the official Diesel N Steel / GREY Fare Matrices
 * Starting Sept 28.
 *
 * Rules:
 * - FIRST NUMBER = Regular Fare
 * - SECOND NUMBER = Student / Senior / PWD Discounted Fare
 * - No interpolation or guessed fares.
 */

const FARE_DATA = {
  routes: [
    {
      id: "bulakan-malolos",
      name: "Bulakan → Malolos",
      shortName: "Bulakan to Malolos",
      fromTown: "Bulakan",
      toTown: "Malolos",
      reverseRouteId: "malolos-bulakan",
      // Ordered column headers from screenshot
      origins: [
        "San Jose",
        "Maysantol",
        "San Nicolas",
        "Pitpitan",
        "Mambog",
        "Matimbo",
        "Panasahan",
        "Atlag"
      ],
      // Ordered row headers from screenshot
      destinations: [
        "Maysantol",
        "San Nicolas",
        "Pitpitan",
        "Mambog",
        "Matimbo",
        "Panasahan",
        "Bagna",
        "Atlag",
        "Sto. Rosario / San Juan"
      ],
      // Matrix mapping: matrix[origin][destination] = { regular, discounted }
      matrix: {
        "San Jose": {
          "Maysantol": { regular: 14, discounted: 12 },
          "San Nicolas": { regular: 14, discounted: 12 },
          "Pitpitan": { regular: 14, discounted: 12 },
          "Mambog": { regular: 16, discounted: 14 },
          "Matimbo": { regular: 18, discounted: 16 },
          "Panasahan": { regular: 20, discounted: 18 },
          "Bagna": { regular: 22, discounted: 20 },
          "Atlag": { regular: 24, discounted: 22 },
          "Sto. Rosario / San Juan": { regular: 26, discounted: 22 }
        },
        "Maysantol": {
          "San Nicolas": { regular: 14, discounted: 12 },
          "Pitpitan": { regular: 14, discounted: 12 },
          "Mambog": { regular: 14, discounted: 12 },
          "Matimbo": { regular: 16, discounted: 14 },
          "Panasahan": { regular: 18, discounted: 16 },
          "Bagna": { regular: 20, discounted: 18 },
          "Atlag": { regular: 22, discounted: 20 },
          "Sto. Rosario / San Juan": { regular: 24, discounted: 22 }
        },
        "San Nicolas": {
          "Pitpitan": { regular: 14, discounted: 12 },
          "Mambog": { regular: 14, discounted: 12 },
          "Matimbo": { regular: 14, discounted: 12 },
          "Panasahan": { regular: 16, discounted: 14 },
          "Bagna": { regular: 18, discounted: 16 },
          "Atlag": { regular: 20, discounted: 18 },
          "Sto. Rosario / San Juan": { regular: 22, discounted: 20 }
        },
        "Pitpitan": {
          "Mambog": { regular: 14, discounted: 12 },
          "Matimbo": { regular: 14, discounted: 12 },
          "Panasahan": { regular: 14, discounted: 12 },
          "Bagna": { regular: 16, discounted: 14 },
          "Atlag": { regular: 18, discounted: 16 },
          "Sto. Rosario / San Juan": { regular: 20, discounted: 18 }
        },
        "Mambog": {
          "Matimbo": { regular: 14, discounted: 12 },
          "Panasahan": { regular: 14, discounted: 12 },
          "Bagna": { regular: 14, discounted: 12 },
          "Atlag": { regular: 16, discounted: 14 },
          "Sto. Rosario / San Juan": { regular: 18, discounted: 16 }
        },
        "Matimbo": {
          "Panasahan": { regular: 14, discounted: 12 },
          "Bagna": { regular: 14, discounted: 12 },
          "Atlag": { regular: 14, discounted: 12 },
          "Sto. Rosario / San Juan": { regular: 16, discounted: 14 }
        },
        "Panasahan": {
          "Bagna": { regular: 14, discounted: 12 },
          "Atlag": { regular: 14, discounted: 12 },
          "Sto. Rosario / San Juan": { regular: 14, discounted: 12 }
        },
        "Atlag": {
          "Atlag": { regular: 14, discounted: 12 },
          "Sto. Rosario / San Juan": { regular: 14, discounted: 12 }
        }
      }
    },

    {
      id: "malolos-bulakan",
      name: "Malolos → Bulakan",
      shortName: "Malolos to Bulakan",
      fromTown: "Malolos",
      toTown: "Bulakan",
      reverseRouteId: "bulakan-malolos",
      // Ordered column headers from screenshot
      origins: [
        "Sto. Rosario",
        "Atlag",
        "Bagna",
        "Panasahan",
        "Matimbo",
        "Mambog",
        "Pitpitan",
        "Maysantol"
      ],
      // Ordered row headers from screenshot
      destinations: [
        "San Juan",
        "Atlag",
        "Panasahan",
        "Matimbo",
        "Mambog",
        "Pitpitan",
        "San Nicolas",
        "Maysantol",
        "Bagumbayan / San Jose"
      ],
      matrix: {
        "Sto. Rosario": {
          "San Juan": { regular: 14, discounted: 12 },
          "Atlag": { regular: 14, discounted: 12 },
          "Panasahan": { regular: 14, discounted: 12 },
          "Matimbo": { regular: 16, discounted: 14 },
          "Mambog": { regular: 18, discounted: 16 },
          "Pitpitan": { regular: 20, discounted: 18 },
          "San Nicolas": { regular: 22, discounted: 20 },
          "Maysantol": { regular: 24, discounted: 22 },
          "Bagumbayan / San Jose": { regular: 26, discounted: 22 }
        },
        "Atlag": {
          "Atlag": { regular: 14, discounted: 12 },
          "Panasahan": { regular: 14, discounted: 12 },
          "Matimbo": { regular: 14, discounted: 12 },
          "Mambog": { regular: 16, discounted: 14 },
          "Pitpitan": { regular: 18, discounted: 16 },
          "San Nicolas": { regular: 20, discounted: 18 },
          "Maysantol": { regular: 22, discounted: 20 },
          "Bagumbayan / San Jose": { regular: 24, discounted: 22 }
        },
        "Bagna": {
          "Panasahan": { regular: 14, discounted: 12 },
          "Matimbo": { regular: 14, discounted: 12 },
          "Mambog": { regular: 14, discounted: 12 },
          "Pitpitan": { regular: 16, discounted: 14 },
          "San Nicolas": { regular: 18, discounted: 16 },
          "Maysantol": { regular: 20, discounted: 18 },
          "Bagumbayan / San Jose": { regular: 22, discounted: 20 }
        },
        "Panasahan": {
          "Matimbo": { regular: 14, discounted: 12 },
          "Mambog": { regular: 14, discounted: 12 },
          "Pitpitan": { regular: 14, discounted: 12 },
          "San Nicolas": { regular: 16, discounted: 14 },
          "Maysantol": { regular: 18, discounted: 16 },
          "Bagumbayan / San Jose": { regular: 20, discounted: 18 }
        },
        "Matimbo": {
          "Mambog": { regular: 14, discounted: 12 },
          "Pitpitan": { regular: 14, discounted: 12 },
          "San Nicolas": { regular: 14, discounted: 12 },
          "Maysantol": { regular: 16, discounted: 14 },
          "Bagumbayan / San Jose": { regular: 18, discounted: 16 }
        },
        "Mambog": {
          "Pitpitan": { regular: 14, discounted: 12 },
          "San Nicolas": { regular: 14, discounted: 12 },
          "Maysantol": { regular: 14, discounted: 12 },
          "Bagumbayan / San Jose": { regular: 16, discounted: 14 }
        },
        "Pitpitan": {
          "San Nicolas": { regular: 14, discounted: 12 },
          "Maysantol": { regular: 14, discounted: 12 },
          "Bagumbayan / San Jose": { regular: 14, discounted: 12 }
        },
        "Maysantol": {
          "Maysantol": { regular: 14, discounted: 12 },
          "Bagumbayan / San Jose": { regular: 14, discounted: 12 }
        }
      }
    },

    {
      id: "bulakan-balagtas",
      name: "Bulakan → Balagtas",
      shortName: "Bulakan to Balagtas",
      fromTown: "Bulakan",
      toTown: "Balagtas",
      reverseRouteId: "balagtas-bulakan",
      origins: [
        "San Jose",
        "Matungao",
        "Panginay"
      ],
      destinations: [
        "Matungao",
        "Panginay",
        "Wawa"
      ],
      matrix: {
        "San Jose": {
          "Matungao": { regular: 14, discounted: 12 },
          "Panginay": { regular: 14, discounted: 12 },
          "Wawa": { regular: 16, discounted: 14 }
        },
        "Matungao": {
          "Matungao": { regular: 14, discounted: 12 },
          "Panginay": { regular: 14, discounted: 12 },
          "Wawa": { regular: 14, discounted: 12 }
        },
        "Panginay": {
          "Matungao": { regular: 14, discounted: 12 },
          "Panginay": { regular: 14, discounted: 12 },
          "Wawa": { regular: 14, discounted: 12 }
        }
      }
    },

    {
      id: "balagtas-bulakan",
      name: "Balagtas → Bulakan",
      shortName: "Balagtas to Bulakan",
      fromTown: "Balagtas",
      toTown: "Bulakan",
      reverseRouteId: "bulakan-balagtas",
      origins: [
        "Wawa",
        "Panginay",
        "Matungao"
      ],
      destinations: [
        "Panginay",
        "Matungao",
        "Bagumbayan / San Jose"
      ],
      matrix: {
        "Wawa": {
          "Panginay": { regular: 14, discounted: 12 },
          "Matungao": { regular: 14, discounted: 12 },
          "Bagumbayan / San Jose": { regular: 16, discounted: 14 }
        },
        "Panginay": {
          "Panginay": { regular: 14, discounted: 12 },
          "Matungao": { regular: 14, discounted: 12 },
          "Bagumbayan / San Jose": { regular: 14, discounted: 12 }
        },
        "Matungao": {
          "Panginay": { regular: 14, discounted: 12 },
          "Matungao": { regular: 14, discounted: 12 },
          "Bagumbayan / San Jose": { regular: 14, discounted: 12 }
        }
      }
    },

    {
      id: "bulakan-guiguinto",
      name: "Bulakan → Guiguinto",
      shortName: "Bulakan to Guiguinto",
      fromTown: "Bulakan",
      toTown: "Guiguinto",
      reverseRouteId: "guiguinto-bulakan",
      origins: [
        "San Jose",
        "Matungao"
      ],
      destinations: [
        "Matungao",
        "Tuktukan Cruz",
        "Bayan"
      ],
      matrix: {
        "San Jose": {
          "Matungao": { regular: 14, discounted: 12 },
          "Tuktukan Cruz": { regular: 14, discounted: 12 },
          "Bayan": { regular: 14, discounted: 12 }
        },
        "Matungao": {
          "Matungao": { regular: 14, discounted: 12 },
          "Tuktukan Cruz": { regular: 14, discounted: 12 },
          "Bayan": { regular: 14, discounted: 12 }
        }
      }
    },

    {
      id: "guiguinto-bulakan",
      name: "Guiguinto → Bulakan",
      shortName: "Guiguinto to Bulakan",
      fromTown: "Guiguinto",
      toTown: "Bulakan",
      reverseRouteId: "bulakan-guiguinto",
      origins: [
        "Guiguinto",
        "Matungao"
      ],
      destinations: [
        "Tuktukan Cruz",
        "Matungao",
        "Bagumbayan / San Jose"
      ],
      matrix: {
        "Guiguinto": {
          "Tuktukan Cruz": { regular: 14, discounted: 12 },
          "Matungao": { regular: 14, discounted: 12 },
          "Bagumbayan / San Jose": { regular: 14, discounted: 12 }
        },
        "Matungao": {
          "Tuktukan Cruz": { regular: 14, discounted: 12 },
          "Matungao": { regular: 14, discounted: 12 },
          "Bagumbayan / San Jose": { regular: 14, discounted: 12 }
        }
      }
    }
  ]
};

// Helper methods on FARE_DATA
FARE_DATA.getRoute = function(routeId) {
  return this.routes.find(r => r.id === routeId) || this.routes[0];
};

FARE_DATA.getOrigins = function(routeId) {
  const route = this.getRoute(routeId);
  return route ? Object.keys(route.matrix) : [];
};

FARE_DATA.getDestinations = function(routeId, origin) {
  const route = this.getRoute(routeId);
  if (!route || !route.matrix[origin]) return [];
  return Object.keys(route.matrix[origin]);
};

FARE_DATA.getFare = function(routeId, origin, destination) {
  const route = this.getRoute(routeId);
  if (!route || !route.matrix[origin] || !route.matrix[origin][destination]) {
    return null;
  }
  return route.matrix[origin][destination];
};

/**
 * Returns all unique base fare amounts from all matrices, sorted numerically.
 * Directly corresponds to the exact fare guide: [12, 14, 16, 18, 20, 22, 24, 26]
 */
FARE_DATA.getAllBaseFares = function() {
  const fares = new Set();
  this.routes.forEach(route => {
    Object.values(route.matrix).forEach(destObj => {
      Object.values(destObj).forEach(fare => {
        if (fare.regular) fares.add(fare.regular);
        if (fare.discounted) fares.add(fare.discounted);
      });
    });
  });
  return Array.from(fares).sort((a, b) => a - b);
};

// If in Node.js environment (for testing/validation)
if (typeof module !== "undefined" && module.exports) {
  module.exports = FARE_DATA;
}
