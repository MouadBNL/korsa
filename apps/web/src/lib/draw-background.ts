/** The streets behind the pins: asking for them, and asking again when they don't come. */
import type { Map as MapLibreMap } from "maplibre-gl";
import * as z from "zod";
import {
  backgroundAfter,
  REQUESTED_BACKGROUND,
  type BackgroundEvent,
  type BackgroundStatus,
} from "./map-background.ts";

export type MapBackground = {
  /** Address of a MapLibre style with vector tiles: only those can tell an empty view. */
  readonly style: string;
  /** Lightens street and place names: the dark style draws them too dim to read. */
  readonly lightenLabels: boolean;
};

/** Readable on the dark style's near-black, where its own greys reach 2.4:1. */
const LIGHT_LABEL = "#b4b4bb";
/** Street and place names, in the OpenMapTiles data both styles draw. */
const LABEL_LAYERS = new Set(["transportation_name", "place"]);

const LoadedTile = z.object({ state: z.literal("loaded") });
/** What MapLibre says of an error that is about one tile. */
const FailedTile = z.object({
  sourceId: z.string(),
  tile: z.object({
    tileID: z.object({ canonical: z.object({ x: z.number(), y: z.number(), z: z.number() }) }),
  }),
});

/** At most this often does moving the map ask again for a missing background. */
const RETRY_EVERY_MS = 5000;

function lightenLabels(map: MapLibreMap): void {
  for (const layer of map.getStyle().layers) {
    if (layer.type !== "symbol" || !LABEL_LAYERS.has(layer["source-layer"] ?? "")) continue;
    map.setPaintProperty(layer.id, "text-color", LIGHT_LABEL);
  }
}

/** Draws the background, follows what becomes of it, and asks again for one that is missing. */
export function drawBackground(map: MapLibreMap, onStatus: (status: BackgroundStatus) => void) {
  let background = REQUESTED_BACKGROUND;
  /** The one to show, and the one MapLibre was given: it takes none while its drawing is lost. */
  let wanted: MapBackground | null = null;
  let given: MapBackground | null = null;
  let isLost = false;
  /** Whether an answer may still come: asking again would drop it. */
  let isWaiting = false;
  let movedAndAskedAt = Number.NEGATIVE_INFINITY;
  let failedTiles: z.infer<typeof FailedTile>[] = [];

  const on = (event: BackgroundEvent): void => {
    const { status } = background;
    background = backgroundAfter(background, event);
    if (background.status !== status) onStatus(background.status);
  };
  const ask = (next: MapBackground): void => {
    given = next;
    isWaiting = true;
    failedTiles = [];
    // Without `diff`, `style.load` fires for every background, not only the first.
    map.setStyle(next.style, { diff: false });
  };
  const isWorthAsking = () => background.status === "missing" && !isLost && !isWaiting;
  const askAgain = (): void => {
    if (!isWorthAsking() || given === null) return;
    if (failedTiles.length === 0) {
      on("restarted");
      ask(given);
      return;
    }
    // The style is there, and so may be tiles of other places: only what failed.
    isWaiting = true;
    const tiles = failedTiles;
    failedTiles = [];
    for (const { sourceId, tile } of tiles) map.refreshTiles(sourceId, [tile.tileID.canonical]);
  };

  map.on("error", (event) => {
    isWaiting = false;
    const failed = FailedTile.safeParse(event);
    if (failed.success) failedTiles.push(failed.data);
    on("failed");
  });
  map.on("idle", () => {
    isWaiting = false;
    // Takes tens of milliseconds on a full map, so not after each movement of one that loads well.
    if (!background.failed) return;
    on(map.queryRenderedFeatures().length === 0 ? "settledBlank" : "settled");
  });
  map.on("style.load", () => {
    on("styleLoaded");
    if (given?.lightenLabels === true) lightenLabels(map);
  });
  map.on("sourcedata", (event) => {
    if (LoadedTile.safeParse(event.tile).success) on("tileLoaded");
  });
  map.on("webglcontextlost", () => {
    isLost = true;
    failedTiles = [];
    on("restarted");
  });
  map.on("webglcontextrestored", () => {
    isLost = false;
    // MapLibre asks again for what it was given.
    isWaiting = true;
    if (wanted !== null && wanted !== given) ask(wanted);
  });

  return {
    set: (next: MapBackground): void => {
      if (next.style === wanted?.style) return;
      wanted = next;
      if (isLost) return;
      on("requested");
      ask(next);
    },
    askAgain,
    /** The same after a movement, but not after each one. */
    askAgainAfterMove: (): void => {
      const now = performance.now();
      if (!isWorthAsking() || now - movedAndAskedAt < RETRY_EVERY_MS) return;
      movedAndAskedAt = now;
      askAgain();
    },
    /** The browser has taken the drawing away: no frame is drawn, so nothing can glide. */
    isLost: () => isLost,
  };
}
