import type { Station } from "@korsa/domain";
import { describe, expect, it } from "vite-plus/test";
import { moveLink, readLink, startOf, writeLink } from "./link.ts";

const ID = "01a2bd72-9f89-7005-ab73-59a4ca4b3865";

/** A link as the router hands it over: numbers are read, everything else is text. */
const SHARED = { lat: 34.02, lng: -6.83, z: 14.5, station: ID };

describe("reading a link", () => {
  it("gives the map position and the open station", () => {
    expect(readLink(SHARED)).toEqual({
      position: { center: { lat: 34.02, lng: -6.83 }, zoom: 14.5 },
      stationId: ID,
    });
  });

  it("gives neither when the address has neither", () => {
    expect(readLink({})).toEqual({ position: null, stationId: null });
  });

  it("keeps the station when the position is missing, and the position when the station is", () => {
    expect(readLink({ station: "node/1" })).toEqual({ position: null, stationId: "node/1" });
    expect(readLink({ lat: 34.02, lng: -6.83, z: 14.5 }).stationId).toBeNull();
  });

  it.each([
    ["a part is missing", { z: undefined }],
    ["a part is not a number", { lat: "abc" }],
    ["a part is not finite", { lng: Number.POSITIVE_INFINITY }],
    ["it is north of the pilot area", { lat: 35.76 }],
    ["it is east of the pilot area", { lng: -5.83 }],
    ["latitude and longitude are swapped", { lat: -6.83, lng: 34.02 }],
    ["the map can't zoom out that far", { z: 3 }],
    ["the map can't zoom in that far", { z: 30 }],
  ])("has no position when %s, and still names the station", (_, broken) => {
    expect(readLink({ ...SHARED, ...broken })).toEqual({
      position: null,
      stationId: ID,
    });
  });

  it.each([
    ["a research number", 19, "19"],
    ["a link of phase 01", "way/845666997", "way/845666997"],
    ["something else than an identity", { id: 1 }, "[object Object]"],
    ["two stations", ["node/1", "node/2"], "node/1,node/2"],
  ])("keeps %s as a station nobody knows, so the page can say so", (_, station, stationId) => {
    expect(readLink({ station }).stationId).toBe(stationId);
  });

  it("names no station when the address leaves it empty", () => {
    expect(readLink({ station: "" }).stationId).toBeNull();
  });
});

describe("writing a link", () => {
  it("rounds the position: to about a metre, and a zoom nobody can tell apart", () => {
    const position = { center: { lat: 34.0201234567, lng: -6.8309876543 }, zoom: 14.50321 };
    expect(writeLink({ position, stationId: ID })).toEqual({
      lat: 34.02012,
      lng: -6.83099,
      z: 14.5,
      station: ID,
    });
  });

  it("leaves out what there is not", () => {
    expect(writeLink({ position: null, stationId: null })).toEqual({});
  });

  it("changes nothing when it writes what it read", () => {
    expect(writeLink(readLink(SHARED))).toEqual(SHARED);
  });
});

describe("moving the map", () => {
  const position = { center: { lat: 33.98, lng: -6.85 }, zoom: 13 };

  it("changes the position and keeps the station", () => {
    expect(moveLink(SHARED, position)).toEqual({ ...SHARED, lat: 33.98, lng: -6.85, z: 13 });
  });

  it("changes nothing when the address already says so, but for the rounding", () => {
    const shown = { center: { lat: 34.0200000001, lng: -6.83 }, zoom: 14.501 };
    expect(moveLink(SHARED, shown)).toBeNull();
  });

  it("replaces a position that was no good", () => {
    expect(moveLink({ lat: "abc", z: 3 }, position)).toEqual({ lat: 33.98, lng: -6.85, z: 13 });
  });
});

const station = (id: string, city: Station["city"], lng: number, lat: number): Station => ({
  id,
  city,
  position: { lng, lat },
  osmUrl: `https://www.openstreetmap.org/${id}`,
  name: null,
  nameAr: null,
  nameFr: null,
  taxiType: "unknown",
  nearbyStreet: null,
  positionSource: "point",
  editedOn: "2021-05-22",
});

describe("where the map opens", () => {
  const stations = [
    station("node/1", "rabat", -6.85, 34),
    station("node/2", "rabat", -6.83, 34.02),
    station("node/3", "sale", -6.78, 34.06),
  ];
  const position = { center: { lat: 33.98, lng: -6.85 }, zoom: 13 };
  const RABAT = { west: -6.85, south: 34, east: -6.83, north: 34.02 };

  it.each([
    ["where the link says", { position, stationId: "node/3" }, position],
    [
      "on the station when the link only names one",
      { position: null, stationId: "node/3" },
      { west: -6.78, south: 34.06, east: -6.78, north: 34.06 },
    ],
    ["on Rabat when the station is unknown", { position: null, stationId: "node/9" }, RABAT],
    ["on Rabat when the link says nothing", { position: null, stationId: null }, RABAT],
  ])("%s", (_, link, start) => {
    expect(startOf(stations, link)).toEqual(start);
  });
});
