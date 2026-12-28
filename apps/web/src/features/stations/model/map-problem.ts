import type { BackgroundStatus } from "../../../lib/map-background.ts";
import type { MapFailure } from "../../../lib/open-map.ts";

/** What to tell about the map, as keys of `stations.map` in `src/messages`. */
export type MapProblem = "notLoaded" | "unavailable" | "backgroundMissing";

const NO_MAP: Record<MapFailure["type"], MapProblem> = {
  map_code_unavailable: "notLoaded",
  map_unavailable: "unavailable",
};

/** Why there is no map, or what its background lacks. Null when there is nothing to tell. */
export function mapProblem(
  failure: MapFailure | null,
  background: BackgroundStatus | null,
): MapProblem | null {
  if (failure !== null) return NO_MAP[failure.type];
  return background === "missing" ? "backgroundMissing" : null;
}
