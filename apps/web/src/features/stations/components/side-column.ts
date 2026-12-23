/**
 * The column at the end side of the map, from `sm` up. Its width is written once, here, for the two
 * things that take it: the list, and the card over the list. From `xl` there is room for the card
 * next to the list, over the map: as wide as before inside its margin, clear of the map's credits.
 */
const WIDTH = "sm:w-64 lg:w-80";
const NEXT_TO_IT = "xl:end-80 xl:bottom-6 xl:w-86 xl:p-3";

export const LIST_COLUMN = `${WIDTH} sm:flex-none`;
/** On a narrow screen, the lower half: the list is there. */
export const CARD_PLACE = `top-1/2 sm:start-auto sm:top-0 ${WIDTH} ${NEXT_TO_IT}`;
