import { describe, expect, it } from "vite-plus/test";
import { backgroundAfter, REQUESTED_BACKGROUND, type BackgroundEvent } from "./map-background.ts";

const statusAfter = (...events: BackgroundEvent[]) =>
  events.reduce(backgroundAfter, REQUESTED_BACKGROUND).status;

describe("the map background", () => {
  it.each<[string, BackgroundEvent[], string]>([
    ["is loading while nothing has arrived", [], "loading"],
    ["is still loading when it is merely slow", ["styleLoaded", "settledBlank"], "loading"],
    ["is shown once a tile arrives", ["styleLoaded", "tileLoaded"], "shown"],
    ["is missing when the style fails", ["failed"], "missing"],
    ["is missing when every tile failed", ["styleLoaded", "failed", "settledBlank"], "missing"],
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
      "is missing when nothing loads where the map went",
      ["styleLoaded", "tileLoaded", "settled", "failed", "settledBlank"],
      "missing",
    ],
    [
      "is shown again back where it had loaded",
      ["styleLoaded", "tileLoaded", "settled", "failed", "settledBlank", "settled"],
      "shown",
    ],
    [
      "is still shown where it has nothing to draw",
      ["styleLoaded", "tileLoaded", "settled", "settledBlank"],
      "shown",
    ],
    ["stays missing while it is asked for again", ["failed", "restarted"], "missing"],
    [
      "stays missing until a tile comes with the style",
      ["failed", "restarted", "styleLoaded", "settledBlank"],
      "missing",
    ],
    [
      "is shown once it loads after all",
      ["failed", "restarted", "styleLoaded", "tileLoaded"],
      "shown",
    ],
    [
      "is shown again once a tile arrives after all",
      ["styleLoaded", "failed", "settledBlank", "tileLoaded"],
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
