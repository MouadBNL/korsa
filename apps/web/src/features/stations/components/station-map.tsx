import type { RefObject } from "react";
import { useTranslations } from "use-intl";
import type { MapHandle, MapView } from "../../../lib/map.ts";
import { useMapBackground } from "../hooks/use-map-background.effect.ts";
import { useMapLabel } from "../hooks/use-map-label.effect.ts";
import { contains } from "../model/area.ts";
import type { Station } from "../model/station.ts";
import { StationPin } from "./station-pin.tsx";
import { ZoomButtons } from "./zoom-buttons.tsx";

export type StationMapProps = {
  stations: readonly Station[];
  /** Where the map draws itself. */
  container: RefObject<HTMLDivElement | null>;
  map: MapHandle | "unavailable" | null;
  view: MapView | null;
};

/** The stations as pins on a map, and a line when the map or its background can't show. */
export function StationMap({ stations, container, map, view }: StationMapProps) {
  const t = useTranslations("stations.map");
  const drawn = map === "unavailable" ? null : map;
  useMapBackground(drawn);
  useMapLabel(drawn, t("canvas"));
  const problem =
    map === "unavailable"
      ? "unavailable"
      : view?.background === "missing"
        ? "backgroundMissing"
        : null;

  return (
    <div className="relative min-h-0 flex-1">
      <section aria-label={t("label")} className="h-full">
        {/* MapLibre styles this element itself: size it, never position it. */}
        <div ref={container} className="h-full w-full" />
        {drawn === null
          ? null
          : stations.map((station) => (
              <StationPin
                key={station.id}
                map={drawn}
                station={station}
                inView={view === null || contains(view.bounds, station.position)}
              />
            ))}
      </section>
      {drawn === null ? null : <ZoomButtons map={drawn} />}
      {/* Always there, so a screen reader announces the text when it arrives. */}
      <output className="pointer-events-none absolute start-14 end-3 top-3 flex">
        {problem === null ? null : (
          <span className="rounded-md border border-line-strong bg-surface px-2.5 py-1.5 text-sm">
            {t(problem)}
          </span>
        )}
      </output>
    </div>
  );
}
