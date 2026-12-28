# Backend

How the API (`apps/api`) and the database (`packages/db`) fit together, and how to add to them.
Read `docs/errors.md` (errors as values) first. The first part describes what exists;
the sections marked **not built yet** describe patterns to add when the product needs them.
The step-by-step recipes (an API module, a table) are in `docs/architecture.md`.

## Request path

```
browser ─ /rpc/* ─> Hono (app.ts) ─> oRPC handler ─> router ─> service ─> repo ─> @korsa/db (Drizzle)
```

| File                                  | Role                                                                          |
| ------------------------------------- | ----------------------------------------------------------------------------- |
| `apps/api/src/main.ts`                | Process entry: loads env, opens and migrates the db, serves, drains on signal |
| `apps/api/src/startup.ts`             | `openDatabase()`: loads env, opens and migrates the db, or exits              |
| `apps/api/src/seed.ts`                | Process entry of `pnpm db:seed`: runs the seeders, prints what they did       |
| `apps/api/src/env.ts`                 | The only reader of `process.env`: a Zod schema, `loadEnv()` as `Result`       |
| `apps/api/src/app.ts`                 | `createApp(deps)`: oRPC on `/rpc` (`RPC_PREFIX`); the one place defects log   |
| `apps/api/src/context.ts`             | `Deps` (long-lived: `db`, `now`, `lifecycle`) and the per-request `Context`   |
| `apps/api/src/router.ts`              | The root router, one key per module, checked against the contract             |
| `apps/api/src/orpc/implementer.ts`    | `os`: the contract implemented with our `Context`                             |
| `apps/api/src/orpc/procedures.ts`     | `respond`: a service's `Result` to the output or a declared error             |
| `apps/api/src/orpc/result.adapter.ts` | `orThrow`: the one place that throws oRPC's declared errors                   |
| `apps/api/src/errors.ts`              | The errors every service shares: `Unavailable` and `Unexpected`               |
| `packages/db/src/client.adapter.ts`   | `createDb()`: Postgres or PGlite, `migrate()`, `close()`                      |
| `packages/db/src/seeders/`            | The seeders and `seed()`, which runs them in order (see "Seeding")            |
| `packages/db/src/query.adapter.ts`    | `tryQuery`: constraint violations and an unreachable database as `Result`     |
| `apps/api/src/testing/test-app.ts`    | `createTestApp()`: the whole API on a fresh database, for tests               |

## An API module

One folder per feature in `apps/api/src/modules/<name>/`; other code imports only its `index.ts`
(`repo/boundaries`). `modules/system` is the worked example; the recipe is
`docs/architecture.md`, "Recipe: an API module".

| File                               | Contains                                                                    |
| ---------------------------------- | --------------------------------------------------------------------------- |
| `packages/contracts/src/<name>.ts` | The procedures' input, output and errors. Written first.                    |
| `<name>.router.ts`                 | Handlers: call the service, `respond` with its result. One-liners.          |
| `<name>.service.ts`                | Business rules. Takes the context (or a `Pick` of it). Returns `Result`.    |
| `<name>.repo.ts`                   | Queries only. Takes `db` first. Returns `Result` (or `undefined` for none). |
| `<name>.test.ts`                   | Procedure tests through `createTestApp()`.                                  |
| `index.ts`                         | Exports the router (and what other modules may use).                        |

`modules/system` is small: its service is `health.ts` and its repo, `system.repo.ts`, pings the
database through `tryQuery`. Name files by role (`<name>.service.ts`) in a new module.
`modules/stations` reads a table. It has no rules yet, so it has no service: its router calls its repo.

### Contract

Procedures are built with `oc` from `@orpc/contract`, in `packages/contracts/src/<name>.ts`, and
added to `contract` in `packages/contracts/src/index.ts`:

```ts
const health = oc.output(HealthStatus).errors({ SERVICE_UNAVAILABLE });
export const system = { health };
```

