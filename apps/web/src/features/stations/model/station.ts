import { contains, type Box, City, type Position, type Station, TaxiType } from "@korsa/domain";
import { boxAround } from "./area.ts";

/** Where the area buttons move the map, as keys of `stations.area` in `src/messages`. They filter nothing. */
export type Area = City | "all";

/** In the order of their buttons. */
export const AREAS: readonly Area[] = [...City.options, "all"];

/** In the order of the legend. */
export const TAXI_TYPES: readonly TaxiType[] = TaxiType.options;

/** The part of the map that holds every station of an area. */
export function boxOfArea(stations: readonly Station[], area: Area): Box {
  const inArea = stations.filter((station) => area === "all" || station.city === area);
  return boxAround(inArea.map((station) => station.position));
}

/** The stations inside the visible area, whatever their city. All of them without a map. */
export function stationsInView(
  stations: readonly Station[],
  bounds: Box | null,
): readonly Station[] {
  if (bounds === null) return stations;
  return stations.filter((station) => contains(bounds, station.position));
}

/** What to call a station. The two unnamed types are keys of `stations` in `src/messages`. */
type StationLabel =
  | { readonly type: "named"; readonly name: string }
  | { readonly type: "unnamedNear"; readonly street: string }
  | { readonly type: "unnamed" };

/** Its main name exactly as the source has it, or that it has none and the street it is near. */
export function stationLabel({ name, nearbyStreet }: Station): StationLabel {
  if (name !== null) return { type: "named", name };
  return nearbyStreet === null
    ? { type: "unnamed" }
    : { type: "unnamedNear", street: nearbyStreet };
}

/** A label in one language. The key is also the `lang` of the text. */
type OtherName = { readonly language: "ar" | "fr"; readonly name: string };

/** The Arabic and French labels that say something else than the main name. */
export function otherNames({ name, nameAr, nameFr }: Station): readonly OtherName[] {
  const names: OtherName[] = [];
  if (nameAr !== null && nameAr !== name) names.push({ language: "ar", name: nameAr });
  if (nameFr !== null && nameFr !== name) names.push({ language: "fr", name: nameFr });
  return names;
}

/** Latitude then longitude, to about a metre: the order and the dots map apps expect when pasted. */
export function coordinatesOf({ lng, lat }: Position): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}
