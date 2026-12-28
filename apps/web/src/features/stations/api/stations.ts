import type { Station } from "@korsa/domain";
import { fromPromise } from "@korsa/result";
import { queryOptions } from "@tanstack/react-query";
import { failureOf, type ApiFailure } from "../../../lib/api-failure.ts";
import { api } from "../../../lib/orpc.ts";
import { unwrapForQuery } from "../../../lib/query.adapter.ts";

/**
 * Every station Korsa has, from the API: the only place the app reads them. No copy ships with the
 * app, so an outage shows. Nothing changes a station yet, so once they are here they stay fresh.
 */
export const stationsQuery = queryOptions<readonly Station[], ApiFailure<"stations.list">>({
  queryKey: ["stations"],
  queryFn: async () =>
    unwrapForQuery(await fromPromise(() => api.stations.list(), failureOf("stations.list"))),
  staleTime: Number.POSITIVE_INFINITY,
});
