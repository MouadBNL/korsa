import { useTranslations } from "use-intl";
import { LEGEND_TITLE_ID, legendId } from "./taxi-type-ids.ts";
import { TAXI_TYPES } from "../model/station.ts";
import { TaxiTypeDot } from "./taxi-type-dot.tsx";

const OSM_COPYRIGHT = "https://www.openstreetmap.org/copyright";

/**
 * What the colours mean (each pin and row points at its line here for its description), and where the
 * stations come from. The credit stays when the background, which brings its own, is missing: the stations are OpenStreetMap data too.
 */
export function MapLegend() {
  const t = useTranslations("stations");
  return (
    <footer className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-surface px-4 py-2 text-sm">
      <h2 id={LEGEND_TITLE_ID} className="font-medium">
        {t("taxiType.title")}
      </h2>
      <ul aria-labelledby={LEGEND_TITLE_ID} className="flex flex-wrap gap-x-4 gap-y-1">
        {TAXI_TYPES.map((type) => (
          <li key={type} id={legendId(type)} className="flex items-center gap-1.5">
            <TaxiTypeDot type={type} />
            {t(`taxiType.${type}`)}
          </li>
        ))}
      </ul>
      <a href={OSM_COPYRIGHT} className="text-fg-muted underline hover:text-fg sm:ms-auto">
        {t("credit")}
      </a>
    </footer>
  );
}
