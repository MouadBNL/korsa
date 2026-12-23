import { fromPromise } from "@korsa/result";
import type { MapHandle, MapOptions } from "./map.ts";

const codeUnavailable = () => ({ type: "map_code_unavailable" as const });

/**
 * Loads the map's code, then draws a map and hands it to `onOpen`: "unavailable" when the code
 * can't load or the browser can't draw. Returns how to close it, at any time: a map closed before
 * it opened never opens.
 */
export function openMap(
  options: MapOptions,
  onOpen: (map: MapHandle | "unavailable") => void,
): () => void {
  let opened: MapHandle | null = null;
  let closed = false;

  const open = async (): Promise<void> => {
    const code = await fromPromise(() => import("./map.ts"), codeUnavailable);
    if (closed) return;
    const map = code.ok ? code.value.createMap(options) : code;
    if (map.ok) opened = map.value;
    onOpen(map.ok ? map.value : "unavailable");
  };
  void open();

  return () => {
    closed = true;
    opened?.remove();
  };
}
