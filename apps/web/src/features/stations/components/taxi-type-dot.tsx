import type { TaxiType } from "../model/station.ts";

/** Filled when the name suggests a type, a ring when it doesn't. */
const LOOK: Record<TaxiType, string> = {
  grand: "border-2 border-surface bg-taxi-grand",
  petit: "border-2 border-surface bg-taxi-petit",
  unknown: "border-4 border-taxi-unknown bg-surface",
};

/** The colour of a taxi type, on a pin, in the list and in the legend. Decorative: the words are next to it. */
export function TaxiTypeDot({ type }: { type: TaxiType }) {
  return <span aria-hidden className={`block size-5 shrink-0 rounded-full ${LOOK[type]}`} />;
}
