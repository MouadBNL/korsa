import { fromThrowable, type Result } from "@korsa/result";
import { queryOptions } from "@tanstack/react-query";
// The research file itself, not a copy: what ships cannot differ from it.
import pilotFile from "../../../../../../research/grands-taxis/rabat-sale-temara.geojson?raw";
import { unwrapForQuery } from "../../../lib/query.adapter.ts";
import { parseStations, type MalformedStations, type Station } from "../model/station.ts";

/** The stations of the pilot file, checked. */
export function readStations(): Result<readonly Station[], MalformedStations> {
  const source = fromThrowable(
    (): unknown => JSON.parse(pilotFile),
    (cause): MalformedStations => ({ type: "malformed_stations", issues: String(cause) }),
  );
  return source.ok ? parseStations(source.value) : source;
}

/**
 * Every station of the pilot. The only place the app reads them: phase 02 replaces the file with
 * the API here. They ship with the app, so they never go stale and asking again changes nothing.
 */
export const stationsQuery = queryOptions<readonly Station[], MalformedStations>({
  queryKey: ["stations"],
  queryFn: () => unwrapForQuery(readStations()),
  staleTime: Number.POSITIVE_INFINITY,
  retry: false,
});
