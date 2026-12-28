import type { Result } from "@korsa/result";
import type { Db } from "../client.adapter.ts";
import type { QueryFailure } from "../query.adapter.ts";

/** What a seeder did: how many records it added, and how many it left alone as already there. */
export type Seeded = {
  readonly name: string;
  readonly added: number;
  readonly skipped: number;
};

/** The file cannot be used. `issues` names each wrong record, one per line. */
export type InvalidSeedFile = {
  readonly type: "invalid_seed_file";
  readonly file: string;
  readonly issues: string;
};

export type SeedFailure = InvalidSeedFile | QueryFailure;

/**
 * Puts one kind of starting data in the database. It checks everything before it writes, writes
 * all of it or nothing, and never changes or deletes what is already there.
 */
export type Seeder = (db: Db) => Promise<Result<Seeded, SeedFailure>>;
