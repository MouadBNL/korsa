# 03 · Test walking access across barriers

**Requires** — The phase 02 API and web map. This is a developer experiment, independent of the existence of confirmed taxi services.

**Build** — Pick a starting point and two potential pickups on the map. Compare straight-line distances with pedestrian times, distances and paths from a replaceable street router. Try Valhalla first. Use PostGIS for proximity only. Inspect where each route actually ends. Keep the experiment separate from public taxi recommendations.

**Prove it**

- [ ] On a controlled railway fixture, the pin 80 m away requires a 20-minute detour. The pin 400 m away takes six minutes and wins on walking time. Removing the crossing makes the first walk unreachable.
- [ ] A result ending on the wrong side of a divided road without a crossing is rejected. Router failure displays unavailable walking information.
- [ ] Run a real Rabat-area example near a railway or divided road. Save reproducible public test pins, router configuration, path evidence and a keep-or-reconsider decision. Synthetic timings alone cannot establish local coverage.

**Stop** — No taxi composition. If the real test fails, document the gap and resolve the routing choice before phase 08. Follow the [handoff rules](README.md#handoff-rules).
