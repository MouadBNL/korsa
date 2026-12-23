import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { X } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { tv } from "tailwind-variants";
import { Button } from "./button.tsx";

const drawer = tv({
  slots: {
    // Covers its part of the room without taking its clicks, and hides the drawer while it is below.
    area: "pointer-events-none absolute inset-0 flex flex-col justify-end overflow-hidden xl:justify-start",
    // Scrolls itself, so the arrow keys scroll it as soon as it has the focus.
    popup: [
      "pointer-events-auto max-h-full overflow-y-auto overscroll-contain border-line-strong bg-surface text-fg",
      "rounded-t-xl border-t focus-visible:-outline-offset-2",
      "sm:h-full sm:rounded-none sm:border-s sm:border-t-0 xl:h-auto xl:rounded-lg xl:border",
      "translate-y-(--drawer-swipe-movement-y) motion-safe:transition motion-safe:duration-200 data-swiping:duration-0",
      "data-starting-style:translate-y-full data-ending-style:translate-y-full",
      "sm:data-starting-style:translate-y-0 sm:data-starting-style:opacity-0 sm:data-ending-style:translate-y-0 sm:data-ending-style:opacity-0",
    ],
    header: "sticky top-0 flex items-start gap-2 bg-surface py-2 ps-4 pe-2",
    title: "min-w-0 flex-1 py-1 text-lg font-semibold wrap-break-word",
    content: "px-4 pb-4",
  },
});
const styles = drawer();

export type DrawerProps = {
  open: boolean;
  /** Escape, the close button or a swipe down. */
  onClose: () => void;
  /** Its heading and accessible name. A new one is announced while the drawer stays open. */
  title: ReactNode;
  /** Accessible name of the close button. */
  closeLabel: string;
  /**
   * The positioned element it opens in. Null until that is on the page: a drawer open from the
   * start waits for it. Keep it in state (`ref={setRoom}`), not in a ref.
   */
  room: HTMLElement | null;
  /** What gets the focus back on closing, when the drawer had it. */
  returnFocus: () => HTMLElement | null;
  children: ReactNode;
  /** The part of the room it may cover, all of it by default. */
  className?: string;
};

/**
 * Details next to a page that stays in use. As wide as the part of the room it is given: it rises
 * from the bottom on a narrow screen, fills that part as a panel from `sm`, and from `xl` is a box
 * as tall as its content. It never blocks the page: for a question that must be answered first,
 * add a modal dialog instead.
 */
export function Drawer({
  open,
  onClose,
  title,
  closeLabel,
  room,
  returnFocus,
  children,
  className,
}: DrawerProps) {
  const popup = useRef<HTMLDivElement>(null);

  /** False leaves the focus alone: the person is already somewhere else on the page. */
  const finalFocus = () => {
    const { activeElement, body } = document;
    const isElsewhere = activeElement !== body && popup.current?.contains(activeElement) !== true;
    return isElsewhere ? false : returnFocus();
  };

  return (
    <BaseDrawer.Root
      open={open && room !== null}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      modal={false}
      disablePointerDismissal
    >
      <BaseDrawer.Portal container={room}>
        <BaseDrawer.Viewport className={styles.area({ className })}>
          <BaseDrawer.Popup ref={popup} finalFocus={finalFocus} className={styles.popup()}>
            <header className={styles.header()}>
              <BaseDrawer.Title aria-live="polite" className={styles.title()}>
                {title}
              </BaseDrawer.Title>
              <BaseDrawer.Close
                aria-label={closeLabel}
                render={<Button variant="ghost" className="w-8 px-0" />}
              >
                <X aria-hidden />
              </BaseDrawer.Close>
            </header>
            <BaseDrawer.Content className={styles.content()}>{children}</BaseDrawer.Content>
          </BaseDrawer.Popup>
        </BaseDrawer.Viewport>
      </BaseDrawer.Portal>
    </BaseDrawer.Root>
  );
}
