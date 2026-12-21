# 07 · Check one detail at a time

**Requires** — Phase 06 reports and two separate local rider accounts.

**Build** — Show the source and last confirmation for each detail. Let a rider confirm, dispute or correct it. Keep observation history and derive the currently usable connections on the server. Test the pilot rule of two distinct contributors per claim. A precise departure, arrival and direction all need independent support. Allow a rider to withdraw a mistaken report and recompute the result.

**Prove it**

- [ ] Rider A reporting twice leaves one contributor. An OSM seed never counts as a rider. Rider B confirming the direction and both endpoints makes the test connection usable.
- [ ] B disputes the fare. Keep the connection and flag the price. Dispute the pickup instead and exclude that boarding option. Withdrawing the mistaken dispute restores the prior state if still supported.
- [ ] Both sessions see the same result after refreshing. A client cannot directly promote a report to confirmed.

**Stop** — Demonstrate a community-maintained map before adding journey search. Follow the [handoff rules](README.md#handoff-rules).
