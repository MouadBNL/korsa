import type { Station } from "@korsa/domain";
import { useTranslations } from "use-intl";
import { stationLabel } from "../model/station.ts";

/** Words what to call a station: its name, or that it has none and where it is. */
export function useStationLabel(): (station: Station) => string {
  const t = useTranslations("stations");
  return (station) => {
    const label = stationLabel(station);
    if (label.type === "named") return label.name;
    return label.type === "unnamed" ? t("unnamed") : t("unnamedNear", { street: label.street });
  };
}
