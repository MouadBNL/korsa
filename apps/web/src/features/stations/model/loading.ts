import type { Station } from "@korsa/domain";

/** What the query of the stations says about them. */
type StationsQueryState = {
  readonly data: readonly Station[] | undefined;
  /** How many times loading them has failed. */
  readonly errorUpdateCount: number;
  /** The connection is lost, so nothing is on its way. */
  readonly isPaused: boolean;
};

type LoadingState =
  | { readonly type: "loaded"; readonly stations: readonly Station[] }
  | { readonly type: "loading" }
  | { readonly type: "failed" };

/**
 * Whether there are stations to show. Those already here outlive a failed refresh, and a failure
 * lasts until some arrive: the query's own `isError` is false again while Korsa retries.
 */
export function loadingState({
  data,
  errorUpdateCount,
  isPaused,
}: StationsQueryState): LoadingState {
  if (data !== undefined) return { type: "loaded", stations: data };
  return { type: errorUpdateCount === 0 && !isPaused ? "loading" : "failed" };
}
