# Korsa architecture proposal

The [product brief](BRIEF.md) describes the rider experience. This is the proposed structure for the Rabat, Salé and Témara pilot. The [phase roadmap](specs/README.md) defines when each part is introduced, the [decision records](docs/adr/README.md) say why, and the [code architecture](docs/architecture.md) says where code goes.

**Today** the workspace has the API, the web app and the shared packages, with one health check running through them, a database that `pnpm db:seed` fills with the pilot's stations, and a map that still reads them from a file. Everything else about taxis and accounts below is still to be built.

## One TypeScript workspace

| Path                     | Responsibility                                                                                        | Built with                                                                                                                  |
| ------------------------ | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `apps/web`               | Plan trips, draw and review routes, compare alternatives and reproduce reported problems in a browser | React, Vite+, TanStack Router, Tailwind, Base UI, [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/) (phase 01)    |
| `apps/mobile` (phase 12) | Plan trips in the street, record rides with consent and save contributions offline                    | Expo, React Native, [MapLibre React Native](https://maplibre.org/maplibre-react-native/docs/setup/getting-started/), SQLite |
| `apps/api`               | Accept observations, apply trust rules, search the network and return itineraries to both clients     | Node.js, Hono, oRPC, Drizzle, Better Auth (phase 05)                                                                        |
| `packages/contracts`     | Declare every API procedure, its input, output and expected errors                                    | Zod and oRPC                                                                                                                |
| `packages/domain`        | Define the transport concepts, their shapes and pure rules                                            | TypeScript and Zod                                                                                                          |
| `packages/db`            | Own the tables, migrations and connections                                                            | Drizzle, PostgreSQL 19 with PostGIS 3.7, PGlite for local work and tests                                                    |
| `packages/result`        | Carry success or failure as a value                                                                   | TypeScript                                                                                                                  |
| `packages/ui`            | Web design tokens and controls                                                                        | Tailwind and Base UI                                                                                                        |

`packages/domain` knows nothing of oRPC, the database or React. `packages/contracts` builds on it, and the API and both clients build on the contracts. Neither client imports the server. Both use the same typed API and TanStack Query. Share the map style, feature data and route labels. Keep browser and native map controls in their respective apps. Start with a desktop workflow where a developer can click an origin and destination, compare the resulting paths, edit a sketch and repeat the search. A shareable link should contain public location references or explicitly chosen test pins, never a private GPS trace.

Keep the domain package small. It defines places, directional connections, observations, pickup and drop-off policies, fares, wait ranges and itinerary legs. It also defines rules such as counting a contributor once per claim and preventing a price dispute from disabling a route. The API applies these rules to authenticated submissions. Database queries, routing calls and UI state stay outside the package.

## Contributions and trust

Keep incoming observations separate from the network used for directions. Store the source, observation date, contributor and affected detail. Use a client-generated submission ID so a retry after losing connectivity cannot add a second vote.

| Evidence               | What it can establish after review           | What remains unknown                               |
| ---------------------- | -------------------------------------------- | -------------------------------------------------- |
| Endpoints from memory  | A service operates in the reported direction | Exact streets and intermediate boarding            |
| Hand-drawn path        | A likely sequence of streets and landmarks   | Which sections allow pickups or drop-offs          |
| Reviewed GPS recording | The path taken on one ride                   | Whether every ride takes it or has seats available |

The API checks submissions before using them in directions. Flag implausible jumps, duplicate traces and conflicting reports for review. Repeated submissions by one person cannot independently confirm a claim. Keep alternative paths when riders report genuine route variants. Never infer a return service from an outbound ride.

## Finding useful options

1. **Find candidates.** Use [PostGIS proximity searches](https://postgis.net/docs/ST_DWithin.html) to shortlist queues and confirmed pickup segments in the right direction. Keep several possible access points along each segment, including known landmarks and crossings. The closest point on the line is only one candidate.
2. **Check the walk.** Test [Valhalla](https://github.com/valhalla/valhalla) for pedestrian travel times to several candidates. Check the actual path for each shortlisted option, including whether it ends on the correct side of the road. Reject misleading matches across a barrier. If no usable point is found, widen the search within the rider’s walking limit.
3. **Compose journeys.** Start with direct rides and one transfer. Verify that boarding precedes alighting on each directed path. Check the walk between rides and the final walk to the destination too. A confirmed station-to-station connection can work before its street geometry is known.
4. **Present the trade-offs.** Combine near-duplicates. Keep distinct options for less walking, fewer transfers, lower known fares or a station queue instead of a roadside pickup. Return the evidence and uncertainty with each leg. Keep roadside waits separate from queue waits. Missing fares or waits must never count as zero.

## Tests before choosing a street router

- **Railway detour.** A pickup 80 m across the tracks takes 20 minutes on foot. A second pickup 400 m away takes six minutes. The second wins on walking time. The first remains available if reachable within the walking limit and useful for another reason. Removing the crossing must remove the impossible walk.
- **Divided road.** A pedestrian route ending on the opposite pavement cannot justify boarding without a crossing. Test that an invalid transfer is excluded even when the two taxi lines appear to intersect.
- **Different preferences.** A direct taxi with a longer walk and a cheaper one-transfer option both appear. Neither gets a precise arrival time when its wait is unknown.
- **False confidence.** A GPS trace and a sketch from the same account count as one contributor. Even corroborated geometry alone cannot authorize a roadside pickup.
- **Client consistency.** Given the same query and network revision, web and mobile receive the same alternatives. Replaying an offline contribution leaves the confirmation count unchanged.
