import { PILOT_AREA } from "@korsa/domain";
import type { Box, Position } from "../../../lib/geo.ts";

/** How far out and in the map goes. `PILOT_AREA` stops it well before the lowest. */
export const ZOOMS = { min: 8, max: 22 } as const;

/** Whether a position is inside an area, edges included. */
export function contains(box: Box, { lng, lat }: Position): boolean {
  return lng >= box.west && lng <= box.east && lat >= box.south && lat <= box.north;
}

/** The smallest area that holds every position. The whole pilot area when there is none. */
export function boxAround(positions: readonly Position[]): Box {
  if (positions.length === 0) return PILOT_AREA;
  const lngs = positions.map(({ lng }) => lng);
  const lats = positions.map(({ lat }) => lat);
  return {
    west: Math.min(...lngs),
    south: Math.min(...lats),
    east: Math.max(...lngs),
    north: Math.max(...lats),
  };
}
