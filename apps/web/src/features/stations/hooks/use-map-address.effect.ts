import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import type { MapHandle } from "../../../lib/map.ts";
import { moveLink, readLink } from "../model/link.ts";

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
    // Straight from the history: what the components read is a moment behind.
    const read = () => router.parseLocation(history.location);

    const write = (): void => {
      const { pathname, search } = read();
      // The rider is leaving, and this address is another page's.
      if (pathname !== "/") return;
      const moved = moveLink(search, map.getView().position);
      if (moved === null) return;
      void router.navigate({ to: "/", search: moved, replace: true, resetScroll: false });
    };

    const follow: Parameters<typeof history.subscribe>[0] = ({ action }) => {
      if (action.type === "PUSH" || action.type === "REPLACE") return;
      const { pathname, search } = read();
      if (pathname !== "/") return;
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
