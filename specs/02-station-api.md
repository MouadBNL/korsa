# 02 · Serve stations from PostGIS

**Requires** — The phase 01 map and [pilot GeoJSON](../research/grands-taxis/rabat-sale-temara.geojson).

**Build** — Introduce `apps/api` with Node, Hono, tRPC and Drizzle. Use a local PostgreSQL/PostGIS service, a migration, a spatial index and a repeatable import keyed by OSM URL. Put station schemas in `packages/domain` using Zod. Serve a typed, read-only station query to the web app through TanStack Query. Preserve source metadata and longitude/latitude order.

**Prove it**

- [ ] Start with an empty database. Run migrations and import twice. The API and map still show 26 unique unverified points with the phase 01 city counts.
- [ ] Check point 1 against the source coordinates. A malformed coordinate fails validation and leaves the previous import usable.
- [ ] Stop the API. The map explains the error. Restart it and retry without a page refresh. A hardcoded fallback must not mask the outage.

**Stop** — No accounts, editing or planner. Record the local database and import commands in the [handoff](README.md#handoff-rules).
