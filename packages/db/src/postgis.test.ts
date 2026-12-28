import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vite-plus/test";
import type { Db } from "./client.adapter.ts";
import { createTestDb } from "./testing.ts";

/** Whole metres along the equator between longitudes 0 and 1. */
const ONE_DEGREE_OF_EQUATOR = sql`select round(st_distance(
  st_setsrid(st_makepoint(0, 0), 4326)::geography,
  st_setsrid(st_makepoint(1, 0), 4326)::geography
))::integer as metres`;

let db: Db;

beforeEach(async () => {
  db = await createTestDb();
});

describe("PostGIS in the test database", () => {
  // Also runs on the server image (`pnpm test:postgres`), so PGlite and the server cannot drift apart.
  it("is PostGIS 3.7 on Postgres 19", async () => {
    const versions = await db.execute(sql`select
      current_setting('server_version_num')::integer / 10000 as postgres,
      substring(postgis_lib_version() from '^[0-9]+[.][0-9]+') as postgis`);
    expect(versions).toMatchObject({ rows: [{ postgres: 19, postgis: "3.7" }] });
  });

  it("measures a distance, and still does after a reset", async () => {
    // WGS 84 has an equatorial radius of 6,378,137 m, so a degree of it is 111,319 m.
    expect(await db.execute(ONE_DEGREE_OF_EQUATOR)).toMatchObject({ rows: [{ metres: 111_319 }] });
    const reset = await createTestDb();
    expect(await reset.execute(ONE_DEGREE_OF_EQUATOR)).toMatchObject({
      rows: [{ metres: 111_319 }],
    });
  });

  // Distances alone would not show the loss: PostGIS falls back on its built-in definitions.
  it("keeps the coordinate systems through a reset", async () => {
    const found = await db.execute(
      sql`select auth_name, auth_srid from spatial_ref_sys where srid = 4326`,
    );
    expect(found).toMatchObject({ rows: [{ auth_name: "EPSG", auth_srid: 4326 }] });
  });
});
