type Room = {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
};

/** Past the zoom buttons at the side of the map, with half a selected pin. */
const SIDE = 60;
/** What a large map leaves above and below. */
const LARGE = 60;
/** Half a selected pin, and a little air. */
const SMALLEST_TOP = 20;
/** The same above the line of credits. */
const SMALLEST_BOTTOM = 36;

/**
 * The pixels to keep around the pins when the map moves to show them. A tenth of the height, within
 * limits: on a low map, room taken from the height shows the area from much further away.
 */
export function roomAround(height: number): Room {
  const wanted = Math.min(LARGE, Math.round(height / 10));
  return {
    left: SIDE,
    right: SIDE,
    top: Math.max(SMALLEST_TOP, wanted),
    bottom: Math.max(SMALLEST_BOTTOM, wanted),
  };
}
