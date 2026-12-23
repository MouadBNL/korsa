/** Whether the streets behind the pins are there. "missing" is worth telling the rider. */
export type BackgroundStatus = "loading" | "shown" | "missing";

export type BackgroundEvent =
  /** Another background was asked for. */
  | "requested"
  /** Its style arrived; its tiles come next. */
  | "styleLoaded"
  | "tileLoaded"
  /** Something did not load: the style, the tile list or one tile. */
  | "failed"
  /** Nothing is on its way any more. */
  | "settled";

type Background = {
  readonly status: BackgroundStatus;
  readonly styled: boolean;
  readonly failed: boolean;
};

export const REQUESTED_BACKGROUND: Background = { status: "loading", styled: false, failed: false };

/**
 * What each event does. The background is missing when its style fails, or when everything has
 * settled without a single tile. One dropped tile, or a slow connection, is not a missing one.
 */
const AFTER: Record<BackgroundEvent, (background: Background) => Background> = {
  requested: () => REQUESTED_BACKGROUND,
  styleLoaded: (background) => ({ ...background, styled: true }),
  tileLoaded: (background) => ({ ...background, status: "shown" }),
  failed: (background) =>
    background.styled ? { ...background, failed: true } : { ...background, status: "missing" },
  settled: (background) =>
    background.status === "loading" && background.failed
      ? { ...background, status: "missing" }
      : background,
};

export function backgroundAfter(background: Background, event: BackgroundEvent): Background {
  return AFTER[event](background);
}
