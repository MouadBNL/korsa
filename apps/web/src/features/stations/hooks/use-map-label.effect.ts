import { useEffect } from "react";
import type { MapHandle } from "../../../lib/map.ts";

/** Names the map for a screen reader, in the current language. */
export function useMapLabel(map: MapHandle | null, label: string): void {
  useEffect(() => map?.setLabel(label), [map, label]);
}
