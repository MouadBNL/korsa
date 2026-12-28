import type { RefObject } from "react";
import { useTranslations } from "use-intl";
import type { MapHandle } from "../../../lib/map.ts";
import { useMapBackground } from "../hooks/use-map-background.effect.ts";
import { useMapLabel } from "../hooks/use-map-label.effect.ts";
import type { MapProblem } from "../model/map-problem.ts";
import type { Station } from "../model/station.ts";
import { StationPin } from "./station-pin.tsx";
import { ZoomButtons } from "./zoom-buttons.tsx";

export type StationMapProps = {
  stations: readonly Station[];
  /** Those inside the visible part of the map. */
  inView: readonly Station[];
  selectedId: string | null;
  /** A pin was pressed: its station, and the pin's id. */
  onSelect: (station: Station, pinId: string) => void;
  /** Where the map draws itself. */
  container: RefObject<HTMLDivElement | null>;
  map: MapHandle | null;
  problem: MapProblem | null;
};

const INSTEAD_OF_MAP = "top-3 mx-3 rounded-md border border-line-strong bg-surface px-2.5 py-1.5";

/**
 * Pins stay in use without a background, so the line takes the place of its credits: over them, for
 * a background that was there before.
 */
const LOOK: Record<MapProblem, string> = {
  notLoaded: INSTEAD_OF_MAP,
  unavailable: INSTEAD_OF_MAP,
  // Rounded: under a plain full-width box, Chromium leaves as much of the top of the map unpainted.
  backgroundMissing: "bottom-0 rounded-t-md border-t border-line bg-surface py-0.5",
};

/** The stations as pins on a map, and a line when the map or its background can't show. */
export function StationMap({
  stations,
  inView,
  selectedId,
  onSelect,
  container,
  map,
  problem,
}: StationMapProps) {
  const t = useTranslations("stations.map");
  useMapBackground(map);
  useMapLabel(map, t("canvas"));

  return (
    // `isolate`: the selected pin is over the other pins, not over the card.
    <div className="relative isolate min-h-0 min-w-0 flex-1">
      <section aria-label={t("label")} className="h-full">
        {/* MapLibre styles this element itself: size it, never position it. */}
        <div ref={container} className="h-full w-full" />
        {map === null
          ? null
          : stations.map((station) => (
              <StationPin
                key={station.id}
                map={map}
                station={station}
                inView={inView.includes(station)}
                selected={station.id === selectedId}
                onSelect={onSelect}
              />
            ))}
      </section>
      {map === null ? null : <ZoomButtons map={map} />}
      {/* Always there, so a screen reader announces the text when it arrives. */}
      <output
        className={`absolute inset-x-0 z-10 text-center text-sm ${problem === null ? "" : LOOK[problem]}`}
      >
        {problem === null ? null : t(problem)}
      </output>
    </div>
  );
}