The contract package is pure (only `zod` and `@orpc/contract`, `repo/boundaries`): schemas
validate shape, never state. oRPC validates the input against the contract before the handler
runs, so a schema that looked something up would answer before any check the service makes; keep
validation pure and put every check that reads state in the service. Bounds (a title's length)
live in the input schema, and the web validates with the same schema (`docs/react.md`, "Forms").

### Router and `respond`

```ts
// apps/api/src/modules/system/system.router.ts
const health = os.system.health.handler(async ({ context, errors }) =>
  respond(await checkHealth(context), errors),
);
export const systemRouter = { health };
```

`respond(result, errors, own?)` (`orpc/procedures.ts`) returns the value, or throws the declared
error for the service's error. The errors every service shares (`SharedError` in
`apps/api/src/errors.ts`) are mapped by `respond` for every procedure; `own` maps only the
module's own errors, and the type checker demands it exactly when the service can return one (and
gives it only those). Give service functions an explicit `Promise<Result<T, A | B>>` return type:
inferred from several `return`s, `respond` sees only part of the error union. `docs/errors.md`
has the whole path and the recipes for a contract error and a shared error.

### Context

`Deps` (`apps/api/src/context.ts`) are the long-lived dependencies: `main.ts` builds the real
ones, tests build their own through `createTestApp({...})`. `Context` is what each handler
receives (today `Context = Deps`; a per-request part such as a session is added as
`Deps & { ... }`). Services take the context, or a `Pick` of the fields they use
(`Pick<Context, "db" | "now">`), so tests can call them with less.

- **Time comes from the context** (`now()`), never from `new Date()` in a service or repo, so a
  test pins it (`createTestApp({ now: () => fixed })`). Writes take `now` and set `createdAt` /
  `updatedAt` from it; do not rely on database defaults or `$onUpdate` for timestamps.
- **Lifecycle** tells the health check the process is draining: `main.ts` flips it on SIGTERM or
  SIGINT, health answers `SERVICE_UNAVAILABLE { reason: "shutting_down" }` so a load balancer
  stops sending traffic, then the server closes.
- A new dependency (a mailer, a client for another service, a queue) is a field of `Deps` with a
  small interface of our own, built in `main.ts`; `createTestApp` gives it a default, and tests
  pass a fake that implements it.

### Environment

`apps/api/src/env.ts` is the only file in the API that reads `process.env`
(`repo/no-process-env`). It parses it with a Zod schema into `Env` and returns
`Result<Env, InvalidEnv>`; `openDatabase()` in `startup.ts`, which the server and `pnpm db:seed` both
start with, stops the process on an error and prints which variables are wrong. Add a variable in
`env.ts`, with a default when development can do without it, document it in `.env.example`, and pass
the parsed value to what needs it. The settings today: `API_PORT` (3001), `DATABASE_URL` (unset:
PGlite), `PGLITE_DATA_DIR` (`<repo>/.data/pglite`). The e2e suite has its own `e2e/src/env.ts`.

## Database

`createDb({ databaseUrl?, dataDir?, limits? })` (`packages/db/src/client.adapter.ts`) returns
`Result<Database, DbUnavailable>` where `Database = { db, driver, migrate(), close() }`:

- `databaseUrl` set: Postgres through `pg` (a pool). The API reads it from `DATABASE_URL`. The
  server must offer PostGIS, and the role must be allowed to turn it on.
- otherwise PGlite (Postgres in WASM, in process), on disk in `dataDir`. `pnpm dev` uses
  `<repo>/.data/pglite` (git-ignored; delete it to start over). No Docker, no port. Only one
  process can open a PGlite directory at a time. Always open one with `openPgliteClient`: a
  directory with PostGIS turned on does not open without the extension.

Both are Postgres 19 with PostGIS 3.7, and a test fails when either is not
(`packages/db/src/postgis.test.ts`). The first migration turns PostGIS on.

**A local directory from before phase 02 must be deleted once** (`rm -r .data/pglite`): it was made
by an older Postgres, and the API stops with "PGlite failed to initialize properly".

To run Korsa on a real server, start the one of `compose.yaml` (Docker; its image is for Intel and
AMD processors only):

```sh
docker compose up --detach --wait
DATABASE_URL=postgres://korsa:korsa@localhost:5433/korsa pnpm db:seed    # once
DATABASE_URL=postgres://korsa:korsa@localhost:5433/korsa pnpm dev
docker compose down    # when done; add --volumes to delete its data
```

`DATABASE_URL` can go in `.env` instead. If port 5433 is taken, set `POSTGRES_PORT`, and the same
port in `DATABASE_URL`.

