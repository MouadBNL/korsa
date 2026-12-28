import type { TaxiType } from "../model/station.ts";

/** Ids of the legend's lines, which pins and rows point at for their description. */
export const LEGEND_TITLE_ID = "taxi-types";
export const legendId = (type: TaxiType) => `taxi-type-${type}`;

/** For `aria-describedby`. The legend's words: "Taxi type, guessed from the name", then the type. */
export const taxiTypeDescription = (type: TaxiType) => `${LEGEND_TITLE_ID} ${legendId(type)}`;
