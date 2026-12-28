import type { Position } from "./position.ts";

/** Where Korsa has stations: Rabat, Salé and Témara, with room around them. */
const PILOT_AREA = { west: -7.3, south: 33.75, east: -6.35, north: 34.25 };

/** Whether a position is in the pilot area, edges included. */
export function isInPilotArea({ lng, lat }: Position): boolean {
  const { west, south, east, north } = PILOT_AREA;
  return lng >= west && lng <= east && lat >= south && lat <= north;
}
