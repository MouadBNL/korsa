import { PILOT_AREA, type Box } from "@korsa/domain";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import type { MapPosition } from "../../../lib/geo.ts";
import type { MapHandle } from "../../../lib/map.ts";
import { openMap, type MapFailure } from "../../../lib/open-map.ts";
import { ZOOMS } from "../model/area.ts";
import { isTravel } from "../model/link.ts";

type OpenedMap = {
  /** The element the map is drawn in. */
  readonly container: RefObject<HTMLDivElement | null>;
  /** Null until the map's code has loaded, and when there is a failure. */
  readonly map: MapHandle | null;
  readonly failure: MapFailure | null;
  /** Moves the map to an area. Before its code has loaded: makes it open there. */
  readonly show: (box: Box) => void;
};

/**
 * A map that starts where `readStart` says once its code has loaded, or on the area asked for
 * meanwhile. Going back or forward in the history leaves the view that area was asked for on.
 */
export function useMap(readStart: () => Box | MapPosition): OpenedMap {
  const { history } = useRouter();
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapHandle | null>(null);
  const [failure, setFailure] = useState<MapFailure | null>(null);
  const asked = useRef<Box | null>(null);
  const start = useEffectEvent(() => asked.current ?? readStart());

  useEffect(() => {
    if (container.current === null) return undefined;
    const stopFollowing = history.subscribe(({ action }) => {
      if (isTravel(action.type)) asked.current = null;
    });
    const close = openMap(
      { container: container.current, initial: () => start(), limits: PILOT_AREA, zooms: ZOOMS },
      (opened) => {
        if (opened.ok) setMap(opened.value);
        else setFailure(opened.error);
      },
    );
    return () => {
      stopFollowing();
      close();
      setMap(null);
      setFailure(null);
    };
  }, [history]);

  const show = (box: Box): void => {
    if (map === null) asked.current = box;
    else map.show(box);
  };
  return { container, map, failure, show };
}
