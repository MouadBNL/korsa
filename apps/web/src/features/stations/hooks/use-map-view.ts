import { useSyncExternalStore } from "react";
import type { MapHandle, MapView } from "../../../lib/map.ts";

const subscribeToNothing = () => () => undefined;
const nothing = () => null;

/** What the map shows now: its visible area and its background. Null without a map. */
export function useMapView(map: MapHandle | null): MapView | null {
  return useSyncExternalStore<MapView | null>(
    map?.subscribe ?? subscribeToNothing,
    map?.getView ?? nothing,
  );
}
