import { Button } from "@korsa/ui";
import { useTranslations } from "use-intl";
import type { FocusEvents } from "../hooks/use-holds-focus.ts";

export type StationsNotLoadedProps = {
  /** How many times they have failed to load. */
  failures: number;
  /** Korsa is asking for them again. */
  retrying: boolean;
  onRetry: () => void;
  /** Follows whether the button has the focus: it is gone once the stations arrive. */
  buttonFocus: FocusEvents;
};

/** In the place of the map and the list when there are no stations to show, whatever the reason. */
export function StationsNotLoaded({
  failures,
  retrying,
  onRetry,
  buttonFocus,
}: StationsNotLoadedProps) {
  const t = useTranslations("stations");
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 p-4 text-center">
      {/* A new one after each failure, so a screen reader announces the same words again. */}
      <p key={failures} role="alert">
        {t("notLoaded")}
      </p>
      <Button pending={retrying} onClick={onRetry} {...buttonFocus}>
        {t("tryAgain")}
      </Button>
    </div>
  );
}
