import { useRef } from "react";
import type { Station } from "../model/station.ts";

/** Ids of the elements that can get the focus back when the card closes. */
export const LIST_HEADING_ID = "stations-in-view";
export const pinId = (station: Station) => `pin-${station.id}`;
export const rowId = (station: Station) => `row-${station.id}`;

export type ReturnFocus = {
  /** Remembers that the card was opened from the pin or row with this id. */
  readonly openedFrom: (id: string) => void;
  /** Where the focus goes when the card of `station` closes. */
  readonly target: (station: Station) => HTMLElement | null;
};

/**
 * Takes a rider who closes the card back to where they were: the pin or row they opened it from.
 * Once the station has left the view neither is there to go back to, so the list's heading it is.
 */
export function useReturnFocus(): ReturnFocus {
  const opener = useRef<string | null>(null);
  return {
    openedFrom: (id) => {
      opener.current = id;
    },
    target: (station) => {
      // Only stations in view have a row. A pin outside the view exists, but nobody can see it.
      const row = document.getElementById(rowId(station));
      if (row === null) return document.getElementById(LIST_HEADING_ID);
      if (opener.current === pinId(station)) return document.getElementById(opener.current);
      // The list may have changed under the card, and closing it doesn't scroll by itself.
      row.scrollIntoView({ block: "nearest" });
      return row;
    },
  };
}
