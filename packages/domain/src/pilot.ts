import type { Position } from "./position.ts";

/**
 * Where Korsa has stations: Rabat, Salé and Témara, with room around them. No station is outside it
 * and the map does not leave it, so a rider can reach them all. Kept wide enough for the map to show
 * them all in a very wide window.
 */
export const PILOT_AREA = { west: -7.3, south: 33.75, east: -6.35, north: 34.25 };

/** Whether a position is in the pilot area, edges included. */
export function isInPilotArea({ lng, lat }: Position): boolean {
  const { west, south, east, north } = PILOT_AREA;
  return lng >= west && lng <= east && lat >= south && lat <= north;
}
