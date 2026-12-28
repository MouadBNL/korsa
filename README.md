# Korsa

A community-built journey planner for Morocco that treats grand taxis as public transport: which
queue to join, what to ask for, what a seat costs and where to get off. The pilot covers Rabat,
Salé and Témara.

The app shows a map of the 26 possible stations OpenStreetMap has for the pilot area, none of them
confirmed by a rider yet ([phase 01, the pilot map](https://github.com/MouadBNL/korsa/issues/1)).
Its address holds the position of the map and the open station, so a link opens the same view.
`/system` shows whether the API is up.

## Quick start

Needs [Vite+](https://viteplus.dev) (`vp`), which provides the pinned Node and pnpm. No database
server and no Docker: the API runs on PGlite (Postgres 19 with PostGIS, in process) in
`.data/pglite` unless `DATABASE_URL` is set.

```sh
vp install     # dependencies, and the pre-commit hook
pnpm db:seed   # fills the database with the 26 stations; once per checkout
pnpm check     # format, lint, types, boundaries, tests, dead code, duplicates
pnpm dev       # web on http://localhost:5173, API on :3001
```

`pnpm db:seed` is safe to run again: it never changes or deletes a station. Stop `pnpm dev` before
you run it ([why](docs/backend.md#seeding)).

`pnpm e2e` runs the browser journeys and needs Playwright's Chromium once:
`pnpm -C e2e exec playwright install chromium`. Ports, `DATABASE_URL` and the
address of the map background are in `.env.example`; copy it to `.env` to change them.

If the API stops with "PGlite failed to initialize properly", your `.data/pglite` is from before
phase 02 and an older Postgres. Delete it once: `rm -r .data/pglite`.

To run Korsa on a real Postgres server instead, start the one of `compose.yaml` (Docker):
[docs/backend.md](docs/backend.md#database) has the commands.

## Where to read what

| Question                                  | File                                         |
| ----------------------------------------- | -------------------------------------------- |
| What are we building, and for whom?       | [BRIEF.md](BRIEF.md)                         |
| What comes next, and what is done?        | [specs/README.md](specs/README.md)           |
| What does this word mean?                 | [GLOSSARY.md](GLOSSARY.md)                   |
| Why was it decided this way?              | [docs/adr/](docs/adr/README.md)              |
| What is the system made of?               | [ARCHITECTURE.md](ARCHITECTURE.md)           |
| Where does this code go, and how?         | [docs/architecture.md](docs/architecture.md) |
| Which rule failed, and why does it exist? | [docs/conventions.md](docs/conventions.md)   |
| What data do we have?                     | [research/](research/grands-taxis/README.md) |
| How should an AI agent work here?         | [AGENTS.md](AGENTS.md)                       |

## Stack

Vite+ monorepo with pnpm, strict TypeScript, oxlint, oxfmt, Knip, jscpd, Vitest and Playwright.
API: Node, Hono, oRPC, Drizzle on Postgres 19 with PostGIS 3.7 (a server, or PGlite in process).
Web: React 19 with the React Compiler, TanStack Router and Query, Tailwind v4, Base UI, MapLibre.
Better Auth and Expo arrive with the phases that need them.
