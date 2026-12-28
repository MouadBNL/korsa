/**
 * The API server: parse the environment, open and migrate the database it names, serve, and
 * drain on SIGTERM/SIGINT (health answers `shutting_down` while open requests finish).
 */
import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import { openDatabase } from "./startup.ts";

const { database, config } = await openDatabase();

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
