import type { Position } from "@korsa/domain";

/** Where a map is: what is in its middle, and how close. */
export type MapPosition = { readonly center: Position; readonly zoom: number };
