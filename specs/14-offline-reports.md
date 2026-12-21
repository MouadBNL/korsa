# 14 · Save and retry a contribution offline

**Requires** — Phase 13 submissions and server-side retry protection.

**Build** — Use Expo SQLite to persist pending submissions tied to their account and original submission ID. Let riders see, retry and discard unsent reports. Resume sending after connectivity and the correct session return. Distinguish pending, accepted and rejected reports.

**Prove it**

- [ ] Open a ride form, enable airplane mode, save a report, kill the app and reopen. The report is still pending.
- [ ] Reconnect and simulate a lost acknowledgement after the server accepts the request. Retry with the same ID. One observation exists and the local item clears.
- [ ] Signing into another account neither exposes nor uploads the first rider’s draft. A rejected report remains available to its author for correction.

**Stop** — No offline routing, map downloads or full database synchronization. Follow the [handoff rules](README.md#handoff-rules).
