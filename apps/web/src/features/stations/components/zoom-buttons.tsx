import { Button } from "@korsa/ui";
import { Minus, Plus } from "lucide-react";
import { useTranslations } from "use-intl";
import type { MapHandle } from "../../../lib/map.ts";

/** Our own rather than MapLibre's, which can't change language and are white in the dark theme. */
export function ZoomButtons({ map }: { map: MapHandle }) {
  const t = useTranslations("stations.map");
  return (
    <div className="absolute start-3 top-3 flex flex-col gap-1">
      <Button aria-label={t("zoomIn")} className="w-8 px-0" onClick={map.zoomIn}>
        <Plus aria-hidden />
      </Button>
      <Button aria-label={t("zoomOut")} className="w-8 px-0" onClick={map.zoomOut}>
        <Minus aria-hidden />
      </Button>
    </div>
  );
}
