import { readFile } from "node:fs/promises";
import { seed } from "@korsa/db";
import { createTestDb, unreachableDb } from "@korsa/db/testing";
import { isDefinedError, safe } from "@orpc/client";
import { assert, describe, expect, it } from "vite-plus/test";
import * as z from "zod";
import { createTestApp } from "../../testing/test-app.ts";

/** The records the stations come from, as the source orders and places them. */
const Source = z.object({
  features: z.array(
    z.object({
      properties: z.object({ osm_url: z.string() }),
      geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]) }),
    }),
  ),
});
const PILOT_FILE = new URL(
  "../../../../../research/grands-taxis/rabat-sale-temara.geojson",
  import.meta.url,
);

/** What the API answers once the database has been seeded. */
async function listSeeded() {
  const db = await createTestDb();
  await seed(db);
  const t = await createTestApp({ db });
  const [error, stations] = await safe(t.client.stations.list());
  expect(error).toBeNull();
  assert(stations !== undefined);
  return stations;
}

describe("stations.list", () => {
  it("returns a station with every field, its longitude and latitude by name", async () => {
    const stations = await listSeeded();
    const [first] = stations;
    assert(first !== undefined);
    const { id, ...fields } = first;
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect(fields).toEqual({
      osmUrl: "https://www.openstreetmap.org/way/267249424",
      name: null,
      nameAr: null,
      nameFr: null,
      taxiType: "unknown",
      city: "rabat",
      nearbyStreet: "Avenue Hassan II",
      position: { lng: -6.8333077, lat: 34.0233195 },
      positionSource: "areaCentre",
      editedOn: "2025-05-08",
    });
    expect(stations[18]).toMatchObject({
      osmUrl: "https://www.openstreetmap.org/node/8744658301",
      name: "موقف الطاكسيات الكبيرة - تالوين",
      nameFr: "Grands Taxis",
      taxiType: "grand",
      city: "sale",
      positionSource: "point",
    });
  });

  it("returns the 26 stations in the order of the source, each where the source puts it", async () => {
    const source = Source.parse(JSON.parse(await readFile(PILOT_FILE, "utf8")));
    const stations = await listSeeded();
    expect(stations).toHaveLength(26);
    expect(new Set(stations.map(({ id }) => id)).size).toBe(26);
    expect(stations.map(({ osmUrl, position }) => [osmUrl, position.lng, position.lat])).toEqual(
      source.features.map(({ properties, geometry }) => [
        properties.osm_url,
        ...geometry.coordinates,
      ]),
    );
  });

  it("returns none when the database was never seeded", async () => {
    const t = await createTestApp();
    expect(await safe(t.client.stations.list())).toMatchObject({ error: null, data: [] });
  });

  it("returns SERVICE_UNAVAILABLE when the database does not answer", async () => {
    const t = await createTestApp({ db: unreachableDb() });
    const [error] = await safe(t.client.stations.list());
    expect(isDefinedError(error)).toBe(true);
    expect(error).toMatchObject({
      code: "SERVICE_UNAVAILABLE",
      status: 503,
      data: { reason: "database_unavailable" },
    });
  });
});
