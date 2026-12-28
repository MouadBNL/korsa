import { eq, sql } from "drizzle-orm";
import { assert, beforeEach, describe, expect, it } from "vite-plus/test";
import type { Db } from "../client.adapter.ts";
import { stations } from "../schema/index.ts";
import { createTestDb } from "../testing.ts";
import { seed } from "./index.ts";
import { seedStations } from "./stations.ts";

const STATION_1 = "https://www.openstreetmap.org/way/267249424";

let db: Db;

beforeEach(async () => {
  db = await createTestDb();
});

/** How many times each value appears. */
function count(values: readonly string[]) {
  const counts: Partial<Record<string, number>> = {};
  for (const value of values) counts[value] = (counts[value] ?? 0) + 1;
  return counts;
}

describe("seeding an empty database", () => {
  it("adds the 26 stations of the pilot file", async () => {
    expect(await seed(db)).toEqual({
      ok: true,
      value: [{ name: "stations", added: 26, skipped: 0 }],
    });
    const rows = await db.select().from(stations);
    expect(new Set(rows.map((row) => row.osmUrl)).size).toBe(26);
    expect(count(rows.map((row) => row.city))).toEqual({ rabat: 13, sale: 9, temara: 4 });
    expect(count(rows.map((row) => row.taxiType))).toEqual({ grand: 7, petit: 3, unknown: 16 });
  });

  // Station 1 of the file, https://www.openstreetmap.org/way/267249424.
  it("stores a position as the source gives it, longitude first", async () => {
    await seed(db);
    const found = await db.execute(sql`select st_x(position) as lng, st_y(position) as lat,
      st_srid(position) as srid from stations where osm_url = ${STATION_1}`);
    expect(found).toMatchObject({ rows: [{ lng: -6.8333077, lat: 34.0233195, srid: 4326 }] });
  });

  it("gives them IDs of version 7, which sort them in the order of the file", async () => {
    await seed(db);
    const rows = await db.select().from(stations).orderBy(stations.id);
    for (const { id } of rows) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect(rows.slice(0, 3).map((row) => row.osmUrl)).toEqual([
      STATION_1,
      "https://www.openstreetmap.org/node/3586353518",
      "https://www.openstreetmap.org/node/8191082094",
    ]);
  });
});

describe("seeding again", () => {
  it("adds nothing, and leaves a station that changed as it is", async () => {
    await seed(db);
    await db
      .update(stations)
      .set({ name: "Changed since", taxiType: "grand" })
      .where(eq(stations.osmUrl, STATION_1));
    const before = await db.select().from(stations).orderBy(stations.id);

    expect(await seed(db)).toEqual({
      ok: true,
      value: [{ name: "stations", added: 0, skipped: 26 }],
    });
    expect(await db.select().from(stations).orderBy(stations.id)).toEqual(before);
  });

  it("adds only the stations that are missing", async () => {
    await seed(db);
    await db.delete(stations).where(eq(stations.osmUrl, STATION_1));
    expect(await seed(db)).toEqual({
      ok: true,
      value: [{ name: "stations", added: 1, skipped: 25 }],
    });
  });
});

/** A made-up record laid out like the pilot file's, near the Hassan tower. */
const record = (node: number, changes: { properties?: object; coordinates?: unknown } = {}) => ({
  type: "Feature",
  properties: {
    number: node,
    city: "Rabat",
    district: "Hassan",
    nearby_street: "",
    verification: "unverified",
    osm_url: `https://www.openstreetmap.org/node/${String(node)}`,
    name: "Fictional station",
    name_ar: "",
    name_fr: "",
    name_hint: "unknown",
    point_source: "node",
    osm_edit_date: "2021-05-22",
    ...changes.properties,
  },
  geometry: { type: "Point", coordinates: changes.coordinates ?? [-6.82, 34.02] },
});
const file = (...features: unknown[]) => ({ type: "FeatureCollection", features });

/** What a refused file is said to have wrong, one line per record. */
function issuesOf(seeded: Awaited<ReturnType<typeof seedStations>>): string {
  assert(!seeded.ok && seeded.error.type === "invalid_seed_file");
  return seeded.error.issues;
}

describe("a file with a wrong record", () => {
  it.each([
    ["a malformed coordinate", { coordinates: [-6.82, "34.02"] }, "coordinates[1]"],
    ["a missing latitude", { coordinates: [-6.82] }, "coordinates"],
    ["latitude and longitude the wrong way round", { coordinates: [34.02, -6.82] }, "pilot area"],
    ["a position outside the pilot area", { coordinates: [-7.6, 33.6] }, "pilot area"],
    ["a city outside the pilot", { properties: { city: "Casablanca" } }, "city"],
    ["a station marked as verified", { properties: { verification: "verified" } }, "verification"],
    ["a link to something else", { properties: { osm_url: "https://a.test/2" } }, "osm_url"],
    [
      "an edit date that is not a date",
      { properties: { osm_edit_date: "2021-13-40" } },
      "osm_edit_date",
    ],
  ])("names the record with %s, and writes nothing", async (_, changes, problem) => {
    await seed(db);
    const before = await db.select().from(stations).orderBy(stations.id);

    const seeded = await seedStations(db, file(record(1), record(2, changes), record(3)));

    const issues = issuesOf(seeded);
    expect(issues).toMatch(/^record 2 \(https:/);
    expect(issues).toContain(problem);
    expect(issues.split("\n")).toHaveLength(1);
    expect(await db.select().from(stations).orderBy(stations.id)).toEqual(before);
  });

  it("names every wrong record, and one that repeats another", async () => {
    const wrong = record(2, { coordinates: [] });
    const seeded = await seedStations(db, file(record(1), wrong, "not a record", record(1)));
    const issues = issuesOf(seeded);
    expect(issues).toContain("record 2 (https://www.openstreetmap.org/node/2)");
    expect(issues).toContain("record 3:");
    expect(issues).toContain("record 4 (https://www.openstreetmap.org/node/1): repeats record 1");
    expect(await db.select().from(stations)).toEqual([]);
  });

  it.each([
    ["is not a collection", "<html>"],
    ["has no records", file()],
  ])("refuses a file that %s", async (_, source) => {
    expect(await seedStations(db, source)).toMatchObject({
      ok: false,
      error: { type: "invalid_seed_file" },
    });
  });
});