**A server that accepts and never answers** (paused, or cut off from the network) counts as
unavailable too. `createDb({ limits })` says how long a query of `db` waits: `connectMs` for a
connection, then `queryMs` for the answer. The API sets 3 s each (`apps/api/src/main.ts`), so it
answers `SERVICE_UNAVAILABLE` after 6 s at most, before the web app gives up on it (8 s,
`docs/react.md`, "Data and speed"): keep that order when you change either. Migrations and
`pnpm db:seed` have no limit. A request that needs longer needs another design, not a higher limit.

`Db` is the Drizzle database type repos take. The API and `pnpm db:seed` run `migrate()` first;
there is no separate migrate command. Migrations live in `packages/db/migrations/`, generated by
`pnpm -C packages/db generate` from `packages/db/src/schema/`
(recipe: `docs/architecture.md`, "Recipe: a table and its first migration"). Read each generated
migration and commit it; never edit one that has run anywhere else.

### Seeding

`pnpm db:seed` applies pending migrations, then runs the seeders of `packages/db/src/seeders/` in
order. Today there is one: the 26 stations of `research/grands-taxis/rabat-sale-temara.geojson`,
real starting data that no rider has verified yet. Run it once in a new checkout, and once in
production.

- **Stop `pnpm dev` first** when you use PGlite. Only one process can open its directory, and
  nothing warns you: the command looks as if it worked, but two processes writing to the same files
  can damage them.
- It uses the API's settings: PGlite in `.data/pglite`, or the server `DATABASE_URL` names.
- It is safe to run again. It skips a station whose OpenStreetMap address is already there, and
  never updates or deletes one.
- It checks the whole file, then adds all of it or nothing. When a record is wrong, it names it and
  exits with 1.

Migrations never add content, the API never seeds, and a database that was never seeded has no
stations. To add a seeder: `docs/architecture.md`, "Recipe: a seeder".

### Stations

`packages/db/src/schema/stations.ts` has the fields of `Station` in `@korsa/domain`. A position is a
PostGIS point: `x` is the longitude, `y` the latitude. Its index covers `position::geography`, which
measures in metres; a search by distance must use the same cast to benefit from it.

`stations.list` (`apps/api/src/modules/stations/`) takes no input and returns them all, sorted by ID:
the order in which they were added, so that of the seeded file. Its repo names the coordinates `lng`
and `lat`, and nothing outside `packages/db` and that repo sees `x` and `y`. The web app reads the
stations only from there and has no copy to fall back on.

### Repos

A repo function takes `db` first and only queries; the service decides what the answer means.
`tryQuery` (`@korsa/db`) sorts what a query can throw in three:

- a declared constraint rejected the write: `Err<ConstraintViolation>`, `{ type:
  "unique_violation" | "foreign_key_violation" | "check_violation" | "not_null_violation",
  constraint, table, detail }`;
- the database cannot be reached (connection refused or lost, server shutting down) or does not
  answer in time: `Err<DbUnavailable>`, `{ type: "db_unavailable", cause }`;
- anything else (SQL error, missing table, a bug): a defect, rethrown. Do not catch it; `app.ts`
  logs it and answers 500.

Put every query whose failure the caller should see through `tryQuery` (reads too: a read on a
database that is down should answer `SERVICE_UNAVAILABLE`, not 500). A repo maps the result to
errors of its own, with `unavailable()` and `unexpected()` for what no caller can act on
(`apps/api/src/modules/stations/stations.repo.ts` is a read; this is a write):

```ts
import {
  notes,
  NOTES_TITLE_UNIQUE,
  tryQuery,
  type Db,
  type NoteRow,
  type QueryFailure,
} from "@korsa/db";
import { err, ok, type Err, type Result } from "@korsa/result";
import { unavailable, unexpected, type Unavailable, type Unexpected } from "../../errors.ts";

export type TitleTaken = { readonly type: "title_taken" };

/** What no caller here expects: the database is down, or a constraint nobody maps. */
const otherwise = (failure: QueryFailure): Err<Unavailable | Unexpected> =>
  failure.type === "db_unavailable"
    ? unavailable("database_unavailable")
    : unexpected(failure.constraint);

export async function insertNote(
  db: Db,
  row: { readonly title: string; readonly body: string },
  now: Date,
): Promise<Result<NoteRow, TitleTaken | Unavailable | Unexpected>> {
  const inserted = await tryQuery(() =>
    db
      .insert(notes)
      .values({ ...row, createdAt: now })
      .returning(),
  );
  if (!inserted.ok) {
    const failure = inserted.error;
    if (failure.type === "unique_violation" && failure.constraint === NOTES_TITLE_UNIQUE)
      return err({ type: "title_taken" });
    return otherwise(failure);
  }
  const [note] = inserted.value;
  return note === undefined ? unexpected("notes: insert returned no row") : ok(note);
}
```

