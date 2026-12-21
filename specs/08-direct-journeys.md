# 08 · Compare direct taxi journeys

**Requires** — A working pedestrian router from phase 03 and eligible connections from phase 07. Use labelled fictional connections for repeatable tests.

**Build** — Choose an origin and destination on the web map. Find directional services, check actual walks to the queue and from the drop-off, and show distinct options side by side. Include walking distance and time, fare per seat, waiting information, freshness and where to board. Show gaps in street geometry explicitly. Keep rider preferences visible.

**Prove it**

- [ ] A longer walk with a cheaper fare and a shorter walk with a higher fare both appear. Selecting either highlights its own legs.
- [ ] Reversing A → B gives no ride without reverse evidence. Exclude an inaccessible queue, an unreachable final walk and a disputed pickup.
- [ ] A departure when full with unknown wait has no exact arrival time. An unknown fare cannot win on price.
- [ ] A search with no coverage explains what is missing and offers a way to report a connection.

**Stop** — Direct rides only. Follow the [handoff rules](README.md#handoff-rules).
