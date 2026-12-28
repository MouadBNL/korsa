/**
 * The API server: parse the environment, open and migrate the database it names, serve, and
 * drain on SIGTERM/SIGINT (health answers `shutting_down` while open requests finish).
 */
import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import { openDatabase } from "./startup.ts";

/**
 * How long a request waits for the database before it answers that it is unavailable. Together less
 * than the web app waits for the API (`apps/web/src/lib/orpc.ts`), so that answer arrives.
 */
const DATABASE_LIMITS = { connectMs: 3_000, queryMs: 3_000 };

const { database, config } = await openDatabase(DATABASE_LIMITS);

let shuttingDown = false;
const app = createApp({
  lifecycle: { isShuttingDown: () => shuttingDown },
  now: () => new Date(),
  db: database.db,
});

const server = serve({ fetch: app.fetch, port: config.API_PORT }, (info) => {
  console.info(`api listening on http://localhost:${info.port}`);
});

function shutdown(): void {
  shuttingDown = true;
  server.close(() => {
    void database.close();
  });
}
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
