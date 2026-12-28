import { fromPromise } from "@korsa/result";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import { failureOf } from "./api-failure.ts";
import { api } from "./orpc.ts";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", { location: { origin: "http://app.test" } });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** A server that accepts the request and never answers: only giving up ends it. */
const neverAnswers = async (request: Request, init?: RequestInit) => {
  const signal = init?.signal ?? request.signal;
  await new Promise((resolve) => signal.addEventListener("abort", resolve));
  signal.throwIfAborted();
};

it("gives up on an API that never answers after 8 seconds, as when it can't be reached", async () => {
  vi.stubGlobal("fetch", neverAnswers);
  const settled = vi.fn<(result: unknown) => void>();
  void fromPromise(() => api.stations.list(), failureOf("stations.list")).then(settled);

  // The API itself may take 6 seconds to say that its database doesn't answer.
  await vi.advanceTimersByTimeAsync(7_000);
  expect(settled).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1_000);
  expect(settled).toHaveBeenCalledWith({ ok: false, error: { type: "unreachable" } });
});

it("reaches the API in the oldest browsers the build supports, which lack AbortSignal.any()", async () => {
  vi.stubGlobal("AbortSignal", { any: undefined });
  const fetched = vi.fn<(request: Request, init?: RequestInit) => Promise<Response>>(async () =>
    Response.json({ json: [] }),
  );
  vi.stubGlobal("fetch", fetched);

  await expect(fromPromise(() => api.stations.list(), failureOf("stations.list"))).resolves.toEqual(
    { ok: true, value: [] },
  );
});

it("stops the request when its caller no longer wants the answer", async () => {
  vi.stubGlobal("fetch", neverAnswers);
  const caller = new AbortController();
  const settled = vi.fn<(result: unknown) => void>();
  void fromPromise(
    () => api.stations.list(undefined, { signal: caller.signal }),
    failureOf("stations.list"),
  ).then(settled);

  await vi.advanceTimersByTimeAsync(1_000);
  expect(settled).not.toHaveBeenCalled();
  caller.abort();
  await vi.advanceTimersByTimeAsync(0);
  expect(settled).toHaveBeenCalledOnce();
});
