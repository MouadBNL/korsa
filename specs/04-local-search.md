# 04 · Find a place by its local names

**Requires** — Phase 02 station data and typed web query.

**Build** — Search station names, city names, aliases and nearby streets. Keep original display names alongside normalized search values. Use explicit aliases across scripts. Allow callers to tell a street match from a station name. Focus the chosen result on the map.

**Prove it**

- [ ] With the pilot aliases loaded, `Salé`, `Sale`, `Sla` and `سلا` find the same nine Salé entries. `Témara` and `تمارة` find four.
- [ ] Searching `تالوين` finds point 19. Searching Ibn Rochd keeps Rabat points 10 and 11 distinct.
- [ ] Clear an unsuccessful query and recover the previous city selection. Arabic labels retain their reading order.

**Stop** — No public alias editing or general address geocoder. Follow the [handoff rules](README.md#handoff-rules).
