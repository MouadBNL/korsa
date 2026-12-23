import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import type { MapHandle } from "../../../lib/map.ts";
import { isTravel, readLink } from "../model/link.ts";
import { readAddress, writePosition } from "./address.ts";

/**
 * Keeps the position in the address the one on the map. The map writes it when a movement ends,
 * and only goes where the address says when the rider travels through the history: following every
 * change would send a map that has moved on back to what it wrote a moment ago.
 */
export function useMapAddress(map: MapHandle | null): void {
  const router = useRouter();
  useEffect(() => {
    if (map === null) return undefined;
    const { history } = router;

    const write = (): void => {
      // The rider may be leaving, and then this address is another page's.
      if (readAddress(router).pathname === "/") writePosition(router, map.getView().position);
    };

    const follow: Parameters<typeof history.subscribe>[0] = ({ action }) => {
      const { pathname, search } = readAddress(router);
      if (!isTravel(action.type) || pathname !== "/") return;
      const { position } = readLink(search);
      if (position !== null) map.lookAt(position);
      // Left before the map had opened: it has no position yet.
      write();
    };

    // The address of a map that has just opened says where, whatever the link was.
    write();
    const stopWriting = map.subscribe(write);
    const stopFollowing = history.subscribe(follow);
    return () => {
      stopWriting();
      stopFollowing();
    };
  }, [map, router]);
}
