import type { Station } from "@korsa/domain";
import { useTranslations } from "use-intl";
import { LIST_HEADING_ID, rowId } from "../hooks/use-return-focus.ts";
import { useStationLabel } from "../hooks/use-station-label.ts";
import { taxiTypeDescription } from "./taxi-type-ids.ts";
import { LIST_COLUMN } from "./side-column.ts";
import { TaxiTypeDot } from "./taxi-type-dot.tsx";

export type StationListProps = {
  stations: readonly Station[];
  /** Whether a map says which stations these are. Without one they are all of them. */
  followsMap: boolean;
  /** Whether its heading gets the focus when the list appears. */
  takesFocus: boolean;
  selectedId: string | null;
  /** A row was pressed: its station, and the row's id. */
  onSelect: (station: Station, rowId: string) => void;
};

const focus = (heading: HTMLElement | null) => heading?.focus({ preventScroll: true });

/** The stations in view, in words. Fills the room it is given and scrolls inside it. */
export function StationList({
  stations,
  followsMap,
  takesFocus,
  selectedId,
  onSelect,
}: StationListProps) {
  const t = useTranslations("stations");
  const labelOf = useStationLabel();
  const count = stations.length;
  return (
    <section
      aria-labelledby={LIST_HEADING_ID}
      className={`flex min-h-0 flex-1 flex-col border-t border-line bg-surface sm:border-s sm:border-t-0 ${LIST_COLUMN}`}
    >
      <h2
        id={LIST_HEADING_ID}
        ref={takesFocus ? focus : null}
        // Also gets the focus when the card closes on a station that has left the list.
        tabIndex={-1}
        // Announced when the map has moved: the only sign of it for someone who can't see the map.
        aria-live="polite"
        className="border-b border-line px-4 py-2 text-sm font-medium text-fg-muted"
      >
        {t(followsMap ? "list.inView" : "list.all", { count })}
      </h2>
      {count === 0 ? <p className="p-4">{t("list.empty")}</p> : null}
      <ul aria-labelledby={LIST_HEADING_ID} className="min-h-0 flex-1 overflow-y-auto">
        {stations.map((station) => (
          <li key={station.id} className="border-b border-line last:border-b-0">
            <button
              type="button"
              id={rowId(station)}
              aria-current={station.id === selectedId}
              aria-describedby={taxiTypeDescription(station.taxiType)}
              onClick={() => onSelect(station, rowId(station))}
              className="flex w-full items-start gap-3 border-s-4 border-transparent py-2 ps-3 pe-4 text-start hover:bg-hover focus-visible:-outline-offset-2 aria-current:border-accent aria-current:bg-active"
            >
              <TaxiTypeDot type={station.taxiType} />
              <span className="min-w-0 flex-1">
                {/* A name keeps its own script's direction, whatever the interface's. */}
                <bdi>{labelOf(station)}</bdi>
                <span className="block text-sm text-fg-muted">
                  {t(
                    station.taxiType === "unknown"
                      ? "list.unknownType"
                      : `taxiType.${station.taxiType}`,
                  )}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
