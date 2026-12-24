/**
 * A map background for the journeys that need one, in the place of the outside service: a style and
 * its vector tiles, all sea. It can go down and come back, as a poor connection does.
 */
import type { Page, Route } from "@playwright/test";

const SERVICE = "https://tiles.openfreemap.org";

const STYLE = {
  version: 8,
  sources: {
    sea: {
      type: "vector",
      tiles: [`${SERVICE}/sea/{z}/{x}/{y}.pbf`],
      minzoom: 0,
      maxzoom: 14,
      // About as long as the real one.
      attribution: "The sea, for tests, in the place of the map of the service",
    },
  },
  layers: [
    {
      id: "sea",
      type: "fill",
      source: "sea",
      "source-layer": "water",
      paint: { "fill-color": "teal" },
    },
  ],
};

/** A vector tile (Mapbox Vector Tile 2.1): a layer "water" with one square that fills it. */
const TILE = Buffer.from(
  "1a20" + // the layer, 32 bytes
    "0a057761746572" + // its name: "water"
    "12121803220e" + // a polygon, its geometry in 14 bytes:
    "0900001a804000008040ff3f000f" + // from 0,0: 4096 right, 4096 down, 4096 left, close
    "288020" + // extent 4096
    "7802", // version 2
  "hex",
);

export type Background = {
  /** From now on it answers, or not. */
  readonly answer: (does: boolean) => void;
  /** How many times the page has asked for its style. */
  readonly styleRequests: () => number;
};

/** Stands in for the background service. Call it before the page opens. */
export async function serveBackground(page: Page, answers: boolean): Promise<Background> {
  let isUp = answers;
  let styleRequests = 0;
  await page.route(`${SERVICE}/**`, async (route: Route) => {
    const isStyle = new URL(route.request().url()).pathname.startsWith("/styles/");
    if (isStyle) styleRequests += 1;
    if (!isUp) return route.abort();
    const headers = { "access-control-allow-origin": "*" };
    return isStyle
      ? route.fulfill({ json: STYLE, headers })
      : route.fulfill({ body: TILE, contentType: "application/x-protobuf", headers });
  });
  return {
    answer: (does) => {
      isUp = does;
    },
    styleRequests: () => styleRequests,
  };
}
