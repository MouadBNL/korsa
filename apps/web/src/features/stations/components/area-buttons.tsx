import { Button } from "@korsa/ui";
import { useTranslations } from "use-intl";
import { AREAS, type Area } from "../model/station.ts";

/** Buttons that move the map to a city, or to all of them. They filter nothing. */
export function AreaButtons({ onShow }: { onShow: (area: Area) => void }) {
  const t = useTranslations("stations.area");
  return (
    <fieldset className="flex flex-wrap gap-2 px-4 pb-2" aria-label={t("label")}>
      {AREAS.map((area) => (
        <Button key={area} onClick={() => onShow(area)}>
          {t(area)}
        </Button>
      ))}
    </fieldset>
  );
}
