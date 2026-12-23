import { useNavigate, useRouter, useSearch } from "@tanstack/react-router";
import type { MapPosition } from "../../../lib/geo.ts";
import { moveLink, readLink, writeLink, type SharedView } from "../model/link.ts";

type Link = SharedView & {
  /**
   * Opens a station, or none, over the map at its position of the moment. Adds a step to the
   * history, so Back returns to the previous one. Without a map the position of the link stays.
   */
  readonly select: (stationId: string | null, position: MapPosition | null) => void;
};

/** The view in the address: the only place that knows which station is open. */
export function useLink(): Link {
  const search = useSearch({ from: "/" });
  const link = readLink(search);
  const { history } = useRouter();
  const navigate = useNavigate({ from: "/" });
  return {
    ...link,
    select: (stationId, position) => {
      // The address follows a movement when it ends. In the middle of one, Back would return to
      // where it began: say where the map is now first.
      const moved = position === null ? null : moveLink(search, position);
      if (moved !== null) {
        // The router scrolls to the top unless told not to.
        void navigate({ to: "/", search: moved, replace: true, resetScroll: false });
        // Two changes in a row become one, and this one would be lost.
        history.flush();
      }
      const opened = writeLink({ position: position ?? link.position, stationId });
      void navigate({ to: "/", search: opened, resetScroll: false });
    },
  };
}
