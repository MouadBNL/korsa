/** What the app sees of a Postgres server that stops answering. A stand-in plays the server. */
import { createServer, type Socket } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";
import { sql } from "drizzle-orm";
import { afterEach, assert, describe, expect, it } from "vite-plus/test";
import { createDb, type DbConfig } from "./client.adapter.ts";
import { tryQuery } from "./query.adapter.ts";

/** The server's side of a login without a password: "you are in", then "ask me something". */
const WELCOME = Buffer.from([0x52, 0, 0, 0, 8, 0, 0, 0, 0, 0x5a, 0, 0, 0, 5, 0x49]);

const servers: (() => void)[] = [];
afterEach(() => {
  for (const stop of servers.splice(0)) stop();
});

/**
 * A server that lets `logins` clients in and answers nothing else: what follows a login goes to
 * `onQuery`. Later clients are connected and never hear from it, as when its process is paused.
 */
async function silentServer(logins: number, onQuery: (socket: Socket) => void = () => {}) {
  const sockets = new Set<Socket>();
  const server = createServer((socket) => {
    const isWelcome = sockets.size < logins;
    sockets.add(socket);
    // A client that gives up may reset its connection.
    socket.on("error", () => {});
    if (!isWelcome) return;
    socket.once("data", () => {
      socket.write(WELCOME);
      socket.on("data", () => onQuery(socket));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert(address !== null && typeof address === "object");
  const hangUp = () => {
    for (const socket of sockets) socket.destroy();
  };
  servers.push(() => {
    hangUp();
    server.close();
  });
  return { url: `postgres://app@127.0.0.1:${String(address.port)}/app`, hangUp };
}

async function open(config: DbConfig) {
  const opened = await createDb(config);
  assert(opened.ok);
  return opened.value;
}

/** Long enough to connect on this machine, short enough for a test. */
const LIMITS = { connectMs: 200, queryMs: 200 };

const UNAVAILABLE = { ok: false, error: { type: "db_unavailable" } };

describe("a server that stops answering", () => {
  it("is unavailable when it drops the connection in the middle of a query", async () => {
    const server = await silentServer(1, (socket) => socket.end());
    const { db } = await open({ databaseUrl: server.url });
    expect(await tryQuery(() => db.execute(sql`select 1`))).toMatchObject(UNAVAILABLE);
  });

  it("is unavailable once a query, then a new connection, has waited for its limit", async () => {
    const server = await silentServer(1);
    const { db } = await open({ databaseUrl: server.url, limits: LIMITS });
    const ask = () => tryQuery(() => db.execute(sql`select 1`));
    // On the connection made at the start, which is then given up.
    expect(await ask()).toMatchObject(UNAVAILABLE);
    expect(await ask()).toMatchObject(UNAVAILABLE);
  });

  it("is unavailable for a query that waits for its turn, when others hold every connection", async () => {
    const server = await silentServer(1);
    const { db } = await open({ databaseUrl: server.url, limits: LIMITS });
    const many = Array.from({ length: 25 }, () => tryQuery(() => db.execute(sql`select 1`)));
    for (const answer of await Promise.all(many)) expect(answer).toMatchObject(UNAVAILABLE);
  });

  it("leaves a migration the time it needs", async () => {
    const server = await silentServer(2);
    const { migrate } = await open({ databaseUrl: server.url, limits: LIMITS });
    let ended = false;
    const migrated = migrate().finally(() => {
      ended = true;
    });
    await sleep(3 * (LIMITS.connectMs + LIMITS.queryMs));
    expect(ended).toBe(false);
    server.hangUp();
    expect(await migrated).toMatchObject({ ok: false, error: { type: "migration_failed" } });
  });

  it("does not open when it never answers", async () => {
    const server = await silentServer(0);
    expect(await createDb({ databaseUrl: server.url, limits: LIMITS })).toMatchObject(UNAVAILABLE);
  });
});
