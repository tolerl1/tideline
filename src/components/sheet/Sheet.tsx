import {
  useCallback,
  useEffect,
  useId,
  useRef,
  type ComponentPropsWithRef,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { hasContent } from "../has-content.js";
import { moveFocus, quietFocus, useLastInput } from "../focus.js";
import { Button } from "../button/Button.js";
import { withClass } from "../class-name.js";
import { Icon } from "../icon/Icon.js";
import { useMergedRef } from "../set-ref.js";
import { Tooltip } from "../tooltip/Tooltip.js";
import { keepRoom, startAtTop } from "./room.js";

/** Props for `Sheet`. Every native `<dialog>` prop is accepted too, except `open`. */
export interface SheetProps extends Omit<
  ComponentPropsWithRef<"dialog">,
  "open" | "title" | "onClose" | "onCancel" | "children"
> {
  /** Whether the sheet is showing. The sheet never closes itself: `onClose` asks the app to. */
  open: boolean;
  /** Called when someone asks to close the sheet (Escape or a click on the backdrop). */
  onClose: () => void;
  /** The sheet's heading. It also names the dialog for screen readers. */
  title: ReactNode;
  /** A line under the title, read by screen readers as the dialog's description. */
  description?: ReactNode;
  /** Buttons at the sheet's foot, such as Cancel and Save. */
  actions?: ReactNode;
  /** The sheet's content. */
  children?: ReactNode;
  /**
   * Where the sheet sits. `"auto"` (the default): along the foot of the screen on phones, centred
   * on wider screens. `"end"`: a drawer at the end edge (right in left-to-right text), the full
   * height of the screen, with a × to close it; on phones it fills the screen.
   */
  placement?: "auto" | "end" | undefined;
  /** The name of an end sheet's × button, and its tooltip. */
  closeLabel?: string | undefined;
}

/** Controls that can take focus, for finding a confirmation's first action. */
const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** What a press outside closes: menus, popovers and calendars, not tooltips. */
const POPUPS = '[popover]:popover-open:not([role="tooltip"], [aria-hidden="true"])';

/** Whether a pointer event landed outside the panel's box, on the backdrop. */
function onBackdrop(dialog: HTMLDialogElement, event: { clientX: number; clientY: number }) {
  const box = dialog.getBoundingClientRect();
  return (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  );
}

/**
 * A modal panel for a short task, such as a form or a choice: along the foot of the screen on
 * phones, centred on wider screens. While it's open the page behind can't be reached or
 * scrolled. Content taller than the screen scrolls between the title and the actions, which stay in
 * view. Focus starts on the title, or on the first action with `role="alertdialog"`. Escape or a
 * click on the backdrop calls `onClose`; the app then sets `open` to false, and focus goes back to
 * where it was.
 *
 * @param props - See `SheetProps`.
 * @returns The sheet.
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  actions,
  placement = "auto",
  closeLabel = "Close",
  className,
  children,
  ref,
  onPointerDown,
  onClick,
  ...rest
}: SheetProps): ReactNode {
  const titleId = useId();
  const descriptionId = useId();
  const dialog = useRef<HTMLDialogElement | null>(null);
  const isOpen = useRef(open);
  isOpen.current = open;
  const pressedOnBackdrop = useRef(false);

  const setDialog = useMergedRef(dialog, ref);

  useLastInput();
  /** What had focus when the sheet opened. */
  const opener = useRef<HTMLElement | null>(null);
  const giveBack = useCallback((): void => {
    const to = opener.current;
    opener.current = null;
    moveFocus(to, { preventScroll: true });
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (element === null) {
      return;
    }
    if (open && !element.open) {
      // Focus starts on the title, not the first control: a dropdown would open its picker on an iPhone
      // (D-442). A confirmation starts on its first action, Cancel (D-251). The browser goes straight to
      // what `autofocus` marks, so nothing else has focus even briefly; an app's own mark wins (D-444).
      const marked = element.querySelector("[autofocus]") !== null;
      const start = marked
        ? null
        : ((element.getAttribute("role") === "alertdialog"
            ? element.querySelector(`.tl-sheet__actions :is(${FOCUSABLE})`)
            : null) ?? element.querySelector(".tl-sheet__title"));
      start?.setAttribute("autofocus", "");
      // Safari adds a ring when the browser gives focus back as the sheet closes, even after a tap
      // (D-451). It gives back what had focus on opening, so let go of that first, and give it back here.
      const active = document.activeElement;
      opener.current = active instanceof HTMLElement && active !== document.body ? active : null;
      opener.current?.blur();
      element.showModal();
      start?.removeAttribute("autofocus");
      const first = document.activeElement;
      // The title never shows a ring; a control, such as a confirmation's Cancel, does.
      if (first instanceof HTMLElement && first.matches(":not(.tl-sheet__title)")) {
        quietFocus(first);
      }
      startAtTop(element);
    } else if (!open && element.open) {
      element.close();
      giveBack();
    }
  }, [open, giveBack]);

  // Taken off the page while open, by an app that draws it only then: focus goes back all the same,
  // unless something else has taken it by now.
  useEffect(() => {
    const element = dialog.current;
    return () => {
      const active = document.activeElement;
      if (element?.isConnected === false && (active === null || active === document.body)) {
        giveBack();
      }
    };
  }, [giveBack]);

  /** The menus, popovers and calendars that were open in the sheet as the last press began. */
  const openAtPress = useRef<HTMLElement[]>([]);
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    // Before anything on the page hears the press: a date field's calendar closes as it begins.
    const onPress = (): void => {
      openAtPress.current = [...(dialog.current?.querySelectorAll<HTMLElement>(POPUPS) ?? [])];
    };
    window.addEventListener("pointerdown", onPress, { capture: true });
    return () => {
      window.removeEventListener("pointerdown", onPress, { capture: true });
      // A closed sheet holds on to none of them.
      openAtPress.current = [];
    };
  }, [open]);

  const hasDescription = hasContent(description);
  const end = placement === "end";
  const hasActions = hasContent(actions);
  // Again when the parts it watches come or go.
  useEffect(() => {
    const element = dialog.current;
    return open && element !== null ? keepRoom(element) : undefined;
  }, [open, end, hasActions]);

  const heading = (
    <h2 className="tl-sheet__title" id={titleId} tabIndex={-1}>
      {title}
    </h2>
  );

  return (
    <dialog
      aria-labelledby={titleId}
      aria-describedby={hasDescription ? descriptionId : undefined}
      {...rest}
      ref={setDialog}
      className={withClass("tl-sheet", className)}
      data-placement={end ? "end" : undefined}
      onCancel={(event: SyntheticEvent<HTMLDialogElement>) => {
        // Escape. Keep the dialog open until the app says so. A browser may refuse to keep it
        // open (repeated Escape with no click in between); then the close handler reports it.
        event.preventDefault();
        if (event.nativeEvent.cancelable) {
          onClose();
        }
      }}
      onClose={(event: SyntheticEvent<HTMLDialogElement>) => {
        // This comes a moment after the sheet closes: opened again by then, it's old news.
        if (event.currentTarget.open) {
          return;
        }
        // Closed without the app's say (see above): focus goes back all the same.
        giveBack();
        // Let the app catch up.
        if (isOpen.current) {
          onClose();
        }
      }}
      onPointerDown={(event: PointerEvent<HTMLDialogElement>) => {
        pressedOnBackdrop.current =
          event.target === event.currentTarget && onBackdrop(event.currentTarget, event);
        onPointerDown?.(event);
      }}
      onClick={(event: MouseEvent<HTMLDialogElement>) => {
        // Only a press that starts and ends on the backdrop closes the sheet: a click on the
        // panel's padding, or a drag out of the panel, doesn't. Nor does one that closed a menu,
        // popover or calendar in the sheet: that's all it does, as Escape would (D-614).
        const backdrop =
          pressedOnBackdrop.current &&
          event.target === event.currentTarget &&
          onBackdrop(event.currentTarget, event) &&
          !openAtPress.current.some((popup) => !popup.matches(":popover-open"));
        pressedOnBackdrop.current = false;
        onClick?.(event);
        if (backdrop) {
          onClose();
        }
      }}
    >
      {end ? (
        <div className="tl-sheet__header">
          {heading}
          <Tooltip text={closeLabel}>
            <Button
              variant="ghost"
              iconOnly
              aria-label={closeLabel}
              className="tl-sheet__close"
              onClick={onClose}
            >
              <Icon name="close" />
            </Button>
          </Tooltip>
        </div>
      ) : (
        heading
      )}
      {hasDescription ? (
        <p className="tl-sheet__description" id={descriptionId}>
          {description}
        </p>
      ) : null}
      {hasContent(children) ? <div className="tl-sheet__body">{children}</div> : null}
      {hasActions ? <div className="tl-sheet__actions">{actions}</div> : null}
    </dialog>
  );
}
