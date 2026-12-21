# Korsa delivery plan

Each phase is one independently demonstrable change, specified in a GitHub issue. The issue number is the phase number. Start with **[01 · Explore the pilot map](https://github.com/MouadBNL/korsa/issues/1)**. Later specs are proposals that can change as we learn from each demo. The foundation (workspace, checks, API and web app with a health check) is in place from the project template, so no phase sets it up. The first usable community map arrives at 07, the web planner at 11 and the field pilot at 16.

[The issues](https://github.com/MouadBNL/korsa/issues) hold each spec, its status and what blocks it. This page only gives the overview.

| Phase                                                                 | What you can try at the end                                        |
| --------------------------------------------------------------------- | ------------------------------------------------------------------ |
| [01 · Pilot map](https://github.com/MouadBNL/korsa/issues/1)          | Inspect all 26 candidate taxi stands in a browser.                 |
| [02 · Station API](https://github.com/MouadBNL/korsa/issues/2)        | Import the points twice and see the same map backed by PostGIS.    |
| [03 · Walking access](https://github.com/MouadBNL/korsa/issues/3)     | Compare the walks to two pins across a railway.                    |
| [04 · Local search](https://github.com/MouadBNL/korsa/issues/4)       | Find the same place using Arabic, French or Darija.                |
| [05 · New places](https://github.com/MouadBNL/korsa/issues/5)         | Sign in and pin a missing queue.                                   |
| [06 · Ride reports](https://github.com/MouadBNL/korsa/issues/6)       | Report a one-way ride from memory.                                 |
| [07 · Independent checks](https://github.com/MouadBNL/korsa/issues/7) | Have another rider confirm the pickup and dispute the price.       |
| [08 · Direct journeys](https://github.com/MouadBNL/korsa/issues/8)    | Compare direct rides with walks at both ends.                      |
| [09 · Transfers](https://github.com/MouadBNL/korsa/issues/9)          | Discover a trip nobody submitted as a whole.                       |
| [10 · Route sketches](https://github.com/MouadBNL/korsa/issues/10)    | Trace a known route through landmarks and review a variant.        |
| [11 · Roadside pickups](https://github.com/MouadBNL/korsa/issues/11)  | Compare a queue with reachable roadside boarding points.           |
| [12 · Mobile planner](https://github.com/MouadBNL/korsa/issues/12)    | Run a web search on a phone and compare the choices.               |
| [13 · Mobile reports](https://github.com/MouadBNL/korsa/issues/13)    | Submit and check a ride from a phone.                              |
| [14 · Offline reports](https://github.com/MouadBNL/korsa/issues/14)   | Save a report in airplane mode, restart and sync it once.          |
| [15 · GPS recording](https://github.com/MouadBNL/korsa/issues/15)     | Record, trim and share a route without publishing a private trace. |
| [16 · Field pilot](https://github.com/MouadBNL/korsa/issues/16)       | Check whether a new rider can complete a real journey unaided.     |

## Running a phase in a fresh session

[AGENTS.md](../AGENTS.md) has the working rules and [GLOSSARY.md](../GLOSSARY.md) the vocabulary. Use the chosen spec and the relevant existing code. Read the [brief](../BRIEF.md) or [architecture](../ARCHITECTURE.md) only to resolve a specific question. The previous conversation and the full set of specs are unnecessary.

> Implement only issue #1. Follow the handoff rules in specs/README.md. Run the checks, give me the demo steps, then stop.

Replace the number each time. Start a phase only when nothing blocks it and it is labelled `ready-for-agent`. Split an oversized phase into tickets, each ending in a working demo, before starting it. Keep future phases out of the current implementation.

## Handoff rules

1. Use clearly labelled synthetic trips in tests. The 26 imported points are unverified. Do not invent real services to complete a demo.
2. Exercise the success and failure cases in the selected spec. Run existing relevant regressions. Keep the checks reproducible locally.
3. Comment a short **Handoff** on the spec issue with run commands, test results, demo steps and any unresolved issue. Tick the acceptance checks that pass. Leave the issue open while any check is unverified, and name it.
4. Close the issue once every check passes and Mouad has seen the demo. Then review the next unblocked phase with Mouad, update its spec with what we learned and label it `ready-for-agent`. Stop before implementing it. The handoff should let a new session reproduce the result without reading a transcript.

Driving comparisons, scheduled transit feeds and expansion to Casablanca and Kénitra get their own specs after the pilot. Keep those decisions open until we know the quality of the local data.
