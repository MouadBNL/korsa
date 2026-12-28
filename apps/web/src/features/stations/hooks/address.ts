import type { RegisteredRouter } from "@tanstack/react-router";
import type { MapPosition } from "../../../lib/geo.ts";
import { moveLink } from "../model/link.ts";

/** Straight from the history: what the components read is a moment behind. */
export const readAddress = (router: RegisteredRouter) =>
  router.parseLocation(router.history.location);

/** Writes where the map is over the current step of the history, unless it already says so. */
export function writePosition(router: RegisteredRouter, position: MapPosition): void {
  const moved = moveLink(readAddress(router).search, position);
  if (moved === null) return;
  // The router scrolls to the top unless told not to.
  void router.navigate({ to: "/", search: moved, replace: true, resetScroll: false });
}
