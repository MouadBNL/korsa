/** What a station is (GLOSSARY.md), said once for the database, the API and its clients. */
import * as z from "zod";
import { Position } from "./position.ts";

/** The cities of the pilot, in the order the map offers them. */
export const City = z.enum(["rabat", "sale", "temara"]);
export type City = z.infer<typeof City>;

/** Which taxis a station serves, guessed from its name. In the order of the map's legend. */
export const TaxiType = z.enum(["grand", "petit", "unknown"]);
export type TaxiType = z.infer<typeof TaxiType>;

/** A mapped point, or the approximate centre of a mapped area. */
export const PositionKind = z.enum(["point", "areaCentre"]);

/** As the source has it, in any script. Null when the source has none, never blank. */
const Text = z.string().min(1).nullable();

/**
 * A physical place where taxis gather. Every station is unverified until riders can confirm one
 * (phase 07), so nothing here says it.
 */
export const Station = z.object({
  /** Korsa's own, so it outlives the OpenStreetMap record. */
  id: z.uuidv7(),
  /** The record the station comes from: its source, not its identity. */
  osmUrl: z
    .string()
    .regex(
      /^https:\/\/www\.openstreetmap\.org\/(node|way|relation)\/\d+$/,
      "Not the address of an OpenStreetMap record",
    ),
  name: Text,
  nameAr: Text,
  nameFr: Text,
  taxiType: TaxiType,
  city: City,
  nearbyStreet: Text,
  position: Position,
  positionKind: PositionKind,
  /** The day OpenStreetMap last changed the record (`2021-05-22`): an edit, not a check. */
  editedOn: z.iso.date(),
});
export type Station = z.infer<typeof Station>;
