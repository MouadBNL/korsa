import { describe, expect, it } from "vite-plus/test";
import { roomAround } from "./map-room.ts";

describe("the room around the pins", () => {
  it("is the same on every side of a large map", () => {
    const room = { left: 60, right: 60, top: 60, bottom: 60 };
    expect(roomAround(679)).toEqual(room);
    expect(roomAround(950)).toEqual(room);
  });

  it("gives a low map its height back, and stays clear of the zoom buttons at the side", () => {
    // A phone of 390 x 844, then one of 390 x 664.
    expect(roomAround(340)).toEqual({
      left: 60,
      right: 60,
      top: 34,
      bottom: 36,
    });
    expect(roomAround(250)).toEqual({
      left: 60,
      right: 60,
      top: 25,
      bottom: 36,
    });
  });

  it("never brings a pin to the edge, or onto the credits at the bottom", () => {
    expect(roomAround(130)).toMatchObject({ top: 20, bottom: 36 });
  });
});
