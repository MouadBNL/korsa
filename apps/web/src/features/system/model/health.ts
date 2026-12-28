import type { ApiFailure } from "../../../lib/api-failure.ts";

/** How asking the API for its health can fail: what `system.health` declares, and any call meets. */
export type HealthFailure = ApiFailure<"system.health">;

type Unavailable = Extract<HealthFailure, { readonly type: "service_unavailable" }>;

/** Which sentence explains a failure: a key of `system.failure` in `src/messages`. */
type HealthMessage = "restarting" | "databaseUnavailable" | "unreachable" | "notUnderstood";

/** One message per reason and per failure: a new one in the contract does not compile without. */
const UNAVAILABLE: Record<Unavailable["reason"], HealthMessage> = {
  shutting_down: "restarting",
  database_unavailable: "databaseUnavailable",
};
const FAILURES: Record<Exclude<HealthFailure, Unavailable>["type"], HealthMessage> = {
  unreachable: "unreachable",
  invalid_input: "notUnderstood",
  unexpected: "notUnderstood",
};

/** Why the API is not healthy, as the message to show. The component words it. */
export function healthFailureMessage(failure: HealthFailure): HealthMessage {
  return failure.type === "service_unavailable"
    ? UNAVAILABLE[failure.reason]
    : FAILURES[failure.type];
}
