import type { ApiClient } from "@korsa/contracts";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";

/**
 * How long a request waits for its whole answer before it counts as `unreachable`. The API answers
 * within 6 seconds, even when its database doesn't (`apps/api/src/main.ts`): longer than that, so
 * its answer arrives and says why.
 */
const ANSWER_LIMIT_MS = 8_000;

/**
 * Aborts with the caller's signal, or once the limit has passed. By hand, and not with
 * `AbortSignal.any()`: the oldest browsers the build supports lack it (Safari before 17.4). A timer
 * and not `AbortSignal.timeout()`, whose clock a test cannot move.
 */
function withAnswerLimit(caller: AbortSignal): AbortSignal {
  const limited = new AbortController();
  const follow = () => limited.abort(caller.reason);
  if (caller.aborted) follow();
  caller.addEventListener("abort", follow, { once: true });
  setTimeout(() => limited.abort(), ANSWER_LIMIT_MS);
  return limited.signal;
}

/**
 * The API, typed from the contract only: apps/web never imports apps/api. Same-origin `/rpc`;
 * the Vite dev server (and `vite preview`) proxies it to the API.
 *
 * `api.system.health()` resolves with the output or rejects with an `ORPCError`; a feature's
 * `api/` folder calls it through `fromPromise(..., failureOf("system.health"))` (lib/api-failure.ts),
 * so the rest of the app sees failures as values.
 */
export const api: ApiClient = createORPCClient(
  new RPCLink({
    // Resolved per call, so importing this module touches no browser global (Node tests import it),
    // and a test can stub the global `fetch` after importing it (testing/rpc-responses.ts).
    url: () => new URL("/rpc", window.location.origin),
    fetch: async (request, init) =>
      fetch(request, { ...init, signal: withAnswerLimit(request.signal) }),
  }),
);
