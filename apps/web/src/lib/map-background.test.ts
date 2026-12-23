import { describe, expect, it } from "vite-plus/test";
import { backgroundAfter, REQUESTED_BACKGROUND, type BackgroundEvent } from "./map-background.ts";

const statusAfter = (...events: BackgroundEvent[]) =>
  events.reduce(backgroundAfter, REQUESTED_BACKGROUND).status;

describe("the map background", () => {
  it.each<[string, BackgroundEvent[], string]>([
    ["is loading while nothing has arrived", [], "loading"],
    ["is still loading when it is merely slow", ["styleLoaded", "settled"], "loading"],
    ["is shown once a tile arrives", ["styleLoaded", "tileLoaded"], "shown"],
    ["is missing when the style fails", ["failed"], "missing"],
    ["is missing when every tile failed", ["styleLoaded", "failed", "settled"], "missing"],
    ["waits for the other tiles when one fails", ["styleLoaded", "failed"], "loading"],
    [
      "is shown when one tile of several fails",
      ["styleLoaded", "failed", "tileLoaded", "settled"],
      "shown",
    ],
    [
      "stays shown when a later tile fails",
      ["styleLoaded", "tileLoaded", "settled", "failed", "settled"],
      "shown",
    ],
    [
      "is shown again once a tile arrives after all",
      ["styleLoaded", "failed", "settled", "tileLoaded"],
      "shown",
    ],
    [
      "starts over with another background",
      ["styleLoaded", "tileLoaded", "requested", "failed"],
      "missing",
    ],
  ])("%s", (_, events, status) => {
    expect(statusAfter(...events)).toBe(status);
  });
});
