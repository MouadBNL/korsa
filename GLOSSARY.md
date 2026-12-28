# Korsa

The words we use for getting around Morocco by shared transport, in conversation, docs and code.
First draft: change a definition here as soon as we agree on a better one.

## Places

**Station**:
A physical place where taxis gather, grand or petit. One station can hold several **Queues**.
_Avoid_: Stand, stop, terminal

**Taxi type**:
Which taxis a **Station** serves: grand, petit or unknown. A type guessed from the **Station**'s
name stays **Unverified**.
_Avoid_: Name hint, category

**Queue**:
The spot within or near a **Station** where riders board for a particular destination.
_Avoid_: Line, rank

**Boarding point**:
A place where a rider can get into a taxi for a given **Connection**: a **Queue** or a
**Roadside pickup**.
_Avoid_: Stop, access point

**Roadside pickup**:
A **Boarding point** along a **Route**, away from the **Station**, where riders have actually
boarded in a given direction.
_Avoid_: Hail, flag stop

**Drop-off**:
A place where a rider can get out. Known separately from **Boarding points**.
_Avoid_: Stop, arrival

**Alias**:
Another name or spelling people use for a place, in any script.
_Avoid_: Translation, synonym

## Services

**Urban grand taxi**:
A shared taxi running between places in the same urban area.
_Avoid_: Petit taxi (a different, metered service), city taxi

**Intercity grand taxi**:
A shared taxi running between cities or towns.
_Avoid_: Long-distance taxi

**Connection**:
A service riders can take from one place to another, in one direction only. The return is a
separate **Connection**.
_Avoid_: Line, route, itinerary

**Route**:
The path along the streets that a **Connection** follows. A **Connection** can be known without
its **Route**, and can have several variants.
_Avoid_: Itinerary, trace, line

**Segment**:
A stretch of a **Route** with its own pickup and drop-off rules.
_Avoid_: Section, leg

**Departure rule**:
When a taxi leaves: once full, at a set time, or unknown.
_Avoid_: Schedule

**Fare**:
The price of one seat, in dirhams.
_Avoid_: Price of the taxi, cost

## Travelling

**Rider**:
A person who travels, or who tells Korsa about travelling.
_Avoid_: User, passenger, customer

**Journey**:
A complete way to get from an origin to a destination, made of **Legs** and composed by Korsa when
a **Rider** searches.
_Avoid_: Itinerary, trip, route

**Leg**:
One part of a **Journey** using a single mode: a walk, or a ride on one **Connection**.
_Avoid_: Segment, step

**Transfer**:
The walk and wait between two rides of the same **Journey**.
_Avoid_: Connection, change

## Community knowledge

**Report**:
What a **Rider** submits in one go. It contains one or more **Observations**.
_Avoid_: Submission, contribution

**Source**:
Where a fact comes from: a **Contributor**, or an outside dataset such as OpenStreetMap.
_Avoid_: Origin, provenance

**Observation**:
One dated fact from one **Source**, such as a **Fare** or a **Boarding point**, which can be checked on
its own.
_Avoid_: Claim, data point

**Contributor**:
The **Rider** behind a **Report**. Each counts once per fact, however often they repeat it.
_Avoid_: Author, reporter

**Confirmation**:
A second, independent **Contributor** agreeing with an **Observation**.
_Avoid_: Vote, verification, corroboration

**Dispute**:
A **Contributor** saying an **Observation** is wrong. It affects that fact alone.
_Avoid_: Rejection, downvote

**Unverified**:
Not yet confirmed by riders. Every point imported from OpenStreetMap starts this way.
_Avoid_: Pending, invalid

**Trace**:
The private GPS recording of one ride, from which a **Rider** may share a reviewed **Route**.
_Avoid_: Route, track
