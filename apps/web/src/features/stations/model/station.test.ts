import { assert, describe, expect, it } from "vite-plus/test";
import {
  coordinatesOf,
  otherNames,
  parseStations,
  stationLabel,
  stationsInView,
} from "./station.ts";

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

/** The two records above, read: the named one is in Salé, the unnamed one in Rabat. */
function readFixtures() {
  const read = parseStations(collection(NAMED, UNNAMED));
  assert(read.ok);
  const [named, unnamed] = read.value;
  assert(named !== undefined && unnamed !== undefined);
  return { named, unnamed };
}

describe("stationsInView", () => {
  const { named, unnamed } = readFixtures();
  const stations = [named, unnamed];

  it.each([
    [
      "both, whatever their city",
      { west: -6.9, south: 34, east: -6.8, north: 34.1 },
      [named, unnamed],
    ],
    ["only the one inside", { west: -6.9, south: 34, east: -6.82, north: 34.1 }, [unnamed]],
    ["none", { west: -6.9, south: 33.9, east: -6.8, north: 34 }, []],
  ])("%s", (_, area, expected) => {
    expect(stationsInView(stations, area)).toEqual(expected);
  });

  it("every station while there is no map", () => {
    expect(stationsInView(stations, null)).toEqual(stations);
  });
});

describe("stationLabel", () => {
  const { named, unnamed } = readFixtures();

  it("is the main name, unchanged, even when it is Arabic and a French label exists", () => {
    expect(stationLabel(named)).toEqual({ type: "named", name: "موقف الطاكسيات الكبيرة - تالوين" });
  });

  it("says a station has no name, and near which street it is", () => {
    expect(stationLabel({ ...unnamed, nearbyStreet: "Avenue Ibn Rochd" })).toEqual({
      type: "unnamedNear",
      street: "Avenue Ibn Rochd",
    });
  });

  it("only says a station has no name when the source has no street either", () => {
    expect(stationLabel(unnamed)).toEqual({ type: "unnamed" });
  });
});

describe("otherNames", () => {
  const { named, unnamed } = readFixtures();

  it("is the French label of a station whose main name is Arabic", () => {
    expect(otherNames(named)).toEqual([{ language: "fr", name: "Grands Taxis" }]);
  });

  it("is the Arabic label of a station whose main name is French", () => {
    const massira = {
      ...named,
      name: "Station Grands Taxis Massira 1",
      nameAr: "محطة طاكسي كبير مسيرة 1",
      nameFr: null,
    };
    expect(otherNames(massira)).toEqual([{ language: "ar", name: "محطة طاكسي كبير مسيرة 1" }]);
  });

  it("leaves out a label that repeats the main name", () => {
    expect(otherNames({ ...named, name: "Grands Taxis" })).toEqual([]);
  });

  it("is empty when the source has no label", () => {
    expect(otherNames(unnamed)).toEqual([]);
  });
});

describe("coordinatesOf", () => {
  it("puts the latitude first, to the metre, as map apps read them", () => {
    expect(coordinatesOf({ lng: -6.8330001, lat: 34.0233195 })).toBe("34.02332, -6.83300");
  });
});
