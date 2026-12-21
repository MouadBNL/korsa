# 13 · Contribute from a phone

**Requires** — The phase 12 mobile client and existing sign-in, submission and verification APIs.

**Build** — Sign in on mobile, select or pin a queue, report an endpoint ride and confirm or correct a single existing fact. Reuse the web contribution rules. Make a quick roadside boarding report possible without recording a trace.

**Prove it**

- [ ] Rider A submits a ride on mobile. Rider B sees it on the web and confirms it. Reload mobile and check that the change appears.
- [ ] A using both devices still counts once. A fare correction leaves confirmed boarding details intact.
- [ ] Sign out and verify public browsing still works. A failed submit preserves the editable draft while the form is open.

**Stop** — Online submissions only. Leave drawing on the web for now. Follow the [handoff rules](README.md#handoff-rules).
