import { describe, expect, it } from "vite-plus/test";
import { boxAround } from "./area.ts";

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
