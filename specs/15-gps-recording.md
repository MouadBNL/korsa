# 15 · Share a reviewed GPS path

**Requires** — Route review from phase 10 and mobile submissions through phase 14.

**Build** — Offer explicit start and stop controls for a foreground ride recording. Keep the recording on the device while the rider reviews, trims or discards it. Submit only the approved path with GPS provenance. Use existing variant review and offline retry rules. Mark interruptions and flag implausible jumps or duplicate traces for review.

**Prove it**

- [ ] Replay a synthetic trace on a device or simulator. Trim both ends. Inspect the request and persisted record to verify omitted locations and original sample timestamps never leave the device.
- [ ] Discarding sends nothing. Denied permission preserves manual entry. Interrupting recording must not silently fill the missing section.
- [ ] Review the submitted path on the web. A sketch and recording from one account count once. A trace cannot verify fares or roadside boarding by itself.

**Stop** — No background collection or public raw traces. Record the replay procedure and any untested hardware behavior in the [handoff](README.md#handoff-rules).
