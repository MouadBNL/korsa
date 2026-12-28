import { isInPilotArea, type Box, type Station } from "@korsa/domain";
import * as z from "zod";
import type { MapPosition } from "../../../lib/geo.ts";
import { boxAround, ZOOMS } from "./area.ts";
import { boxOfArea } from "./station.ts";

/** What a link reopens: all of the screen that a rider can share. The language is not part of it. */
export type SharedView = {
  /** Null when the link has none, or none the map can show. */
  readonly position: MapPosition | null;
  /** As the link names it: it may be a station Korsa does not have. */
  readonly stationId: string | null;
};

/** The same in the address: `?lat=34.02012&lng=-6.83099&z=14.5&station=01a2bd72-…`. */
export type LinkSearch = {
  readonly lat?: number | undefined;
  readonly lng?: number | undefined;
  readonly z?: number | undefined;
  readonly station?: string | undefined;
};

const LinkPosition = z
  .object({ lat: z.number(), lng: z.number(), z: z.number().min(ZOOMS.min).max(ZOOMS.max) })
  .transform(({ lat, lng, z: zoom }): MapPosition => ({ center: { lat, lng }, zoom }))
  .refine(({ center }) => isInPilotArea(center));

/** Never strict: a station nobody knows deserves a message, so it must not go unnoticed here. */
const LinkStation = z.object({ station: z.coerce.string().min(1) });

/** Reads the address. A position that is not whole, or that the map can't show, counts as none. */
export function readLink(search: LinkSearch | Readonly<Record<string, unknown>>): SharedView {
  const position = LinkPosition.safeParse(search);
  const link = search.station === undefined ? null : LinkStation.safeParse(search);
  return {
    position: position.success ? position.data : null,
    stationId: link?.success === true ? link.data.station : null,
  };
}

/**
 * Writes the address. Rounded to about a metre, and to a zoom nobody can tell apart, so the same
 * view always has the same address. Every key is there: an undefined one removes what was wrong.
 */
export function writeLink({ position, stationId }: SharedView): LinkSearch {
  return {
    lat: position === null ? undefined : rounded(position.center.lat, 5),
    lng: position === null ? undefined : rounded(position.center.lng, 5),
    z: position === null ? undefined : rounded(position.zoom, 2),
    station: stationId ?? undefined,
  };
}

const rounded = (value: number, decimals: number): number => Number(value.toFixed(decimals));

/** The address after the map has moved: null when it already says so. Keeps the station. */
export function moveLink(
  search: Readonly<Record<string, unknown>>,
  position: MapPosition,
): LinkSearch | null {
  const link = readLink(search);
  const [before, after] = [writeLink(link), writeLink({ ...link, position })];
  const same = before.lat === after.lat && before.lng === after.lng && before.z === after.z;
  return same ? null : after;
}

/** What the map opens on: the position of the link, its station when it has none, or Rabat. */
export function startOf(
  stations: readonly Station[],
  { position, stationId }: SharedView,
): Box | MapPosition {
  if (position !== null) return position;
  const linked = stations.find((station) => station.id === stationId);
  return linked === undefined ? boxOfArea(stations, "rabat") : boxAround([linked.position]);
}

/** Whether a change of the history is the rider going back or forward, not Korsa adding a step. */
export const isTravel = (change: string): boolean => change !== "PUSH" && change !== "REPLACE";
