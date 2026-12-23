import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import type { Box } from "../../../lib/geo.ts";
import type { MapHandle } from "../../../lib/map.ts";
import { openMap } from "../../../lib/open-map.ts";
import { PILOT_AREA } from "../model/area.ts";

/** Null until the map's code has loaded; "unavailable" when it can't load or can't draw. */
type MapState = MapHandle | "unavailable" | null;

/** A map drawn in the element that gets the ref, starting on `initial`. */
export function useMap(initial: Box): readonly [RefObject<HTMLDivElement | null>, MapState] {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapState>(null);
  // Read once, when the map starts: afterwards the rider moves it.
  const initialBox = useEffectEvent(() => initial);

  useEffect(() => {
    if (container.current === null) return undefined;
    const close = openMap(
      { container: container.current, initial: initialBox(), limits: PILOT_AREA },
      setMap,
    );
    return () => {
      close();
      setMap(null);
    };
  }, []);

  return [container, map];
}
