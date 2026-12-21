# 12 · Take the planner onto a phone

**Requires** — The station search and journey API through phase 11.

**Build** — Introduce `apps/mobile` with Expo, React Native and a MapLibre development build. Reuse the typed API, domain schemas and TanStack Query. Search by name or pin, browse stations, compare journeys and inspect individual legs. Allow manual starting points without location access.

**Prove it**

- [ ] Run on a phone or emulator. The same test query and data revision return matching web and mobile options, including a transfer and a roadside warning.
- [ ] Select an Arabic result and read its directions on a narrow screen. Denying location permission still permits a complete manual search.
- [ ] A failed API request can be retried without losing the selected points. No raw trace appears in a shared search.

**Stop** — Read-only mobile experience. Record the tested platform, build and device-to-API setup in the [handoff](README.md#handoff-rules).
