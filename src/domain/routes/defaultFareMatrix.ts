import type { FareMatrixConfig } from "./routeTypes";

/**
 * Authoritative Default Fare Matrix & Unified Route Topology.
 * Transcribed verbatim from the official Diesel N Steel / GREY Fare Matrices (Sept 28).
 *
 * V2 Topology Fixes (preserving 100% verbatim official matrix values):
 * - Malolos -> Bulakan includes "San Juan" (code: SJU) right after Sto. Rosario
 *   so diagram highlight and code lookup never collide with San Jose (SJ).
 * - Guiguinto -> Bulakan fixes station order to:
 *   Guiguinto -> Tuktukan Cruz -> Matungao -> Bagumbayan / San Jose.
 */
export const DEFAULT_FARE_MATRIX: FareMatrixConfig = {
  schemaVersion: 2,
  updatedAt: null,
  lines: [
    {
      id: "malolos",
      code: "ML",
      name: "MALOLOS LINE",
      corridorLabel: "BULAKAN ↔ MALOLOS",
      colorToken: "var(--color-malolos)",
      colorHex: "#0b6fa4",
      forwardRouteId: "bulakan-malolos",
      reverseRouteId: "malolos-bulakan"
    },
    {
      id: "balagtas",
      code: "BL",
      name: "BALAGTAS LINE",
      corridorLabel: "BULAKAN ↔ BALAGTAS",
      colorToken: "var(--color-balagtas)",
      colorHex: "#115e3b",
      forwardRouteId: "bulakan-balagtas",
      reverseRouteId: "balagtas-bulakan"
    },
    {
      id: "guiguinto",
      code: "GL",
      name: "GUIGUINTO LINE",
      corridorLabel: "BULAKAN ↔ GUIGUINTO",
      colorToken: "var(--color-guiguinto)",
      colorHex: "#7e22ce",
      forwardRouteId: "bulakan-guiguinto",
      reverseRouteId: "guiguinto-bulakan"
    }
  ],
  routes: [
    {
      routeId: "bulakan-malolos",
      lineKey: "malolos",
      direction: "forward",
      name: "Bulakan → Malolos",
      shortName: "Bulakan to Malolos",
      fromTown: "Bulakan",
      toTown: "Malolos",
      reverseRouteId: "malolos-bulakan",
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
      ],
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
      routeId: "malolos-bulakan",
      lineKey: "malolos",
      direction: "reverse",
      name: "Malolos → Bulakan",
      shortName: "Malolos to Bulakan",
      fromTown: "Malolos",
      toTown: "Bulakan",
      reverseRouteId: "bulakan-malolos",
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
        { name: "San Juan", code: "SJU", label: "San Juan", sub: "Malolos" },
        { name: "Atlag", code: "AT", label: "Atlag" },
        { name: "Bagna", code: "BG", label: "Bagna" },
        { name: "Panasahan", code: "PN", label: "Panasahan" },
        { name: "Matimbo", code: "MT", label: "Matimbo", sub: "Transfer" },
        { name: "Mambog", code: "MB", label: "Mambog" },
        { name: "Pitpitan", code: "PP", label: "Pitpitan" },
        { name: "San Nicolas", code: "SN", label: "San Nicolas" },
        { name: "Maysantol", code: "MY", label: "Maysantol" },
        { name: "Bagumbayan / San Jose", code: "SJ", label: "San Jose", isTerminal: true, sub: "Bulakan Hub" }
      ],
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
      routeId: "bulakan-balagtas",
      lineKey: "balagtas",
      direction: "forward",
      name: "Bulakan → Balagtas",
      shortName: "Bulakan to Balagtas",
      fromTown: "Bulakan",
      toTown: "Balagtas",
      reverseRouteId: "balagtas-bulakan",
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
      ],
      origins: ["San Jose", "Matungao", "Panginay"],
      destinations: ["Matungao", "Panginay", "Wawa"],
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
      routeId: "balagtas-bulakan",
      lineKey: "balagtas",
      direction: "reverse",
      name: "Balagtas → Bulakan",
      shortName: "Balagtas to Bulakan",
      fromTown: "Balagtas",
      toTown: "Bulakan",
      reverseRouteId: "bulakan-balagtas",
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
      ],
      origins: ["Wawa", "Panginay", "Matungao"],
      destinations: ["Panginay", "Matungao", "Bagumbayan / San Jose"],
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
      routeId: "bulakan-guiguinto",
      lineKey: "guiguinto",
      direction: "forward",
      name: "Bulakan → Guiguinto",
      shortName: "Bulakan to Guiguinto",
      fromTown: "Bulakan",
      toTown: "Guiguinto",
      reverseRouteId: "guiguinto-bulakan",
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
      ],
      origins: ["San Jose", "Matungao"],
      destinations: ["Matungao", "Tuktukan Cruz", "Bayan"],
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
      routeId: "guiguinto-bulakan",
      lineKey: "guiguinto",
      direction: "reverse",
      name: "Guiguinto → Bulakan",
      shortName: "Guiguinto to Bulakan",
      fromTown: "Guiguinto",
      toTown: "Bulakan",
      reverseRouteId: "bulakan-guiguinto",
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
        { name: "Tuktukan Cruz", code: "TK", label: "Tuktukan" },
        { name: "Matungao", code: "MT", label: "Matungao" },
        { name: "Bagumbayan / San Jose", code: "SJ", label: "San Jose", isTerminal: true, sub: "Bulakan Hub" }
      ],
      origins: ["Guiguinto", "Matungao"],
      destinations: ["Tuktukan Cruz", "Matungao", "Bagumbayan / San Jose"],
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

export function cloneDefaultFareMatrix(): FareMatrixConfig {
  return structuredClone(DEFAULT_FARE_MATRIX);
}
