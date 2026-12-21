# Start from the project template, and keep its oRPC

Several AI models will write Korsa across many separate sessions, so conventions have to be
checked by tools. Mouad's own project template already does that: custom lint rules, package
boundaries, errors as values, and a canary that proves each rule still fires. We copied it in once,
without its history. There is no link back, and changes to it do not flow here.

The first proposal named tRPC. The template's oRPC gives the same end-to-end types, and its
contract lives in a package of its own (`packages/contracts`), so the web and the future mobile
app are typed without importing the server.

## Considered options

- **Scaffold from scratch**: rebuilds the same guardrails for no gain.
- **Replace oRPC with tRPC**: a rewrite of working, tested plumbing with no benefit we could name.

## Consequences

The conventions were written for a browser app. Expo needs its own rules in phase 12.
