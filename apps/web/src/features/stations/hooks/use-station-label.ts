import { useTranslations } from "use-intl";
import type { Station } from "../model/station.ts";

/** What to call a station: its name as the source has it, or that it has none and where it is. */
export function useStationLabel(): (station: Station) => string {
  const t = useTranslations("stations");
  return ({ name, nearbyStreet }) => {
    if (name !== null) return name;
    return nearbyStreet === null ? t("unnamed") : t("unnamedNear", { street: nearbyStreet });
  };
}
