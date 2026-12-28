import type { Station } from "@korsa/domain";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { stationsQuery } from "../api/stations.ts";
import { useLink } from "../hooks/use-link.ts";
import { useMapAddress } from "../hooks/use-map-address.effect.ts";
import { useMapView } from "../hooks/use-map-view.ts";
import { useMap } from "../hooks/use-map.effect.ts";
import { useReturnFocus } from "../hooks/use-return-focus.ts";
import { startOf } from "../model/link.ts";
import { mapProblem } from "../model/map-problem.ts";
import { boxOfArea, stationsInView } from "../model/station.ts";
import { AreaButtons } from "./area-buttons.tsx";
import { MapLegend } from "./map-legend.tsx";
import { StationCard } from "./station-card.tsx";
import { StationList } from "./station-list.tsx";
import { StationMap } from "./station-map.tsx";
import { StationsLoading } from "./stations-loading.tsx";
import { StationsNotLoaded } from "./stations-not-loaded.tsx";

/**
 * Every station of the pilot on a map that opens on Rabat, and a list of those in view: beside the
 * map, or below it on a narrow screen. Selecting one in either opens its card. The address says
 * where the map is and which card is open, so a link reopens both. Fills the height it is given.
 */
export function StationExplorer() {
  const stations = useQuery(stationsQuery);
  const [retried, setRetried] = useState(false);
  const { data, errorUpdateCount: failures } = stations;
  // First, so stations already here outlive a failed refresh.
  if (data !== undefined) return <Explorer stations={data} takesFocus={retried} />;
  // Not `isError`: that is false again while Korsa retries, and the message stays meanwhile. Paused:
  // the connection is lost, so nothing is on its way.
  if (failures === 0 && !stations.isPaused) return <StationsLoading />;
  return (
    <StationsNotLoaded
      failures={failures}
      retrying={stations.isFetching}
      onRetry={() => {
        setRetried(true);
        void stations.refetch();
      }}
    />
  );
}

type ExplorerProps = {
  stations: readonly Station[];
  /** It takes the place of the button the rider has just pressed. */
  takesFocus: boolean;
};

function Explorer({ stations, takesFocus }: ExplorerProps) {
  // Which station is open, for the map, the list and the card alike. It outlives the view.
  const link = useLink();
  const { container, map, failure, show } = useMap(() => startOf(stations, link.readNow()));
  const view = useMapView(map);
  useMapAddress(map);
  // Null until the map's code has loaded, so the list does not wait for it.
  const inView = stationsInView(stations, view?.bounds ?? null);
  const selected = stations.find((station) => station.id === link.stationId) ?? null;
  const [room, setRoom] = useState<HTMLDivElement | null>(null);
  const returnFocus = useReturnFocus();
  const positionNow = () => map?.getPosition() ?? null;
  const select = (station: Station, openedFrom: string) => {
    returnFocus.openedFrom(openedFrom);
    link.select(station.id, positionNow());
  };
  return (
    <>
      <AreaButtons onShow={(area) => show(boxOfArea(stations, area))} />
      {link.stationId !== null && selected === null ? <UnknownStation /> : null}
      <div ref={setRoom} className="relative flex min-h-0 flex-1 flex-col sm:flex-row">
        <StationMap
          stations={stations}
          inView={inView}
          selectedId={link.stationId}
          onSelect={select}
          container={container}
          map={map}
          problem={mapProblem(failure, view?.background ?? null)}
        />
        <StationList
          stations={inView}
          followsMap={view !== null}
          takesFocus={takesFocus}
          selectedId={link.stationId}
          onSelect={select}
        />
        <StationCard
          station={selected}
          onClose={() => link.select(null, positionNow())}
          room={room}
          returnFocus={returnFocus.target}
        />
      </div>
      <MapLegend />
    </>
  );
}

/** The rest works as if the link had named no station. Opening one takes this away. */
function UnknownStation() {
  const t = useTranslations("stations");
  return (
    <p role="alert" className="px-4 pb-2">
      {t("unknownStation")}
    </p>
  );
}
