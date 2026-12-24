import { useRouter, useSearch } from "@tanstack/react-router";
import type { MapPosition } from "../../../lib/geo.ts";
import { readLink, writeLink, type SharedView } from "../model/link.ts";
import { readAddress, writePosition } from "./address.ts";

type Link = SharedView & {
  /**
   * Opens a station, or none, over the map at its position of the moment. Adds a step to the
   * history, so Back returns to the previous one. Without a map the position of the link stays.
   */
  readonly select: (stationId: string | null, position: MapPosition | null) => void;
  /** What the address says at this moment, for what happens between two renders. */
  readonly readNow: () => SharedView;
};

/** The view in the address: the only place that knows which station is open. */
export function useLink(): Link {
  const link = readLink(useSearch({ from: "/" }));
  const router = useRouter();
  return {
    ...link,
    select: (stationId, position) => {
      if (position !== null) {
        // The address follows a movement when it ends. In the middle of one, Back would return to
        // where it began: say where the map is now first.
        writePosition(router, position);
        // Two changes in a row become one, and this one would be lost.
        router.history.flush();
      }
      const opened = writeLink({ position: position ?? link.position, stationId });
      void router.navigate({ to: "/", search: opened, resetScroll: false });
    },
    readNow: () => readLink(readAddress(router).search),
  };
}
