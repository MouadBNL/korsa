# Korsa

**A community-built journey planner for Morocco.** Someone who has never taken a particular grand taxi should be able to find the right queue or roadside pickup, ask for the right destination, know what one seat usually costs and get off in the right place.

## The experience

A rider enters a destination and compares walking, driving and public transport. Korsa includes both **urban grand taxis** and **intercity grand taxis** alongside buses, trams and trains. A journey can combine several modes.

**Korsa checks which trips are feasible. The rider chooses among them.** Show a short list of distinct options alongside the map. Someone may prefer a longer walk to a direct taxi over a shorter walk with a transfer. Another rider may prefer a station queue over trying to flag down a passing taxi.

Show the walking time and distance, where to board, transfers, fare per seat in MAD and how recently riders checked each option. Separate waiting from riding time. When a taxi leaves once full, say so. Show observed wait ranges when available. If the wait is unknown, avoid promising an arrival time or calling that trip the fastest.

## Getting to the pickup

Some taxis pick up passengers along the road. Record where people have actually boarded and in which direction. A taxi passing through a street tells us little about whether it stops there or has a free seat. Track drop-offs separately.

Use walking directions for every walk, including transfers. A pickup just across the railway might take 20 minutes to reach via the nearest crossing. Show the full walk and offer alternatives on the rider’s side of the tracks. If a walking path cannot be verified, leave that pickup out of the suggested trips. Riders can still see it on the map and help correct the data.

The people who know the network best often know just one part of it. A regular commuter might know exactly where to board for a particular destination, while another knows that the fare changed yesterday. Both can make Korsa useful without mapping an entire line.

## Three ways to contribute

- **Name the endpoints.** “I boarded here and went there” is enough to start. Accept a local name or rough destination so residents can share routes they know from memory.
- **Sketch the path.** Add streets, turns or landmarks on the map. Mark uncertain sections and let others refine them.
- **Record a ride with GPS.** On mobile, riders start and stop recording explicitly, trim private portions and review what they share. A trace gives evidence of the path travelled. It cannot establish the fare or where other passengers can board.

## How the network grows

**Riders contribute individual connections. Korsa composes itineraries at search time.** A contributor can also share a complete journey, with each leg reusable in other searches.

1. **Add a place.** Drop a pin or identify an existing station. Record a local name, landmark or queue. One station can serve several destinations from different sides of the street.
2. **Share a ride.** Use any contribution method. Add the exact drop-off, fare per seat, intermediate stops, wait or what to ask for if known.
3. **Check one detail.** Ask another rider a specific question such as “Is this still the queue for Témara?” Let them confirm, correct or flag it. A fare disagreement should affect the fare alone.
4. **Use the connection.** Once the boarding and drop-off points are sufficiently clear and corroborated, the planner can combine that ride with walking and other services. Treat each direction independently. Never assume a return queue or a stop along the way.

For example, one rider reports a taxi from A to B. Another reports a service from C to D. If B and C are connected by a suitable walking route, Korsa can suggest A → B, walk to C, then C → D. Nobody needs to submit A → D.

## Earning trust

- Keep dated observations and their sources. Distinguish imported map points from rider reports. Show when a detail was last confirmed and where reports conflict.
- Test a simple pilot rule. One report is visible for review. A second independent rider can corroborate it. Count repeat submissions from the same person once per claim. Keep disputed boarding locations out of recommended directions until resolved.
- Let people report moved queues, duplicates and discontinued services. Preserve corrections and allow a reviewer to undo a mistaken merge.
- Apply the same independent checks to manual and GPS reports. Keep raw traces and personal travel histories private. Publish only the reviewed route details.

## First release

Start in **Rabat, Salé and Témara**, where a local group can contribute during everyday trips. The [pilot map](research/grands-taxis/rabat-sale-temara.html) contains 26 candidate taxi stands, seven with names suggesting grand taxis. These are unverified starting points. Anyone can add a missing location. See the [research and data sources](research/grands-taxis/README.md).

The mobile and web apps let people search by local names, report a ride, verify a detail and compare direct grand taxis with one-transfer journeys. Use the larger web map to draw routes and check directions. On mobile, let riders save contributions when connectivity drops. Support Arabic and French names, including Darija spellings. When coverage is missing, show what is known and invite a specific contribution.

Add driving comparisons and scheduled transit as reliable data becomes available. Expand next to **Casablanca and Kénitra**. Booking seats, dispatching drivers and processing payments are outside the initial scope.

## How we will know it works

The primary test is whether a newcomer can complete a trip using other riders’ contributions without coaching from the project team.

Track the share of attempted journeys completed, searches with a usable option, time to independent confirmation and reports of wrong queues, surprise fares or missed transfers. Check whether the network keeps improving without the founding team entering every route.

The first pilot should tell us which local names people actually search for, how much evidence riders need to trust a connection and which questions they are willing to answer after a trip.

See the [phase roadmap](specs/README.md) for the next testable increment and the [architecture proposal](ARCHITECTURE.md) for the planned apps, shared rules and routing tests.
