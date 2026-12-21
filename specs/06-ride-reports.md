# 06 · Report a ride from memory

**Requires** — Phase 05 contributor identity, queues and retry protection.

**Build** — On the web, report a boarding point and either a known destination or a rough local name. Accept optional drop-off, per-seat fare in MAD, observed wait and departure rule. Record dated observations for each fact so they can be checked separately. Show the report on the departure point’s detail view.

**Prove it**

- [ ] Submit a fictional A → B ride from the test fixtures. It appears as reported in that direction only, with no invented street path, intermediate pickup or return ride.
- [ ] A rough destination stays available for refinement. It cannot become a precise drop-off by matching text alone.
- [ ] A missing wait stays unknown. Reject negative fares. A duplicate submit creates no additional evidence.

**Stop** — Reports are visible for review only. No itinerary suggestions. Follow the [handoff rules](README.md#handoff-rules).
