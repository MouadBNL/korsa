import * as z from "zod";

/** A place on Earth in degrees (WGS84), each coordinate by its name: their order differs by format. */
export const Position = z.object({
  lng: z.number().min(-180).max(180),
  lat: z.number().min(-90).max(90),
});
export type Position = z.infer<typeof Position>;
