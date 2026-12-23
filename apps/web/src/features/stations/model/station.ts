import { err, ok, type Result } from "@korsa/result";
import * as z from "zod";
import type { Box, Position } from "../../../lib/geo.ts";
import { boxAround, contains, PILOT_AREA } from "./area.ts";

/** The cities of the pilot, as keys of `stations.area` in `src/messages`. */
type City = "rabat" | "sale" | "temara";

/** Where the area buttons move the map. They filter nothing. */
export type Area = City | "all";

export const AREAS: readonly Area[] = ["rabat", "sale", "temara", "all"];

/** Which taxis a station serves, guessed from its name: see GLOSSARY.md. */
export type TaxiType = "grand" | "petit" | "unknown";

export const TAXI_TYPES: readonly TaxiType[] = ["grand", "petit", "unknown"];

/** A physical place where taxis gather, as OpenStreetMap describes it. */
export type Station = {
  /** The OpenStreetMap type and ID, `way/845666997`: the station's identity. */
  readonly id: string;
  readonly osmUrl: string;
  /** As the source has it, in any script. Null when the source has none. */
  readonly name: string | null;
  readonly nameAr: string | null;
  readonly nameFr: string | null;
  readonly taxiType: TaxiType;
  readonly verification: "unverified";
  readonly city: City;
  readonly nearbyStreet: string | null;
  readonly position: Position;
  /** A mapped point, or the approximate centre of a mapped area. */
  readonly positionSource: "point" | "areaCentre";
  /** The day OpenStreetMap last changed the record (`2021-05-22`): an edit, not a check. */
  readonly editedOn: string;
};

export type MalformedStations = { readonly type: "malformed_stations"; readonly issues: string };

const CITIES = { Rabat: "rabat", Salé: "sale", Témara: "temara" } as const;
const NAME_HINTS = { grand_or_shared: "grand", petit: "petit", unknown: "unknown" } as const;
const POSITION_SOURCES = { node: "point", bbox_center: "areaCentre" } as const;

/** The source writes "" for what it does not have. */
const Text = z.string().transform((text) => (text === "" ? null : text));

const Feature = z
  .object({
    properties: z.object({
      osm_url: z.string().regex(/^https:\/\/www\.openstreetmap\.org\/(node|way|relation)\/\d+$/),
      name: Text,
      name_ar: Text,
      name_fr: Text,
      name_hint: z.enum(["grand_or_shared", "petit", "unknown"]),
      verification: z.literal("unverified"),
      city: z.enum(["Rabat", "Salé", "Témara"]),
      nearby_street: Text,
      point_source: z.enum(["node", "bbox_center"]),
      osm_edit_date: z.iso.date(),
    }),
    geometry: z.object({
      type: z.literal("Point"),
      // GeoJSON puts the longitude first.
      coordinates: z
        .tuple([z.number(), z.number()])
        .transform(([lng, lat]) => ({ lng, lat }))
        .refine((position) => contains(PILOT_AREA, position), "Outside the pilot area"),
    }),
  })
  .transform(({ properties: source, geometry }): Station => ({
    id: source.osm_url.split("/").slice(-2).join("/"),
    osmUrl: source.osm_url,
    name: source.name,
    nameAr: source.name_ar,
    nameFr: source.name_fr,
    taxiType: NAME_HINTS[source.name_hint],
    verification: source.verification,
    city: CITIES[source.city],
    nearbyStreet: source.nearby_street,
    position: geometry.coordinates,
    positionSource: POSITION_SOURCES[source.point_source],
    editedOn: source.osm_edit_date,
  }));

const Stations = z
  .object({ type: z.literal("FeatureCollection"), features: z.array(Feature) })
  .transform(({ features }) => features)
  .refine(
    (stations) => new Set(stations.map((station) => station.id)).size === stations.length,
    "The same station appears twice",
  );

/** Reads the pilot GeoJSON. One bad record rejects the whole file: nothing is shown as a guess. */
export function parseStations(source: unknown): Result<readonly Station[], MalformedStations> {
  const parsed = Stations.safeParse(source);
  if (parsed.success) return ok(parsed.data);
  return err({ type: "malformed_stations", issues: z.prettifyError(parsed.error) });
}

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
