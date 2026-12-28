/**
 * MapLibre behind a small interface, in one place. Reach this file only through `import()`:
 * MapLibre weighs about 1 MB, and nothing else on the page should wait for it.
 *
 * Pins and movement never wait for the background, so they work when it cannot load.
 */
import type { Box, Position } from "@korsa/domain";
import { fromThrowable, ok, type Result } from "@korsa/result";
import { Map as MapLibreMap, Marker, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import { drawBackground, type MapBackground } from "./draw-background.ts";
import type { MapPosition } from "./geo.ts";
import { REQUESTED_BACKGROUND, type BackgroundStatus } from "./map-background.ts";
import { roomAround } from "./map-room.ts";
import "./map.css";

setWorkerUrl(workerUrl);

/** What the map shows now. A new object after each change, for `useSyncExternalStore`. */
export type MapView = {
  /** The visible area. Follows a movement when it ends, not on every frame. */
  readonly bounds: Box;
  /** Where the last movement ended. A new size changes what is visible, not this. */
  readonly position: MapPosition;
  readonly background: BackgroundStatus;
};

export type MapHandle = {
  readonly getView: () => MapView;
  readonly subscribe: (listener: () => void) => () => void;
  /** Moves the map until all of `box` is visible, with room around it. */
  readonly show: (box: Box) => void;
  /** Where the map is at this moment, even in the middle of a movement. */
  readonly getPosition: () => MapPosition;
  /** Puts the map on a position at once, even in the middle of a movement. */
  readonly lookAt: (position: MapPosition) => void;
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
  /** What to show first. Asked for when the map starts, once its code has loaded. */
  readonly initial: () => Box | MapPosition;
  /** The map cannot be panned or zoomed out of this area. */
  readonly limits: Box;
  readonly zooms: { readonly min: number; readonly max: number };
};

/** The browser cannot draw the map: no WebGL. */
export type MapUnavailable = { readonly type: "map_unavailable"; readonly cause: unknown };

/** Closer than this, one station alone would show none of the streets around it. */
const MAX_FIT_ZOOM = 15;

const corners = (box: Box): [[number, number], [number, number]] => [
  [box.west, box.south],
  [box.east, box.north],
];

/** Leaves room for a pin at the edge of the box, clear of the controls over the map. */
const fitIn = (container: HTMLElement) => ({
  padding: roomAround(container.clientHeight),
  maxZoom: MAX_FIT_ZOOM,
});

function boundsOf(map: MapLibreMap): Box {
  const bounds = map.getBounds();
  return {
    west: bounds.getWest(),
    south: bounds.getSouth(),
    east: bounds.getEast(),
    north: bounds.getNorth(),
  };
}

function positionOf(map: MapLibreMap): MapPosition {
  const { lng, lat } = map.getCenter();
  return { center: { lng, lat }, zoom: map.getZoom() };
}

export function createMap(options: MapOptions): Result<MapHandle, MapUnavailable> {
  const initial = options.initial();
  const started = fromThrowable(
    () =>
      new MapLibreMap({
        container: options.container,
        ...("center" in initial
          ? { center: initial.center, zoom: initial.zoom }
          : { bounds: corners(initial), fitBoundsOptions: fitIn(options.container) }),
        maxBounds: corners(options.limits),
        minZoom: options.zooms.min,
        maxZoom: options.zooms.max,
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
  return started.ok ? ok(handleOf(started.value)) : started;
}

function handleOf(map: MapLibreMap): MapHandle {
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();

  const listeners = new Set<() => void>();
  // MapLibre announces movements, not where it starts.
  let view: MapView = {
    bounds: boundsOf(map),
    position: positionOf(map),
    background: REQUESTED_BACKGROUND.status,
  };
  // Whether the next end of a movement is only a new size settling, not somebody moving the map.
  let isResizing = false;

  const update = (change: Partial<MapView>): void => {
    view = { ...view, ...change };
    for (const listener of listeners) listener();
  };
  const background = drawBackground(map, (status) => update({ background: status }));

  // The area the map is gliding to, and whether it changed size on the way.
  let goal: Box | null = null;
  let hasResized = false;
  /** Goes somewhere else instead: the movement this ends has no goal to reach any more. */
  const move = (go: (options: { readonly animate: boolean }) => void): void => {
    goal = null;
    hasResized = false;
    go({ animate: !background.isLost() });
  };
  const show = (box: Box): void => {
    move((options) => map.fitBounds(corners(box), { ...fitIn(map.getContainer()), ...options }));
    if (map.isMoving()) goal = box;
  };

  map.on("moveend", ({ originalEvent }) => {
    const missed = hasResized && originalEvent === undefined ? goal : null;
    goal = null;
    hasResized = false;
    // It aimed at the size it had when it left.
    if (missed !== null) {
      show(missed);
      return;
    }
    if (!isResizing) {
      update({ bounds: boundsOf(map), position: positionOf(map) });
      background.askAgainAfterMove();
    }
    isResizing = false;
  });
  map.on("resize", () => {
    // A map at rest announces a movement right after this. One that moves goes on moving.
    if (map.isMoving()) {
      hasResized = true;
    } else {
      // A large map may not fit so far out, and has zoomed in. Back at a size that does, it returns.
      isResizing = true;
      map.jumpTo(view.position);
      isResizing = true;
    }
    update({ bounds: boundsOf(map) });
  });
  // Comes after the background's own listener, so `show` jumps.
  map.on("webglcontextlost", () => {
    if (goal === null) map.stop();
    else show(goal);
  });
  globalThis.addEventListener("online", background.askAgain);

  return {
    getView: () => view,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    show,
    getPosition: () => (map.isMoving() ? positionOf(map) : view.position),
    lookAt: ({ center, zoom }) => move(() => map.jumpTo({ center, zoom })),
    zoomIn: () => move((options) => map.zoomIn(options)),
    zoomOut: () => move((options) => map.zoomOut(options)),
    setBackground: background.set,
    setLabel: (label) => map.getCanvas().setAttribute("aria-label", label),
    addMarker: (element, { lng, lat }) => {
      const marker = new Marker({ element }).setLngLat([lng, lat]).addTo(map);
      return () => marker.remove();
    },
    remove: () => {
      globalThis.removeEventListener("online", background.askAgain);
      map.remove();
    },
  };
}
