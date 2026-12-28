/**
 * Every table, one file each. drizzle-kit reads this file (`drizzle.config.ts`) to generate
 * migrations: `pnpm -C packages/db generate` writes one to `migrations/`, which
 * `createDb().migrate()` applies. A migration describes the schema only; content comes from a
 * seeder (`src/seeders/`).
 */
export { city, positionSource, stations, taxiType } from "./stations.ts";

/** The Postgres schema the tables live in: what drizzle-kit diffs and the test reset empties. */
export const DB_SCHEMA = "public";
