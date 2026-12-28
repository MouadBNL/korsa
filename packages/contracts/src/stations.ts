import { Station } from "@korsa/domain";
import { oc } from "@orpc/contract";
import * as z from "zod";
import { SERVICE_UNAVAILABLE } from "./errors.ts";

/**
 * `stations.list`: every station Korsa has, always in the same order: those added first come first.
 * None when the database was never seeded.
 */
const list = oc.output(z.array(Station)).errors({ SERVICE_UNAVAILABLE });

export const stations = { list };
