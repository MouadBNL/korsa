/**
 * What every process of the API does first: parse the environment, then open and migrate the
 * database it names. Used by the server (`main.ts`) and by `pnpm db:seed` (`seed.ts`).
 */
import { createDb, type Database, type DbLimits } from "@korsa/db";
import { loadEnv, type Env } from "./env.ts";

/** Prints why the process cannot go on, and exits. */
export function exitWith(message: string, cause?: unknown): never {
  if (cause === undefined) console.error(message);
  else console.error(message, cause);
  process.exit(1);
}

/**
 * The migrated database, or the end of the process. `limits` are for its queries once it is open;
 * the migrations take the time they need.
 */
export async function openDatabase(limits?: DbLimits): Promise<{
  readonly database: Database;
  readonly config: Env;
}> {
  const env = loadEnv();
  if (!env.ok) exitWith(`Invalid environment:\n${env.error.issues}`);
  const config = env.value;

  const opened = await createDb({
    databaseUrl: config.DATABASE_URL,
    dataDir: config.PGLITE_DATA_DIR,
    limits,
  });
  if (!opened.ok) exitWith("Cannot open the database:", opened.error.cause);
  const database = opened.value;

  const migrated = await database.migrate();
  if (!migrated.ok) exitWith("Database migration failed:", migrated.error.cause);

  console.info(
    database.driver === "pglite"
      ? `database: PGlite in ${config.PGLITE_DATA_DIR}`
      : "database: Postgres (DATABASE_URL)",
  );
  return { database, config };
}
