import { describe, expect, it } from "vite-plus/test";
import { healthFailureMessage, type HealthFailure } from "./health.ts";

describe("healthFailureMessage", () => {
  it.each<[HealthFailure, string]>([
    [{ type: "service_unavailable", reason: "shutting_down" }, "restarting"],
    [{ type: "service_unavailable", reason: "database_unavailable" }, "databaseUnavailable"],
    [{ type: "unreachable" }, "unreachable"],
    [{ type: "invalid_input" }, "notUnderstood"],
    [{ type: "unexpected" }, "notUnderstood"],
  ])("picks the message for %j", (failure, message) => {
    expect(healthFailureMessage(failure)).toBe(message);
  });
});
