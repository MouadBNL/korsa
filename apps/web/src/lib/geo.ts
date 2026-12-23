/** Places on Earth as plain data, in degrees (WGS84). */
export type Position = { readonly lng: number; readonly lat: number };

/** An area between two meridians and two parallels. */
export type Box = {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
};
