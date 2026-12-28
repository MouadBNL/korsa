/** What the app sees of a Postgres server that stops answering. A stand-in plays the server. */
import { createServer, type Socket } from "node:net";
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

const UNAVAILABLE = { ok: false, error: { type: "db_unavailable" } };

describe("a server that stops answering", () => {
  it("is unavailable when it drops the connection in the middle of a query", async () => {
    const server = await silentServer(1, (socket) => socket.end());
    const { db } = await open({ databaseUrl: server.url });
    expect(await tryQuery(() => db.execute(sql`select 1`))).toMatchObject(UNAVAILABLE);
  });
});
