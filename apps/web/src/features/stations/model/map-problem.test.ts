import { describe, expect, it } from "vite-plus/test";
import { mapProblem } from "./map-problem.ts";

describe("what to tell about the map", () => {
  it("blames the connection when the map's code did not download, and the browser when it can't draw", () => {
    expect(mapProblem({ type: "map_code_unavailable" }, null)).toBe("notLoaded");
    expect(mapProblem({ type: "map_unavailable", cause: null }, null)).toBe("unavailable");
  });

  it("tells a missing background, not one that is only on its way", () => {
    expect(mapProblem(null, "missing")).toBe("backgroundMissing");
    expect(mapProblem(null, "loading")).toBeNull();
    expect(mapProblem(null, "shown")).toBeNull();
  });

  it("has nothing to tell while the map's code loads", () => {
    expect(mapProblem(null, null)).toBeNull();
  });
});
