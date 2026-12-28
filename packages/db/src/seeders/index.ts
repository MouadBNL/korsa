import { ok, type Result } from "@korsa/result";
import type { Db } from "../client.adapter.ts";
import type { Seeded, Seeder, SeedFailure } from "./seeder.ts";
import { seedPilotStations } from "./stations.ts";

/** Every seeder, in the order they run: one that refers to another's records comes after it. */
const SEEDERS: readonly Seeder[] = [seedPilotStations];

/** Runs every seeder on a migrated database, and stops at the first that fails. */
export async function seed(db: Db): Promise<Result<readonly Seeded[], SeedFailure>> {
  const done: Seeded[] = [];
  for (const run of SEEDERS) {
    const seeded = await run(db);
    if (!seeded.ok) return seeded;
    done.push(seeded.value);
  }
  return ok(done);
}
