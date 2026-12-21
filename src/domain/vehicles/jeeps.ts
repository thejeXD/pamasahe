export interface JeepVehicle {
  id: string;
  name: string;
  capacity: number;
  shortTag: string;
}

/**
 * Verbatim Diesel N Steel jeepney presets preserved from Pamasahe v4.
 */
export const JEEPS: readonly JeepVehicle[] = [
  { id: "sarao-custombuilt-m2", name: "Sarao Custombuilt Model 2", capacity: 18, shortTag: "SARAO M2" },
  { id: "df-devera-long", name: "DF Devera Long Model", capacity: 32, shortTag: "DEVERA LONG" },
  { id: "morales-10-seater", name: "Morales 10 Seater", capacity: 22, shortTag: "MORALES 10" },
  { id: "milwaukee-sports-11", name: "Milwaukee Motor Sports 11 Seater", capacity: 24, shortTag: "MILWAUKEE SP" },
  { id: "xlt-auv-12", name: "XLT AUV 12 Seater", capacity: 26, shortTag: "XLT AUV 12" },
  { id: "90s-milwaukee-11", name: "90s Milwaukee 11 Seater", capacity: 24, shortTag: "90s MILWAUKEE" },
  { id: "wild-country-9", name: "Wild Country 9 Seater", capacity: 20, shortTag: "WILD COUNTRY" }
] as const;

export const DEFAULT_VEHICLE_ID = JEEPS[0].id;

export function getJeepById(vehicleId: string | null | undefined): JeepVehicle {
  return JEEPS.find((j) => j.id === vehicleId) ?? JEEPS[0];
}
