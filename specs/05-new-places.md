# 05 · Add a missing queue

**Requires** — Phase 04 search and the station API.

**Build** — Keep browsing public. Use Better Auth for a local test sign-in flow, following the authentication recipe in [docs/backend.md](../docs/backend.md). Let a signed-in rider drop a pin, select an existing station or suggest a new one, and describe a queue using a name or landmark. Suggest nearby matches before submission. Store the contributor from the server session, observation time, provenance and a stable submission ID. New pins start unverified.

**Prove it**

- [ ] Browse signed out. An unauthenticated write fails at the API. Sign in and place a new queue. A second session can see the pending pin after reload.
- [ ] Two nearby queues can remain separate. Retrying the same submission creates one report. Reimporting the OSM data preserves community pins.
- [ ] Cancelling a draft leaves the network unchanged. Public map data contains no private account details.

**Stop** — No fares, routes or confirmation votes. Include a repeatable local sign-in procedure in the [handoff](README.md#handoff-rules).
