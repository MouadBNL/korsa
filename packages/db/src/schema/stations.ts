/** The stations, with the fields of `Station` in `@korsa/domain`. */
import { City, PositionSource, TaxiType } from "@korsa/domain";
import { sql } from "drizzle-orm";
import { date, geometry, index, pgEnum, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";

export const taxiType = pgEnum("taxi_type", TaxiType.enum);
export const city = pgEnum("city", City.enum);
export const positionSource = pgEnum("position_source", PositionSource.enum);

export const stations = pgTable(
  "stations",
  {
    /** UUID version 7: sorts by creation, so stations added together keep their order. */
    id: uuid("id")
      .primaryKey()
      .default(sql`uuidv7()`),
    osmUrl: text("osm_url").notNull(),
    name: text("name"),
    nameAr: text("name_ar"),
    nameFr: text("name_fr"),
    taxiType: taxiType("taxi_type").notNull(),
    city: city("city").notNull(),
    nearbyStreet: text("nearby_street"),
    /** Longitude is `x`, latitude is `y`. Rename them as soon as a position leaves the database. */
    position: geometry("position", { type: "point", mode: "xy", srid: 4326 }).notNull(),
    positionSource: positionSource("position_source").notNull(),
    editedOn: date("edited_on", { mode: "string" }).notNull(),
  },
  (table) => [
    unique("stations_osm_url_unique").on(table.osmUrl),
    // As geography, which measures in metres: a search by distance has to use the same cast.
    index("stations_position_index").using("gist", sql`(${table.position}::geography)`),
  ],
);
