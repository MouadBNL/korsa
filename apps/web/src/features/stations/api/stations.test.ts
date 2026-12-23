import { assert, describe, expect, it } from "vite-plus/test";
import type { Station } from "../model/station.ts";
import { readStations } from "./stations.ts";

/** How many stations have each value of `key`. */
function countBy(stations: readonly Station[], key: "city" | "taxiType" | "verification") {
  const counts: Partial<Record<string, number>> = {};
  for (const station of stations) counts[station[key]] = (counts[station[key]] ?? 0) + 1;
  return counts;
}

describe("the pilot file", () => {
  const result = readStations();
  assert(result.ok);
  const stations = result.value;

  it("holds 26 stations, each with its own OpenStreetMap record", () => {
    expect(stations).toHaveLength(26);
    expect(new Set(stations.map((station) => station.osmUrl)).size).toBe(26);
    expect(new Set(stations.map((station) => station.id)).size).toBe(26);
  });

  it("has 13 stations in Rabat, 9 in Salé and 4 in Témara", () => {
    expect(countBy(stations, "city")).toEqual({ rabat: 13, sale: 9, temara: 4 });
  });

  it("has 7 grand, 3 petit and 16 unknown taxi types", () => {
    expect(countBy(stations, "taxiType")).toEqual({ grand: 7, petit: 3, unknown: 16 });
  });

  it("has no verified station", () => {
    expect(countBy(stations, "verification")).toEqual({ unverified: 26 });
  });
});
