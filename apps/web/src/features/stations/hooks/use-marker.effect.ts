import { useEffect, useState } from "react";
import type { Position } from "../../../lib/geo.ts";
import type { MapHandle } from "../../../lib/map.ts";

/** An element the map keeps on a position, to render a pin into with a portal. */
export function useMarker(map: MapHandle, { lng, lat }: Position): HTMLElement {
  const [element] = useState(() => document.createElement("div"));
  useEffect(() => map.addMarker(element, { lng, lat }), [map, element, lng, lat]);
  return element;
}
