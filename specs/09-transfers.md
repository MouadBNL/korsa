# 09 · Compose a journey with one transfer

**Requires** — Phase 08 direct journeys and walking checks.

**Build** — Combine two independently reported rides at query time. Check the walk between alighting and the next queue. Present the transfer instructions and per-leg evidence next to direct alternatives. Combine duplicate results and exclude loops. Compute totals only from known components.

**Prove it**

- [ ] Given independently confirmed A → B and C → D, plus a valid B → C walk, a search from A to D finds the combination without a saved A → D itinerary.
- [ ] Remove the crossing that makes B → C walkable. The transfer disappears even when both services pass nearby. The direct alternative remains.
- [ ] One unknown fare yields a partial breakdown, never a falsely complete total. A cheaper transfer and a more expensive direct ride can both appear.

**Stop** — No journeys with two or more transfers and no general graph engine. Follow the [handoff rules](README.md#handoff-rules).
