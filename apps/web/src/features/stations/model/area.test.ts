import { describe, expect, it } from "vite-plus/test";
import { boxAround, contains } from "./area.ts";

const AREA = { west: -6.9, south: 33.9, east: -6.8, north: 34 };

describe("contains", () => {
  it.each([
    ["the middle", { lng: -6.85, lat: 33.95 }, true],
    ["a corner", { lng: -6.9, lat: 34 }, true],
    ["west of it", { lng: -6.91, lat: 33.95 }, false],
    ["east of it", { lng: -6.79, lat: 33.95 }, false],
    ["north of it", { lng: -6.85, lat: 34.01 }, false],
    ["south of it", { lng: -6.85, lat: 33.89 }, false],
  ])("%s", (_, position, inside) => {
    expect(contains(AREA, position)).toBe(inside);
  });
});

describe("boxAround", () => {
  it("is the smallest area that holds every position", () => {
    const positions = [
      { lng: -6.83, lat: 34.02 },
      { lng: -6.88, lat: 33.99 },
      { lng: -6.85, lat: 33.97 },
    ];
    expect(boxAround(positions)).toEqual({ west: -6.88, south: 33.97, east: -6.83, north: 34.02 });
  });
});