(`notes` is an example; the one table today is `stations`.)

- **Compare `constraint` with the constant the schema exports** (`NOTES_TITLE_UNIQUE`), never a
  string literal, and check `failure.type` first: `DbUnavailable` has no `constraint`.
- **Missing is `undefined`.** A row looked up by its key and not there, and an update or delete
  that matched no row, return `undefined` (or `ok(undefined)`); the service decides what that
  means (usually a `not_found` error).
- **Never show `detail` to users**: it is Postgres' own text and can contain other users' data.
- **Rows are schema-inferred**: export `typeof notes.$inferSelect` from the schema file.

### Transactions and locking (not built yet)

The only write today is one statement (a seeder's insert), so there is no transaction helper.
When the first write that needs one arrives, add it to `packages/db` as an adapter,
because Drizzle signals a rollback by throwing:

- **`inTransaction(db, async (tx) => Result)`**: the callback returns a `Result`; an `Err` rolls
  back (Drizzle's own `db.transaction` would commit it), a throw too. Implement it in
  `packages/db/src/transaction.adapter.ts` by throwing a private symbol inside `db.transaction`
  and returning the `Err` outside; export it from `packages/db/src/index.ts`. Use `tx`, not `db`,
  for every query inside.
- A failed statement aborts a Postgres transaction, so after a `tryQuery` failure inside one,
  return the `Err` at once.
- **A check followed by a write races** another request doing the same unless both take the same
  lock in the same transaction. Check and write in one transaction, under a row lock
  (`select ... for update`, or `for no key update` when inserts that only reference the row
  should not wait). A conditional write (`update ... where status = 'pending'`) needs no lock:
  the row count is the answer.
- **One lock order** for the whole API (for example: the parent row, then children by ID), so two
  requests never deadlock. Write it down here when you choose it.
- PGlite has one connection, so races cannot show there. Every invariant that depends on a lock
  gets a test that runs only on real Postgres and is checked to fail with the lock removed
  (`pnpm test:postgres`, `docs/testing.md`).

## Tests

API tests call the real app in process: no port, no mocks.

```ts
import { isDefinedError, safe } from "@orpc/client";
import { describe, expect, it } from "vite-plus/test";
import { createTestApp } from "../../testing/test-app.ts";

it("returns the declared SERVICE_UNAVAILABLE error while shutting down", async () => {
  const t = await createTestApp({ lifecycle: { isShuttingDown: () => true } });
  const [error] = await safe(t.client.system.health());
  expect(isDefinedError(error)).toBe(true);
  expect(error).toMatchObject({ code: "SERVICE_UNAVAILABLE", data: { reason: "shutting_down" } });
});
```

- `t.client` is a typed oRPC client (`ApiClient`) whose `fetch` is `app.fetch`: HTTP, the
  serializer and the declared errors are all real.
- `createTestApp({...})` takes overrides for `Deps` (`now`, `lifecycle`, `db`) so a test pins
  time, simulates shutdown, or takes the database away (`db: unreachableDb()` from
  `@korsa/db/testing`, which every query fails with `db_unavailable`).
- It calls `createTestDb()` from `@korsa/db/testing`: every call empties the worker's database
  (about 1 ms). Call `createTestApp()` in every test, never share one across tests, never use
  `.concurrent`; `apps/api` and `packages/db` run Vitest with `isolate: false` to keep one
  database per worker (`docs/testing.md`).
- Test one declared error per test, by its code and data (`isDefinedError(error)`, then
  `toMatchObject({ code, status, data })`). Invalid input is answered `BAD_REQUEST` before the
  handler runs; one test of it per procedure is enough.
- Repo-level tests can use `createTestDb()` directly (`packages/db/src/query.adapter.test.ts`).

## Recipe: authentication (not built yet)

There are no users yet. Phase 05 ([issue 5](https://github.com/MouadBNL/korsa/issues/5)) adds them with Better Auth:

1. **Pick the library and wrap it.** Mount its HTTP handler in `app.ts` (for example on
   `/api/auth/*`) and add the path to the web dev server's proxy in `apps/web/vite.config.ts`
   (`proxy`, next to `/rpc`). Every call into its server API that can throw goes through an
   adapter (`apps/api/src/auth/*.adapter.ts`) that names the error codes it expects and returns
   them as tagged errors; any other rejection is a defect.
2. **Resolve the session per request** in `app.ts` and add it to `Context` as
   `session: Session | null` (`Context = Deps & { session }`). Services never read cookies or
   headers.
3. **A procedure base** in `apps/api/src/orpc/procedures.ts`: an oRPC middleware, declared with
   the errors it can return (`.errors({ UNAUTHORIZED })`), that turns `session === null` into
   `UNAUTHORIZED` and otherwise calls `next({ context: { user } })`. Export the context type it
   produces (`SignedInContext = Context & { user }`) for services. A base typed with its errors
   only compiles on a procedure whose contract declares them, so declare `UNAUTHORIZED` once in
   `packages/contracts/src/errors.ts` and list it in those procedures.
4. **Handlers** use it: `os.thing.get.use(authenticated).handler(...)`.
5. **Tests**: `createTestApp()` gains `signUp()` returning a user with a signed-in client; hash
   passwords cheaply in tests so a sign-up costs milliseconds.
6. **A refusal table**: one test that lists every procedure of the contract (typed from it, so a
   new procedure does not compile until listed) and calls each signed out, expecting
   `UNAUTHORIZED` or the public answer.

## Recipe: permissions (not built yet)

When different users may do different things:

1. **One pure function, shared.** A pure package (`packages/permissions`, added to
   `PURE_PACKAGES` in `vite.config.ts`) exports `can(access, action, resource)` returning
   `{ allowed: true }` or `{ allowed: false, reason }`, with `reason` from a closed list.
   `access` is a snapshot of the caller's roles, loaded once per request. The API enforces with
   it; the web gates controls with the same function, so the two cannot disagree. Type each
   action with its resource so `can(access, "thing.update", otherThing)` does not compile.
2. **The policy as tables.** Test `can()` with one table per role and action, checked against
   every combination; the test is the readable policy.
3. **Permission before any other check.** A service checks `can()` before validating anything
   that reads state, before a quota, before a conflict: a caller who may not act learns nothing
   about the data.
4. **Hidden answers like missing.** A row the caller may not see is answered `NOT_FOUND`, exactly
   as a row that does not exist, so callers cannot probe for existence. `FORBIDDEN` is for what
   they can see but not change.
5. **Lists filter in SQL.** Turn the visibility rules into `WHERE` conditions, never filter in
   memory; a property test generates data, filters it in the database and compares with
   `can(access, "<entity>.view", row)`.
6. **Check and write in one transaction.** When the permission depends on a row another request
   can change (a role, a membership), lock it, read it again under the lock, check, write (see
   "Transactions and locking").
7. **Errors.** `FORBIDDEN { reason }` is a shared contract error (`docs/errors.md`, "Recipe: a
   shared error"); `respond` maps a `{ type: "forbidden", reason }` service error to it.

## Recipe: live updates (not built yet)

When clients must see other users' changes without reloading:

1. **A stream procedure** in the contract (an oRPC event iterator) per subscriber, with its event
   union declared there, so the client's handler is an exhaustive switch over it.
2. **Every mutation publishes.** A service calls `context.events.publish(scope, change)` after its
   write committed, never before. Add a contract-wide test that lists every procedure (typed from
   the contract) as a read, a mutation with a call that must publish, or a mutation that changes
   nothing a client keeps, with the reason; a new procedure does not compile until it is listed.
3. **Who receives what is decided per subscriber, in one place**, with the same `can()` as
   everything else, never in the service. A change that alters the subscriber's own access tells
   them to refetch everything (`resync`) rather than computing a delta; no event ever names a row
   the subscriber could not load.
4. **Bounded queues.** A slow subscriber gets a `resync` instead of an unbounded backlog;
   publishing never waits for a subscriber; a heartbeat lets the client tell a dead connection
   from a quiet one, and it reconnects with backoff and a `resync`.
5. **Out of order is normal.** Two writes that waited for each other's locks can publish in either
   order: carry a version per row and drop older ones.
6. **One process first.** An in-process hub is enough for one API process; with several, `publish`
   also sends the change to the others (Postgres `NOTIFY` per scope, or an outbox table) and each
   process filters for its own subscribers. Services do not change.
