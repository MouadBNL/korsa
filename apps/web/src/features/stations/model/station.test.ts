import type { Station } from "@korsa/domain";
import { describe, expect, it } from "vite-plus/test";
import { coordinatesOf, otherNames, stationLabel, stationsInView } from "./station.ts";

/** Two stations of the pilot: a named one in Salé, and one without a name or a street in Rabat. */
const named: Station = {
  id: "01a2bd72-9f89-7005-ab73-59a4ca4b3865",
  osmUrl: "https://www.openstreetmap.org/node/8744658301",
  name: "موقف الطاكسيات الكبيرة - تالوين",
  nameAr: null,
  nameFr: "Grands Taxis",
  taxiType: "grand",
  city: "sale",
  nearbyStreet: "Avenue Hassan II",
  position: { lng: -6.8065331, lat: 34.0350804 },
  positionSource: "point",
  editedOn: "2021-05-22",
};
const unnamed: Station = {
  ...named,
  id: "01a2bd72-9f89-7005-ab73-59a4ca4b3866",
  osmUrl: "https://www.openstreetmap.org/way/267249424",
  name: null,
  nameFr: null,
  taxiType: "unknown",
  city: "rabat",
  nearbyStreet: null,
  position: { lng: -6.8333077, lat: 34.0233195 },
  positionSource: "areaCentre",
};

describe("stationsInView", () => {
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
