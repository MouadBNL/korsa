import { fromPromise, type Result } from "@korsa/result";
import type { MapHandle, MapOptions, MapUnavailable } from "./map.ts";

/** The map's code did not download. */
type MapCodeUnavailable = { readonly type: "map_code_unavailable" };

export type MapFailure = MapCodeUnavailable | MapUnavailable;

const codeUnavailable = (): MapCodeUnavailable => ({ type: "map_code_unavailable" });

/**
 * Loads the map's code, then draws a map and hands it to `onOpen`, or why there is none. Returns how to close it, at any time: a map closed before
 * it opened never opens.
 */
export function openMap(
  options: MapOptions,
  onOpen: (map: Result<MapHandle, MapFailure>) => void,
): () => void {
  let opened: MapHandle | null = null;
  let closed = false;

  const open = async (): Promise<void> => {
    const code = await fromPromise(() => import("./map.ts"), codeUnavailable);
    if (closed) return;
    const map = code.ok ? code.value.createMap(options) : code;
    if (map.ok) opened = map.value;
    onOpen(map);
  };
  void open();

  return () => {
    closed = true;
    opened?.remove();
  };
}
