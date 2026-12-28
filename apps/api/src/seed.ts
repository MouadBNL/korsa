/**
 * `pnpm db:seed`: fills the database the API uses with Korsa's starting data (the seeders of
 * `packages/db/src/seeders`), after applying pending migrations. Safe to run again. With PGlite,
 * stop `pnpm dev` first: only one process can open its directory.
 */
import { seed } from "@korsa/db";
import { exitWith, openDatabase } from "./startup.ts";

// Without limits: seeding takes the time it needs.
const { database } = await openDatabase();
const seeded = await seed(database.db);
// Before any exit: PGlite writes its directory as it closes.
await database.close();

if (!seeded.ok) {
  if (seeded.error.type === "invalid_seed_file")
    exitWith(`Nothing was added from ${seeded.error.file}:\n${seeded.error.issues}`);
  exitWith("Seeding failed:", seeded.error);
}
for (const { name, added, skipped } of seeded.value) {
  console.info(`${name}: ${added} added, ${skipped} skipped`);
}
