import { Drawer } from "@korsa/ui";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { useStationLabel } from "../hooks/use-station-label.ts";
import type { Station } from "../model/station.ts";
import { CARD_PLACE } from "./side-column.ts";
import { StationDetails } from "./station-details.tsx";

export type StationCardProps = {
  /** The selected station. Null closes the card. */
  station: Station | null;
  onClose: () => void;
  /** The element that holds the map and the list. Null until it is on the page. */
  room: HTMLElement | null;
  /** What gets the focus when the card of this station closes. */
  returnFocus: (station: Station) => HTMLElement | null;
};

/**
 * Everything the source says about the selected station. Over the list, which leaves the whole map
 * in sight, and on a wide screen next to it. The page stays in use, and the map keeps its size.
 */
export function StationCard({ station, onClose, room, returnFocus }: StationCardProps) {
  const t = useTranslations("stations.card");
  const labelOf = useStationLabel();
  // Kept while the card closes, so it doesn't empty itself on its way out.
  const [shown, setShown] = useState(station);
  if (station !== null && station !== shown) setShown(station);

  return (
    <Drawer
      open={station !== null}
      onClose={onClose}
      title={shown === null ? null : <bdi>{labelOf(shown)}</bdi>}
      closeLabel={t("close")}
      room={room}
      returnFocus={() => (shown === null ? null : returnFocus(shown))}
      className={CARD_PLACE}
    >
      {shown === null ? null : <StationDetails station={shown} />}
    </Drawer>
  );
}
