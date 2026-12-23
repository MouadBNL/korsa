/** Whether the streets behind the pins are there. "missing" is worth telling the rider. */
export type BackgroundStatus = "loading" | "shown" | "missing";

export type BackgroundEvent =
  /** Another background was asked for. */
  | "requested"
  /** The same one starts over: it had failed, or the browser dropped it. */
  | "restarted"
  /** Its style arrived; its tiles come next. */
  | "styleLoaded"
  | "tileLoaded"
  /** Something did not load: the style, the tile list or one tile. */
  | "failed"
  /** Nothing is on its way any more, and some of it is in view. */
  | "settled"
  /** Nothing is on its way any more, and none of it is in view. */
  | "settledBlank";

type Background = {
  readonly status: BackgroundStatus;
  readonly styled: boolean;
  readonly failed: boolean;
};

export const REQUESTED_BACKGROUND: Background = { status: "loading", styled: false, failed: false };

/**
 * What each event does. The background is missing when its style fails, or when something failed
 * and none of it is in view once everything has settled. One dropped tile, a slow connection or a
 * place with nothing to draw is not a missing one. Missing lasts until something of it shows.
 */
const AFTER: Record<BackgroundEvent, (background: Background) => Background> = {
  requested: () => REQUESTED_BACKGROUND,
  restarted: () => ({ status: "missing", styled: false, failed: false }),
  styleLoaded: (background) => ({ ...background, styled: true }),
  tileLoaded: (background) => ({ ...background, status: "shown" }),
  failed: (background) =>
    background.styled ? { ...background, failed: true } : { ...background, status: "missing" },
  settled: (background) => ({ ...background, status: "shown" }),
  settledBlank: (background) =>
    background.failed ? { ...background, status: "missing" } : background,
};

export function backgroundAfter(background: Background, event: BackgroundEvent): Background {
  return AFTER[event](background);
}
