import { Skeleton } from "@korsa/ui";
import { LIST_COLUMN } from "./side-column.ts";

/** One per row, as uneven as the names they stand in for. */
const ROWS = ["w-40", "w-52", "w-32", "w-48", "w-36"];

/** In the place of the map and the list until the stations arrive. It claims nothing about them. */
export function StationsLoading() {
  return (
    <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
      <div className="min-h-0 flex-1 p-4">
        <Skeleton className="h-full" />
      </div>
      <div className={`flex min-h-0 flex-1 flex-col gap-6 overflow-hidden p-4 ${LIST_COLUMN}`}>
        {ROWS.map((width) => (
          <Skeleton key={width} className={`h-4 flex-none ${width}`} />
        ))}
      </div>
    </div>
  );
}
