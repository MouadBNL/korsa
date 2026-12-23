import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { stationsQuery } from "../api/stations.ts";
import { useMapView } from "../hooks/use-map-view.ts";
import { useMap } from "../hooks/use-map.effect.ts";
import { useReturnFocus } from "../hooks/use-return-focus.ts";
import { boxOfArea, stationsInView, type Station } from "../model/station.ts";
import { AreaButtons } from "./area-buttons.tsx";
import { MapLegend } from "./map-legend.tsx";
import { StationCard } from "./station-card.tsx";
import { StationList } from "./station-list.tsx";
import { StationMap } from "./station-map.tsx";

/**
 * Every station of the pilot on a map that opens on Rabat, and a list of those in view: beside the
 * map, or below it on a narrow screen. Selecting one in either opens its card. Fills the height it
 * is given.
 */
export function StationExplorer() {
  const stations = useQuery(stationsQuery);
  const t = useTranslations("stations");
  if (stations.isError) {
    return (
      <p role="alert" className="p-4">
        {t("unreadable")}
      </p>
    );
  }
  // The route's loader waits for the stations, so this does not show.
  return stations.isPending ? null : <Explorer stations={stations.data} />;
}

function Explorer({ stations }: { stations: readonly Station[] }) {
  const [container, map] = useMap(boxOfArea(stations, "rabat"));
  const drawn = map === "unavailable" ? null : map;
  const view = useMapView(drawn);
  // Null until the map's code has loaded, so the list does not wait for it.
  const inView = stationsInView(stations, view?.bounds ?? null);
  // The one selection the map, the list and the card share. It outlives the view.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const room = useRef<HTMLDivElement>(null);
  const returnFocus = useReturnFocus();
  const select = (station: Station, openedFrom: string) => {
    returnFocus.openedFrom(openedFrom);
    setSelectedId(station.id);
  };
  return (
    <>
      <AreaButtons onShow={(area) => drawn?.show(boxOfArea(stations, area))} />
      <div ref={room} className="relative flex min-h-0 flex-1 flex-col sm:flex-row">
        <StationMap
          stations={stations}
          inView={inView}
          selectedId={selectedId}
          onSelect={select}
          container={container}
          map={map}
          background={view?.background ?? null}
        />
        <StationList
          stations={inView}
          followsMap={view !== null}
          selectedId={selectedId}
          onSelect={select}
        />
        <StationCard
          station={stations.find((station) => station.id === selectedId) ?? null}
          onClose={() => setSelectedId(null)}
          room={room}
          returnFocus={returnFocus.target}
        />
      </div>
      <MapLegend />
    </>
  );
}
