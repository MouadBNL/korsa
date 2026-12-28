import { describe, expect, it } from "vite-plus/test";
import { loadingState } from "./loading.ts";

/** The first request for the stations, on its way. */
const asking = { data: undefined, errorUpdateCount: 0, isPaused: false };

describe("whether the stations are here", () => {
  it("they are loading until the first answer", () => {
    expect(loadingState(asking)).toEqual({ type: "loading" });
  });

  it("they are here once they arrive, even when there are none", () => {
    expect(loadingState({ ...asking, data: [] })).toEqual({ type: "loaded", stations: [] });
  });

  it("they are here still when a refresh fails, or the connection is lost", () => {
    const loaded = { type: "loaded", stations: [] };
    expect(loadingState({ data: [], errorUpdateCount: 1, isPaused: false })).toEqual(loaded);
    expect(loadingState({ data: [], errorUpdateCount: 0, isPaused: true })).toEqual(loaded);
  });

  it("they failed to load after a failure, also while Korsa asks again", () => {
    expect(loadingState({ ...asking, errorUpdateCount: 1 })).toEqual({ type: "failed" });
  });

  it("they failed to load when the connection is lost before any answer", () => {
    expect(loadingState({ ...asking, isPaused: true })).toEqual({ type: "failed" });
  });
});
