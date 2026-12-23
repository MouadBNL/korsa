/**
 * MapLibre behind a small interface, in one place. Reach this file only through `import()`:
 * MapLibre weighs about 1 MB, and nothing else on the page should wait for it.
 *
 * Pins and movement never wait for the background, so they work when it cannot load.
 */
import { fromThrowable, type Result } from "@korsa/result";
import { Map as MapLibreMap, Marker, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import * as z from "zod";
import type { Box, Position } from "./geo.ts";
import {
  backgroundAfter,
  REQUESTED_BACKGROUND,
  type BackgroundEvent,
  type BackgroundStatus,
} from "./map-background.ts";
import "./map.css";

setWorkerUrl(workerUrl);

/** What the map shows now. A new object after each change, for `useSyncExternalStore`. */
export type MapView = {
  /** The visible area. Follows a movement when it ends, not on every frame. */
  readonly bounds: Box;
  readonly background: BackgroundStatus;
};

export type MapBackground = {
  /** Address of a MapLibre style. */
  readonly style: string;
  /** Lightens street and place names: the dark style draws them too dim to read. */
  readonly lightenLabels: boolean;
};

export type MapHandle = {
  readonly getView: () => MapView;
  readonly subscribe: (listener: () => void) => () => void;
  /** Moves the map until all of `box` is visible, with room around it. */
  readonly show: (box: Box) => void;
  readonly zoomIn: () => void;
  readonly zoomOut: () => void;
  readonly setBackground: (background: MapBackground) => void;
  /** Accessible name of the map itself, which the arrow, plus and minus keys move. */
  readonly setLabel: (label: string) => void;
  /** Keeps `element` centred on a position. Returns its removal. */
  readonly addMarker: (element: HTMLElement, position: Position) => () => void;
  /** Frees the map and everything it holds. */
  readonly remove: () => void;
};

export type MapOptions = {
  readonly container: HTMLElement;
  /** What to show first. */
  readonly initial: Box;
  /** The map cannot be panned or zoomed out of this area. */
  readonly limits: Box;
};

/** The browser cannot draw the map: no WebGL. */
type MapUnavailable = { readonly type: "map_unavailable"; readonly cause: unknown };

/** Room for a pin at the edge of the box, clear of the controls over the map. */
const FIT = { padding: 60, maxZoom: 15 };
/** The lowest zoom ever needed; `limits` stops the map well before it. */
const MIN_ZOOM = 8;

/** Readable on the dark style's near-black, where its own greys reach 2.4:1. */
const LIGHT_LABEL = "#b4b4bb";
/** Street and place names, in the OpenMapTiles data both styles draw. */
const LABEL_LAYERS = new Set(["transportation_name", "place"]);

const LoadedTile = z.object({ state: z.literal("loaded") });

const corners = (box: Box): [[number, number], [number, number]] => [
  [box.west, box.south],
  [box.east, box.north],
];

function boundsOf(map: MapLibreMap): Box {
  const bounds = map.getBounds();
  return {
    west: bounds.getWest(),
    south: bounds.getSouth(),
    east: bounds.getEast(),
    north: bounds.getNorth(),
  };
}

function lightenLabels(map: MapLibreMap): void {
  for (const layer of map.getStyle().layers) {
    if (layer.type !== "symbol" || !LABEL_LAYERS.has(layer["source-layer"] ?? "")) continue;
    map.setPaintProperty(layer.id, "text-color", LIGHT_LABEL);
  }
}

export function createMap(options: MapOptions): Result<MapHandle, MapUnavailable> {
  const started = fromThrowable(
    () =>
      new MapLibreMap({
        container: options.container,
        bounds: corners(options.initial),
        fitBoundsOptions: FIT,
        maxBounds: corners(options.limits),
        minZoom: MIN_ZOOM,
        renderWorldCopies: false,
        // Always north up and flat: turning the map helps nobody find a station.
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        // Always readable, never folded behind a button.
        attributionControl: { compact: false },
      }),
    (cause): MapUnavailable => ({ type: "map_unavailable", cause }),
  );
  return started.ok ? { ok: true, value: handleOf(started.value) } : started;
}

function handleOf(map: MapLibreMap): MapHandle {
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();

  const listeners = new Set<() => void>();
  let background = REQUESTED_BACKGROUND;
  let current: MapBackground | null = null;
  // MapLibre announces movements, not where it starts.
  let view: MapView = { bounds: boundsOf(map), background: background.status };

  const update = (change: Partial<MapView>): void => {
    view = { ...view, ...change };
    for (const listener of listeners) listener();
  };
  const onBackground = (event: BackgroundEvent): void => {
    background = backgroundAfter(background, event);
    if (background.status !== view.background) update({ background: background.status });
  };

  map.on("moveend", () => update({ bounds: boundsOf(map) }));
  map.on("resize", () => update({ bounds: boundsOf(map) }));
  map.on("error", () => onBackground("failed"));
  map.on("idle", () => onBackground("settled"));
  map.on("style.load", () => {
    onBackground("styleLoaded");
    if (current?.lightenLabels === true) lightenLabels(map);
  });
  map.on("sourcedata", (event) => {
    if (LoadedTile.safeParse(event.tile).success) onBackground("tileLoaded");
  });

  return {
    getView: () => view,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    show: (box) => map.fitBounds(corners(box), FIT),
    zoomIn: () => map.zoomIn(),
    zoomOut: () => map.zoomOut(),
    setBackground: (next) => {
      if (next.style === current?.style) return;
      current = next;
      onBackground("requested");
      // Without `diff`, `style.load` fires for every background, not only the first.
      map.setStyle(next.style, { diff: false });
    },
    setLabel: (label) => map.getCanvas().setAttribute("aria-label", label),
    addMarker: (element, { lng, lat }) => {
      const marker = new Marker({ element }).setLngLat([lng, lat]).addTo(map);
      return () => marker.remove();
    },
    remove: () => map.remove(),
  };
}
