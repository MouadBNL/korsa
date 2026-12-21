# 01 · Explore the pilot map

**Outcome** — Open Korsa in a browser, find a stand and inspect what the source actually says about it.

**Starting point** — The workspace and `apps/web` exist and show a health check. Use the [local GeoJSON](../research/grands-taxis/rabat-sale-temara.geojson) and the [research map](../research/grands-taxis/rabat-sale-temara.html) as a visual reference. Read the GeoJSON directly. Leave the research files intact.

## Build

- Add the map as a feature in `apps/web`, following the web feature recipe in [docs/architecture.md](../docs/architecture.md). Add MapLibre GL JS. The map replaces the index screen. Move the health check to its own route so its tests and browser journey keep working.
- Open on Rabat with switches for Salé, Témara and all three cities. Fit the selected points. Keep a browsable list in sync with the map and make nearby pins individually selectable.
- Show the source name, Arabic and French labels where present, city, nearby street, coordinates and OSM link. Label unnamed points explicitly. Distinguish approximate area centres from mapped nodes. A name hint is separate from verification status.
- Preserve OSM attribution. Document the basemap configuration. The local point data, list and selection must remain usable without paid credentials or a tile response.

## Acceptance checks

- [ ] From a clean install, start the web app using the documented command. `pnpm check` and `pnpm e2e` pass, with a new browser journey for finding and opening a stand.
- [ ] Automated fixture checks count 26 unique source URLs, split 13 Rabat, 9 Salé and 4 Témara. Name hints total 7 grand/shared, 3 petit and 16 unknown. All remain unverified.
- [ ] Select Rabat 10 and 11 independently. Both are near Avenue Ibn Rochd. Only 11 has a grand taxi name hint. Selection works from both the map and the keyboard-accessible list.
- [ ] Switch to Salé. The Rabat selection clears, and point 19 shows its Arabic name. All cities restores 26 entries.
- [ ] Block the basemap request. The list still opens station details and the app explains the missing map background.

**Stop here.** No new API procedure, database table, accounts, mobile app, contribution tools or routing. Follow the [handoff rules](README.md#handoff-rules).
