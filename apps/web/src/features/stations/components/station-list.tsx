import { useId } from "react";
import { useTranslations } from "use-intl";
import { useStationLabel } from "../hooks/use-station-label.ts";
import type { Station } from "../model/station.ts";
import { TaxiTypeDot } from "./taxi-type-dot.tsx";

export type StationListProps = {
  stations: readonly Station[];
  /** Whether a map says which stations these are. Without one they are all of them. */
  followsMap: boolean;
};

/** The stations in view, in words. Fills the room it is given and scrolls inside it. */
export function StationList({ stations, followsMap }: StationListProps) {
  const t = useTranslations("stations");
  const labelOf = useStationLabel();
  const headingId = useId();
  const count = stations.length;
  return (
    <section
      aria-labelledby={headingId}
      className="flex min-h-0 flex-1 flex-col border-t border-line bg-surface sm:w-64 sm:flex-none sm:border-s sm:border-t-0 lg:w-80"
    >
      <h2
        id={headingId}
        // Announced when the map has moved: the only sign of it for someone who can't see the map.
        aria-live="polite"
        className="border-b border-line px-4 py-2 text-sm font-medium text-fg-muted"
      >
        {t(followsMap ? "list.inView" : "list.all", { count })}
      </h2>
      {count === 0 ? <p className="p-4">{t("list.empty")}</p> : null}
      <ul aria-labelledby={headingId} className="min-h-0 flex-1 overflow-y-auto">
        {stations.map((station) => (
          <li
            key={station.id}
            className="flex items-start gap-3 border-b border-line px-4 py-2 last:border-b-0"
          >
            <TaxiTypeDot type={station.taxiType} />
            <div className="min-w-0 flex-1">
              {/* A name keeps its own script's direction, whatever the interface's. */}
              <bdi>{labelOf(station)}</bdi>
              <p className="text-sm text-fg-muted">
                {t(
                  station.taxiType === "unknown"
                    ? "list.unknownType"
                    : `taxiType.${station.taxiType}`,
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
