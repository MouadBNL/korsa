# Planning trips by grand taxi in Morocco

Research snapshot · 21 December 2026

**Korsa pilot** — Start in Rabat, Salé and Témara, where local contributors can add and validate journeys as they ride. Expand next to Casablanca and Kénitra. A traveller needs to know which queue to join, what destination to ask for, what one seat costs and how likely they are to make their connection. Existing apps advertise parts of this experience. The largest gap I could verify is in reusable data linking boarding points to destinations.

## What other teams have built

These are advertised features from product sites and store listings. I did not test availability, coverage or accuracy on a phone.

| Product | What it offers | What to compare in a pilot |
| --- | --- | --- |
| [Weego](https://weegolife.com/cities) | Lists bus, tram and grand taxi in Casablanca and Rabat. Its [Casablanca page](https://weegolife.com/cities/casablanca) lists real-time tracking as forthcoming. | Does a journey include a taxi transfer, the actual queue and a per-seat price? |
| [Jaouad.ma](https://jaouad.ma/) | Describes a Rabat route planner with bus, tram, taxi, price and duration. It describes recurring field surveys. Grand taxi coverage is unclear. | Compare the cheapest journey with the quickest one. |
| [Taxi8](https://play.google.com/store/apps/details?id=com.taxistation.artelligence) | Maps nearby grand taxi stations and accepts user contributions for stations and prices. | How are conflicting prices and old locations handled? |
| [Musafir](https://play.google.com/store/apps/details?gl=us&id=com.bryant.musafir) | Compares intercity modes and suggests a grand taxi from a nearby town for places with limited direct service. | Can a first-time visitor find the onward taxi from a coach or train stop? |
| [TaxiMaroc](https://play.google.com/store/apps/details?id=ma.taximaroc.app) | Drivers publish seats on intercity trips. Passengers can compare per-seat prices and book. | Can travellers also discover the ordinary walk-up service when no driver has posted a trip? |

Two useful precedents outside Morocco are [Digital Matatus in Nairobi](https://www.digitalmatatus.com/pdf/Williams_Digital%20Matatus_Using%20Mobile%20Technology%20to%20Visualize%20Informality.pdf), whose team rode routes and recorded stops by phone for GTFS, and [TeksiMap in South Africa](https://www.teksimap.co.za/), which invites commuters to map the routes and fares from one taxi rank at a time.

## Reusable station data

[CSV](taxi-stands.csv) · [GeoJSON](taxi-stands.geojson) · [Geofabrik Morocco downloads](https://download.geofabrik.de/africa/morocco.html)

Both files contain the same **374 OpenStreetMap features** tagged `amenity=taxi` in the [20 December 2026 extract](https://download.geofabrik.de/africa/morocco/morocco-261220.osm.pbf), timestamp 21:21:20 UTC. These are leads for fieldwork. The extract includes some neighbouring areas such as Melilla, generic taxi stands, possible duplicates, businesses and petits taxis. No boundary filtering or deduplication was applied.

- 285 nodes use their own coordinates. The 88 ways and one multipolygon relation use bounding-box centres. These approximate points may be away from the boarding curb. Coordinates are WGS84, with longitude first in GeoJSON.
- 227 features have a primary name. Across primary and translated names, 120 have wording suggesting a grand or shared taxi, 29 suggest a petit taxi and 225 are unclassified. The `name_hint` column uses simple text matching for variants of grand taxi, gran taxi, shared taxi, petit taxi and Arabic words for large or small. It can miss local names or give false positives. The edit date records the last OSM change, which could be unrelated to service.
- A separate scan of all nodes, ways and relations found **zero** [`route=share_taxi`](https://wiki.openstreetmap.org/wiki/Tag:route%3Dshare_taxi) features. One road way has [`route_master=share_taxi`](https://www.openstreetmap.org/way/292512003), and a [bus station](https://www.openstreetmap.org/node/5506479512) has `share_taxi=yes`. Neither defines a usable line. Other tagging practices may exist.
- **Data attribution** — © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), via Geofabrik. The CSV and GeoJSON databases are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Preserve attribution and account for share-alike obligations when publicly using a derived database.

For a fresh local check, zoom to an area in [Overpass Turbo](https://overpass-turbo.eu/) and run the query below. Its extent and date will differ from the extract. Use the full extract and the two exact tag filters above to repeat the national scan.

```overpass
[out:json][timeout:45];
(
  nwr["amenity"="taxi"]({{bbox}});
  nwr["route"="share_taxi"]({{bbox}});
  nwr["share_taxi"="yes"]({{bbox}});
);
out center;
```

**Why names alone are insufficient** — A [Casablanca point](https://www.openstreetmap.org/node/5706411107) names Sbata, Sidi Othmane and Salmia. A [Fès point](https://www.openstreetmap.org/node/1687718689) mentions Azrou and Ifrane. Each could indicate several separate queues or a single corridor. Neither label establishes the sequence of stops, where to get off, or where to board for the return.

## Other sources and their limits

| Source | Finding and use |
| --- | --- |
| [Morocco's open-data catalog](https://data.gov.ma/data/api/3/action/package_search?q=taxi) | Searches for `taxi`, `taxi*` and the phrase `سيارات الأجرة` returned zero packages. The broader [transport query](https://data.gov.ma/data/api/3/action/package_search?q=transport) returned ten, with no station or itinerary inventory identified. A [proposal for taxi arrival information](https://data.gov.ma/fr/feedback/application-affichant-heure-de-passage-des-grands-taxis) is user feedback. These searches cannot exclude datasets under other terms or held locally. |
| [Agence Urbaine de Casablanca, Aïn Sebaâ, pp. 75–76](https://www.auc.ma/wp-content/uploads/2020/05/RAPPORT-AIN-SEBAA.pdf#page=75) | Names three main ranks and maps metropolitan grand taxi connections in Figure 34. Ask for the underlying GIS layer, survey date and reuse terms. |
| [Casablanca–Settat AREP study, p. 6](https://regioncasablancasettat.ma/media/2025/06/Synthese-Etude-transport-non-urbain-CasablancaSetta-.pdf#page=6) | Proposes 14 main and at least seven feeder ranks. Ask the region which were implemented and request current origin–destination and fare tables. |
| [Mrrakc](https://www.mrrakc.com/maps/taxi-stations/) | The indexed map lists 85 places, including many Casablanca locations. Overlap with OSM is unknown. I found no explicit open licence for this map or the two reports above. Use them as leads pending permission. |
| [Morocco GTFS directory](https://sites.gtfs.zone/countries/ma/en/) | Lists conventional transit feeds, some expired. I found no grand taxi feed. [CasaTransport-GTFS](https://github.com/SpaghettDev/CasaTransport-GTFS) and [an unofficial ONCF/Supratours project](https://github.com/orhazal/oncf-gtfs-unofficial) are useful for prototyping. Check service dates and rights to the underlying data before deployment. |

## How to represent a grand taxi

The [General Transit Feed Specification](https://gtfs.org/documentation/schedule/reference/) (GTFS) separates a line from its stops, paths and operating times. Treat urban and intercity as service categories within the same mode. A service can have distinct boarding points and paths in each direction.

| What the rider needs | How to store it |
| --- | --- |
| Find the right queue | Group boarding points under a station in `stops.txt`. Keep the local name, Arabic and French aliases, nearby landmark and destination sign. |
| Know where the taxi goes | Use `routes.txt` for the line, `trips.txt` for each direction or variant, `stop_times.txt` for ordered stops and `shapes.txt` for the path when verified. Keep unknown paths unknown. |
| Know where boarding is allowed | Mark pickup and drop-off separately. GTFS supports [continuous stops](https://gtfs.org/documentation/schedule/examples/continuous-stops/) along verified segments. [Google Transit](https://developers.google.com/transit/gtfs/reference) lists the route-level continuous pickup and drop-off fields as ignored. |
| Estimate departure | Use `frequencies.txt` with `exact_times=0` only when operators aim to maintain an interval. [Many grands taxis leave when full](https://www.lonelyplanet.com/articles/getting-around-morocco). Keep those services in Korsa with an explicit departure rule, observed wait ranges by time of day, sample size and last verification. Show “wait unknown” when necessary. |
| Compare prices and transfers | Record MAD per seat, the applicable endpoints, time restrictions, source and date. Separate walk, wait and ride time. Warn when a variable wait makes a scheduled connection risky. |

**Google Maps has three distinct constraints.** [Extended GTFS](https://developers.google.com/transit/gtfs/reference/extended-route-types) marks `1501` (Communal Taxi Service) as supported and `1500` (Taxi Service) as unsupported. The extended code is outside the core GTFS list, so test each consumer. [Google Transit partner eligibility](https://support.google.com/transitpartners/answer/1111481?hl=en) requires fixed routes and schedules, excludes taxis outside scheduled public transport and says GTFS Flex is not accepted. Finally, the [Routes API](https://developers.google.com/maps/documentation/routes/reference/rest/v2/TransitPreferences) has no dedicated shared-taxi filter. Plan to route Korsa's own verified taxi legs and connect them to walking and scheduled services. Only export services whose timing can be represented honestly.

## Community pilot in Rabat, Salé and Témara

[Explore the offline map](rabat-sale-temara.html) · [Download the 26 source points](rabat-sale-temara.geojson)

I checked the original stand coordinates against the municipal boundaries for [Rabat](https://www.openstreetmap.org/relation/2799215), [Salé](https://www.openstreetmap.org/relation/2801066) and [Témara](https://www.openstreetmap.org/relation/2498868) in the same December 20 extract. The map opens in Rabat. Select a city or All, then choose a marker or use the list for coordinates and the original OSM record. Locations with overlapping symbols are spread out for readability. Zoom for more detail. Nearby streets give orientation and are separate from any name recorded in OSM.

| Municipality | Grand taxi name | Petit taxi name | Type unknown | Total |
| --- | ---: | ---: | ---: | ---: |
| Rabat | 1 | 0 | 12 | 13 |
| Salé | 4 | 1 | 4 | 9 |
| Témara | 2 | 2 | 0 | 4 |

The points and simplified basemap are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via Geofabrik, ODbL 1.0. The counts describe the extract and do not measure the full local network. None of the records has been verified by Korsa riders. The map is a research snapshot. The contribution flow below is a proposed design.

### Build the network one ride at a time

1. **Add a place or a ride.** Let anyone drop a missing pin, identify an existing queue or choose “I rode from here”. A boarding point and a destination are enough to submit a directional connection. Accept rough destinations, local names in Arabic or French, and an optional per-seat fare in MAD. Leave the reverse direction and intermediate stops open until someone reports them.
2. **Ask the next rider one specific question.** For example, “Do you board here for this destination?” or “How much did you pay for one seat?” A person who only knows the fare can still help. Store dated observations separately for the station, direction, boarding location, fare and time. Keep the distinction between observed waiting time and a timetable.
3. **Show the evidence.** Start with a single report visible for review. A possible pilot rule is to show a connection as corroborated after a second independent rider confirms it. Count each contributor once per claim. Display the latest confirmation and disagreement separately for each fact. A different price need not invalidate an entire route. Keep unconfirmed tips visible on the map and flag them clearly before including them in directions.
4. **Handle changes and duplicates.** Let people flag a moved queue, different departure point, duplicate or discontinued route. Retain the earlier history, request fresh checks, and avoid merging nearby points solely by distance. For example, ask whether Rabat points 10 and 11 serve the same queue. Leave continuous GPS recording optional and keep personal trip histories private.

Evaluate the pilot by how often someone else can find the right queue and complete a reported trip, and by how quickly independent riders confirm or correct new observations. Repeat the same process in Casablanca and Kénitra.
