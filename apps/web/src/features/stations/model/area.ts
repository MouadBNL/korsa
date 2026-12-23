import type { Box, Position } from "../../../lib/geo.ts";

/**
 * Where Korsa has stations: Rabat, Salé and Témara, with room around them. The map does not leave
 * it. Kept wide enough for "All" to fit a very wide window.
 */
export const PILOT_AREA: Box = { west: -7.3, south: 33.75, east: -6.35, north: 34.25 };

/** Whether a position is inside an area, edges included. */
export function contains(box: Box, { lng, lat }: Position): boolean {
  return lng >= box.west && lng <= box.east && lat >= box.south && lat <= box.north;
}
