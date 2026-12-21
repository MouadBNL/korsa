# Own backend on PostgreSQL and PostGIS, without Supabase

Korsa's core is spatial queries, rules about which reports to trust, and journey composition. We
want that logic in typed code we control, so we run our own Hono API on PostgreSQL with PostGIS.

## Considered options

- **Supabase**: hosted Postgres with sign-in and storage included, and quicker at first. It would
  put a second platform and its own access rules next to an API we need anyway.

## Consequences

We own sign-in (Better Auth, phase 05), backups and hosting. PostGIS only narrows down nearby
candidates. Walking times come from a street router, because a pickup 80 m away can be a
20-minute walk across a railway.
