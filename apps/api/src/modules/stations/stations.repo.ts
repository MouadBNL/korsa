import { stations, tryQuery, type Db } from "@korsa/db";
import type { Station } from "@korsa/domain";
import { ok, type Result } from "@korsa/result";
import { unavailable, unexpected, type Unavailable, type Unexpected } from "../../errors.ts";

/** Every station. Their IDs sort by creation, so seeded ones come in the order of their file. */
export async function findStations(db: Db): Promise<Result<Station[], Unavailable | Unexpected>> {
  const found = await tryQuery(() => db.select().from(stations).orderBy(stations.id));
  if (!found.ok) {
    return found.error.type === "db_unavailable"
      ? unavailable("database_unavailable")
      : unexpected(found.error.constraint);
  }
  return ok(
    found.value.map(({ position, ...fields }) => ({
      ...fields,
      position: { lng: position.x, lat: position.y },
    })),
  );
}
