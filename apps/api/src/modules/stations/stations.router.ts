import { os } from "../../orpc/implementer.ts";
import { respond } from "../../orpc/procedures.ts";
import { findStations } from "./stations.repo.ts";

const list = os.stations.list.handler(async ({ context, errors }) =>
  respond(await findStations(context.db), errors),
);

export const stationsRouter = { list };
