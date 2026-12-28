import * as z from "zod";

/** A place on Earth in degrees (WGS84), each coordinate by its name: their order differs by format. */
export const Position = z.object({
  lng: z.number().min(-180).max(180),
  lat: z.number().min(-90).max(90),
});
export type Position = z.infer<typeof Position>;

/** An area between two meridians and two parallels, in degrees. */
export type Box = {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
};

/** Whether a position is inside an area, edges included. */
export function contains(box: Box, { lng, lat }: Position): boolean {
  return lng >= box.west && lng <= box.east && lat >= box.south && lat <= box.north;
}
