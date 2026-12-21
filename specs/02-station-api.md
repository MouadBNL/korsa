# 02 · Serve stations from PostGIS

**Requires** — The phase 01 map and [pilot GeoJSON](../research/grands-taxis/rabat-sale-temara.geojson).

**Build** — Add the first table, with a migration, a spatial index and a repeatable import keyed by OSM URL. Create `packages/domain` for the station schemas, using Zod. Serve a typed, read-only station query to the web app: contract first, then an API module, then TanStack Query. Follow the recipes in [docs/architecture.md](../docs/architecture.md). Preserve source metadata and longitude/latitude order.

**PostGIS setup**

- Keep PGlite for local work and tests. The [`@electric-sql/pglite-postgis`](https://www.npmjs.com/package/@electric-sql/pglite-postgis) extension provides PostGIS inside it. On 21 December 2026, version 0.3.3 with PGlite 0.6.3 loaded all 26 pilot points, ran distance searches and survived a snapshot. It needs a newer PGlite than the one installed, and the snapshot has to be reopened with the extension.
- `createTestDb()` empties every public table, which would include PostGIS's own `spatial_ref_sys`. Exclude it.
- Use a PostGIS image instead of `postgres:18` for `pnpm test:postgres` (`e2e/src/env.ts`), and add `infrastructure/compose.yaml` for running against a real server.
- Keep `packages/domain` pure: add it to `PURE_PACKAGES` with a canary sample, and let `packages/contracts` import it.

**Prove it**

- [ ] Start with an empty database. Run migrations and import twice. `pnpm check` and `pnpm test:postgres` pass. The API and map still show 26 unique unverified points with the phase 01 city counts.
- [ ] Check point 1 against the source coordinates. A malformed coordinate fails validation and leaves the previous import usable.
- [ ] Stop the API. The map explains the error. Restart it and retry without a page refresh. A hardcoded fallback must not mask the outage.

**Stop** — No accounts, editing or planner. Record the local database and import commands in the [handoff](README.md#handoff-rules).
