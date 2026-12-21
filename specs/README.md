# Korsa delivery plan

Each numbered spec is one independently demonstrable change. Start with **[01 · Explore the pilot map](01-pilot-map.md)**. Later specs are proposals that can change as we learn from each demo. The foundation (workspace, checks, API and web app with a health check) is in place from the project template, so no phase sets it up. The first usable community map arrives at 07, the web planner at 11 and the field pilot at 16.

| Phase                                               | What you can try at the end                                        | Status  |
| --------------------------------------------------- | ------------------------------------------------------------------ | ------- |
| [01 · Pilot map](01-pilot-map.md)                   | Inspect all 26 candidate taxi stands in a browser.                 | Ready   |
| [02 · Station API](02-station-api.md)               | Import the points twice and see the same map backed by PostGIS.    | Planned |
| [03 · Walking access](03-walking-access.md)         | Compare the walks to two pins across a railway.                    | Planned |
| [04 · Local search](04-local-search.md)             | Find the same place using Arabic, French or Darija.                | Planned |
| [05 · New places](05-new-places.md)                 | Sign in and pin a missing queue.                                   | Planned |
| [06 · Ride reports](06-ride-reports.md)             | Report a one-way ride from memory.                                 | Planned |
| [07 · Independent checks](07-independent-checks.md) | Have another rider confirm the pickup and dispute the price.       | Planned |
| [08 · Direct journeys](08-direct-journeys.md)       | Compare direct rides with walks at both ends.                      | Planned |
| [09 · Transfers](09-transfers.md)                   | Discover a trip nobody submitted as a whole.                       | Planned |
| [10 · Route sketches](10-route-sketches.md)         | Trace a known route through landmarks and review a variant.        | Planned |
| [11 · Roadside pickups](11-roadside-pickups.md)     | Compare a queue with reachable roadside boarding points.           | Planned |
| [12 · Mobile planner](12-mobile-planner.md)         | Run a web search on a phone and compare the choices.               | Planned |
| [13 · Mobile reports](13-mobile-reports.md)         | Submit and check a ride from a phone.                              | Planned |
| [14 · Offline reports](14-offline-reports.md)       | Save a report in airplane mode, restart and sync it once.          | Planned |
| [15 · GPS recording](15-gps-recording.md)           | Record, trim and share a route without publishing a private trace. | Planned |
| [16 · Field pilot](16-field-pilot.md)               | Check whether a new rider can complete a real journey unaided.     | Planned |

## Running a phase in a fresh session

[AGENTS.md](../AGENTS.md) has the working rules and [GLOSSARY.md](../GLOSSARY.md) the vocabulary. Use the chosen spec and the relevant existing code. Read the [brief](../BRIEF.md) or [architecture](../ARCHITECTURE.md) only to resolve a specific question. The previous conversation and the full set of specs are unnecessary.

> Implement only specs/01-pilot-map.md. Follow the handoff rules in specs/README.md. Run the checks, give me the demo steps, then stop.

Replace the filename each time. Work in order unless the spec's prerequisites already exist. Split an oversized phase at a working demo before starting it. Keep future phases out of the current implementation.

## Handoff rules

1. Use clearly labelled synthetic trips in tests. The 26 imported points are unverified. Do not invent real services to complete a demo.
2. Exercise the success and failure cases in the selected spec. Run existing relevant regressions. Keep the checks reproducible locally.
3. Append a short **Handoff** to that spec with run commands, test results, demo steps and any unresolved issue. Update its row here to **Done** only when the checks pass. Use **Partial** for unverified work and identify the missing check.
4. Mark the next planned phase **Ready** when its prerequisites are met. Stop before implementing it. The handoff should let a new session reproduce the result without reading a transcript.

Driving comparisons, scheduled transit feeds and expansion to Casablanca and Kénitra get their own specs after the pilot. Keep those decisions open until we know the quality of the local data.
