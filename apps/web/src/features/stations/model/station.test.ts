import { describe, expect, it } from "vite-plus/test";
import { parseStations } from "./station.ts";

/** Two records as the pilot file has them: a named area and an unnamed point. */
const NAMED = {
  type: "Feature",
  properties: {
    number: 19,
    city: "Salé",
    district: "Tabriquet",
    nearby_street: "Avenue Hassan II",
    verification: "unverified",
    osm_url: "https://www.openstreetmap.org/node/8744658301",
    name: "موقف الطاكسيات الكبيرة - تالوين",
    name_ar: "",
    name_fr: "Grands Taxis",
    name_hint: "grand_or_shared",
    point_source: "node",
    osm_edit_date: "2021-05-22",
  },
  geometry: { type: "Point", coordinates: [-6.8065331, 34.0350804] },
};
const UNNAMED = {
  type: "Feature",
  properties: {
    ...NAMED.properties,
    number: 1,
    city: "Rabat",
    nearby_street: "",
    osm_url: "https://www.openstreetmap.org/way/267249424",
    name: "",
    name_fr: "",
    name_hint: "unknown",
    point_source: "bbox_center",
  },
  geometry: { type: "Point", coordinates: [-6.8333077, 34.0233195] },
};

const collection = (...features: unknown[]) => ({ type: "FeatureCollection", features });
const withProperties = (changes: object) =>
  collection({ ...NAMED, properties: { ...NAMED.properties, ...changes } });
const at = (...coordinates: number[]) =>
  collection({ ...NAMED, geometry: { type: "Point", coordinates } });

describe("parseStations", () => {
  it("keeps what the source says, identified by the OpenStreetMap type and ID", () => {
    expect(parseStations(collection(NAMED))).toEqual({
      ok: true,
      value: [
        {
          id: "node/8744658301",
          osmUrl: "https://www.openstreetmap.org/node/8744658301",
          name: "موقف الطاكسيات الكبيرة - تالوين",
          nameAr: null,
          nameFr: "Grands Taxis",
          taxiType: "grand",
          verification: "unverified",
          city: "sale",
          nearbyStreet: "Avenue Hassan II",
          position: { lng: -6.8065331, lat: 34.0350804 },
          positionSource: "point",
          editedOn: "2021-05-22",
        },
      ],
    });
  });

  it("says nothing where the source is blank", () => {
    expect(parseStations(collection(UNNAMED))).toMatchObject({
      ok: true,
      value: [
        {
          id: "way/267249424",
          name: null,
          nearbyStreet: null,
          taxiType: "unknown",
          positionSource: "areaCentre",
        },
      ],
    });
  });

  it.each([
    ["something that is not a collection", "<html>"],
    ["a collection without features", { type: "FeatureCollection" }],
    ["a missing field", withProperties({ name: undefined })],
    ["a city outside the pilot", withProperties({ city: "Casablanca" })],
    ["a taxi type it does not know", withProperties({ name_hint: "shuttle" })],
    ["a station marked as verified", withProperties({ verification: "verified" })],
    ["a link that is not an OpenStreetMap record", withProperties({ osm_url: "https://a.test/1" })],
    ["an edit date that is not a date", withProperties({ osm_edit_date: "2021-13-40" })],
    ["a point without a latitude", at(-6.8)],
    ["latitude and longitude the wrong way round", at(34.035, -6.806)],
    ["the same station twice", collection(NAMED, UNNAMED, NAMED)],
  ])("rejects %s", (_, source) => {
    expect(parseStations(source)).toMatchObject({
      ok: false,
      error: { type: "malformed_stations" },
    });
  });
});
