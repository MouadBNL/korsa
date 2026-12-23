import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "use-intl";
import { stationsQuery } from "../api/stations.ts";
import { useMapView } from "../hooks/use-map-view.ts";
import { useMap } from "../hooks/use-map.effect.ts";
import { boxOfArea, type Station } from "../model/station.ts";
import { AreaButtons } from "./area-buttons.tsx";
import { MapLegend } from "./map-legend.tsx";
import { StationMap } from "./station-map.tsx";

/** Every station of the pilot on a map that opens on Rabat. Fills the height it is given. */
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
  return (
    <>
      <AreaButtons onShow={(area) => drawn?.show(boxOfArea(stations, area))} />
      <StationMap stations={stations} container={container} map={map} view={view} />
      <MapLegend />
    </>
  );
}
