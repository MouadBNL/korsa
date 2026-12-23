import { createPortal } from "react-dom";
import type { MapHandle } from "../../../lib/map.ts";
import { useMarker } from "../hooks/use-marker.effect.ts";
import { useStationLabel } from "../hooks/use-station-label.ts";
import type { Station } from "../model/station.ts";
import { TaxiTypeDot } from "./taxi-type-dot.tsx";

export type StationPinProps = {
  map: MapHandle;
  station: Station;
  /** Whether the pin is in the visible part of the map. Tab skips the pins that are not. */
  inView: boolean;
};

/** A station on the map: a real button, so a keyboard or a screen reader reaches it. */
export function StationPin({ map, station, inView }: StationPinProps) {
  const element = useMarker(map, station.position);
  const labelOf = useStationLabel();
  return createPortal(
    <button
      type="button"
      tabIndex={inView ? 0 : -1}
      aria-label={labelOf(station)}
      // The legend's words: "Taxi type, guessed from the name", then the type.
      aria-describedby={`taxi-types taxi-type-${station.taxiType}`}
      className="flex size-6 items-center justify-center rounded-full"
    >
      <TaxiTypeDot type={station.taxiType} />
    </button>,
    element,
  );
}
