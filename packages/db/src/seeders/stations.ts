/** The 26 stations of the pilot, from OpenStreetMap: real, and not verified by a rider yet. */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isInPilotArea, Station } from "@korsa/domain";
import { err, fromPromise, ok, type Result } from "@korsa/result";
import * as z from "zod";
import type { Db } from "../client.adapter.ts";
import { tryQuery } from "../query.adapter.ts";
import { stations } from "../schema/index.ts";
import type { InvalidSeedFile, Seeded, SeedFailure } from "./seeder.ts";

const PILOT_FILE = fileURLToPath(
  new URL("../../../../research/grands-taxis/rabat-sale-temara.geojson", import.meta.url),
);

/** A station as the file gives it. The database makes its ID. */
type NewStation = Omit<z.infer<typeof Station>, "id">;

/** The file writes "" for what it does not have. */
const Text = z.string().transform((text) => (text === "" ? null : text));

const CITIES = { Rabat: "rabat", Salé: "sale", Témara: "temara" } as const;
const TAXI_TYPES = { grand_or_shared: "grand", petit: "petit", unknown: "unknown" } as const;
const POSITION_SOURCES = { node: "point", bbox_center: "areaCentre" } as const;

/** One record of the file, as a station. */
const Feature = z
  .object({
    properties: z.object({
      osm_url: Station.shape.osmUrl,
      name: Text,
      name_ar: Text,
      name_fr: Text,
      name_hint: z.enum(["grand_or_shared", "petit", "unknown"]),
      // Not stored, because Korsa says it of every station: so it must be true of every record.
      verification: z.literal("unverified"),
      city: z.enum(["Rabat", "Salé", "Témara"]),
      nearby_street: Text,
      point_source: z.enum(["node", "bbox_center"]),
      osm_edit_date: Station.shape.editedOn,
    }),
    geometry: z.object({
      type: z.literal("Point"),
      // GeoJSON puts the longitude first.
      coordinates: z
        .tuple([z.number(), z.number()])
        .transform(([lng, lat]) => ({ lng, lat }))
        .refine(isInPilotArea, {
          error: ({ input }) => `Outside the pilot area: ${JSON.stringify(input)}`,
        }),
    }),
  })
  .transform(({ properties, geometry }): NewStation => ({
    osmUrl: properties.osm_url,
    name: properties.name,
    nameAr: properties.name_ar,
    nameFr: properties.name_fr,
    taxiType: TAXI_TYPES[properties.name_hint],
    city: CITIES[properties.city],
    nearbyStreet: properties.nearby_street,
    position: geometry.coordinates,
    positionSource: POSITION_SOURCES[properties.point_source],
    editedOn: properties.osm_edit_date,
  }));

const Collection = z.object({
  type: z.literal("FeatureCollection"),
  features: z.array(z.unknown()).min(1),
});

/** Enough of a record to say which one it is, however wrong the rest. */
const Named = z.object({ properties: z.object({ osm_url: z.string() }) });

const invalidFile = (issues: string) =>
  ({ type: "invalid_seed_file", file: path.basename(PILOT_FILE), issues }) as const;

const describeIssues = ({ issues }: z.ZodError): string =>
  issues
    .map(({ path: at, message }) =>
      at.length === 0 ? message : `${z.core.toDotPath(at)}: ${message}`,
    )
    .join("; ");

/** Every station of the file, or every record that is wrong: one bad record refuses the file. */
function readStations(file: unknown): Result<readonly NewStation[], InvalidSeedFile> {
  const collection = Collection.safeParse(file);
  if (!collection.success) return err(invalidFile(describeIssues(collection.error)));

  const found: NewStation[] = [];
  const wrong: string[] = [];
  /** The record each address was first seen in. */
  const seen = new Map<string, number>();
  for (const [index, feature] of collection.data.features.entries()) {
    const number = index + 1;
    const osmUrl = Named.safeParse(feature).data?.properties.osm_url;
    const label = osmUrl === undefined ? `record ${number}` : `record ${number} (${osmUrl})`;
    const parsed = Feature.safeParse(feature);
    const first = osmUrl === undefined ? undefined : seen.get(osmUrl);
    if (!parsed.success) wrong.push(`${label}: ${describeIssues(parsed.error)}`);
    else if (first !== undefined) wrong.push(`${label}: repeats record ${first}`);
    else found.push(parsed.data);
    if (osmUrl !== undefined && first === undefined) seen.set(osmUrl, number);
  }
  return wrong.length === 0 ? ok(found) : err(invalidFile(wrong.join("\n")));
}

export async function seedPilotStations(db: Db): Promise<Result<Seeded, SeedFailure>> {
  const file = await fromPromise(
    async (): Promise<unknown> => JSON.parse(await readFile(PILOT_FILE, "utf8")),
    (cause) => invalidFile(String(cause)),
  );
  return file.ok ? seedStations(db, file.value) : file;
}

/** Adds the stations of a GeoJSON file laid out like the pilot's. One statement: all or none. */
export async function seedStations(db: Db, file: unknown): Promise<Result<Seeded, SeedFailure>> {
  const read = readStations(file);
  if (!read.ok) return read;
  const inserted = await tryQuery(() =>
    db
      .insert(stations)
      .values(
        read.value.map(({ position, ...fields }) => ({
          ...fields,
          position: { x: position.lng, y: position.lat },
        })),
      )
      .onConflictDoNothing({ target: stations.osmUrl })
      .returning({ id: stations.id }),
  );
  if (!inserted.ok) return inserted;
  const added = inserted.value.length;
  return ok({ name: "stations", added, skipped: read.value.length - added });
}
