# 11 · Compare roadside boarding with a queue

**Requires** — Phase 10 confirmed directional paths and phase 09 journey search.

**Build** — Let riders identify and check specific boarding spots or stretches along a path. Record pickup and drop-off separately for each direction. Compare several possible access points on confirmed stretches using the pedestrian router. Distinguish roadside availability and waits from queue waits. Keep the queue as an alternative.

**Prove it**

- [ ] A verified path alone yields no roadside option. Independent boarding evidence enables it for the reported direction and stretch only. Drop-off evidence alone does not.
- [ ] Reuse the phase 03 railway test on a single path with two potential access points. A more distant point with a shorter walk survives. A wrong-side arrival and a pickup after the intended drop-off are rejected.
- [ ] Show both a reachable queue and a useful roadside option. Mark uncertain seat availability. Never copy the station wait onto a roadside pickup.

**Stop** — No live vehicle tracking or seat prediction. Follow the [handoff rules](README.md#handoff-rules).
