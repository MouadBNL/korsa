import { useState, type FocusEvent } from "react";

export type FocusEvents = {
  readonly onFocus: () => void;
  readonly onBlur: (event: FocusEvent) => void;
};

/**
 * Whether the element given `events` has the focus, so that what takes its place can have it next.
 * Without this the focus would fall back to the top of the page.
 */
export function useHoldsFocus(): { readonly holdsFocus: boolean; readonly events: FocusEvents } {
  const [holdsFocus, setHoldsFocus] = useState(false);
  return {
    holdsFocus,
    events: {
      onFocus: () => setHoldsFocus(true),
      // Going to another window is a blur too, but the element has the focus again on return.
      onBlur: ({ currentTarget }) => setHoldsFocus(document.activeElement === currentTarget),
    },
  };
}
