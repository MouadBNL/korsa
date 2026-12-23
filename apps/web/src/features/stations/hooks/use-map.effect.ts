import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import type { Box, MapPosition } from "../../../lib/geo.ts";
import type { MapHandle } from "../../../lib/map.ts";
import { openMap } from "../../../lib/open-map.ts";
import { PILOT_AREA, ZOOMS } from "../model/area.ts";

/** Null until the map's code has loaded; "unavailable" when it can't load or can't draw. */
type MapState = MapHandle | "unavailable" | null;

type OpenedMap = {
  /** The element the map is drawn in. */
  readonly container: RefObject<HTMLDivElement | null>;
  readonly map: MapState;
  /** Moves the map to an area. Before its code has loaded: makes it open there. */
  readonly show: (box: Box) => void;
};

/** A map that starts on `initial`, or on the area asked for while its code was loading. */
export function useMap(initial: Box | MapPosition): OpenedMap {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapState>(null);
  const asked = useRef<Box | null>(null);
  // Read once, at the start: afterwards the rider moves the map.
  const readInitial = useEffectEvent(() => initial);

  useEffect(() => {
    if (container.current === null) return undefined;
    const start = readInitial();
    const close = openMap(
      {
        container: container.current,
        initial: () => asked.current ?? start,
        limits: PILOT_AREA,
        zooms: ZOOMS,
      },
      setMap,
    );
    return () => {
      close();
      setMap(null);
    };
  }, []);

  const show = (box: Box): void => {
    if (map === null) asked.current = box;
    else if (map !== "unavailable") map.show(box);
  };
  return { container, map, show };
}
