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
import { Button } from "../button/Button.js";
import { withClass } from "../class-name.js";
import { Icon } from "../icon/Icon.js";
import { setRef } from "../set-ref.js";
import { Tooltip } from "../tooltip/Tooltip.js";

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
  placement?: "auto" | "end";
  /** The name of an end sheet's × button, and its tooltip. */
  closeLabel?: string;
}

/** Controls that can take focus, for choosing where focus starts in an end sheet. */
const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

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
 * scrolled. Escape or a click on the backdrop calls `onClose`; the app then sets `open` to false,
 * and focus goes back to where it was.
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

  const setDialog = useCallback(
    (element: HTMLDialogElement | null) => {
      dialog.current = element;
      setRef(ref, element);
    },
    [ref],
  );

  useEffect(() => {
    const element = dialog.current;
    if (element === null) {
      return;
    }
    if (open && !element.open) {
      element.showModal();
      if (element.dataset["placement"] === "end") {
        // Runs only when the browser put focus on the × in the header, or there's no header. Start on
        // the first control in the content or actions instead, such as a form's first field, or on the
        // panel itself, so the ×'s tooltip doesn't open and the first Escape closes the sheet (D-277).
        // A field the app focused itself, with `autoFocus`, keeps focus.
        if (
          element.querySelector(".tl-sheet__header")?.contains(document.activeElement) !== false
        ) {
          const candidates = element.querySelectorAll<HTMLElement>(
            `:is(.tl-sheet__body, .tl-sheet__actions) :is(${FOCUSABLE})`,
          );
          // Hidden fields and controls that aren't shown can't take focus: try the next.
          const first = [...candidates].find((candidate) => {
            candidate.focus();
            return document.activeElement === candidate;
          });
          if (first === undefined) {
            element.focus();
          }
        }
      }
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  const hasDescription = description !== undefined && description !== null && description !== false;
  const end = placement === "end";
  const heading = (
    <h2 className="tl-sheet__title" id={titleId}>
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
      tabIndex={end ? -1 : rest.tabIndex}
      onCancel={(event: SyntheticEvent<HTMLDialogElement>) => {
        // Escape. Keep the dialog open until the app says so. A browser may refuse to keep it
        // open (repeated Escape with no click in between); then the close handler reports it.
        event.preventDefault();
        if (event.nativeEvent.cancelable) {
          onClose();
        }
      }}
      onClose={() => {
        // Closed without the app's say (see above): let the app catch up.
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
        // panel's padding, or a drag out of the panel, doesn't.
        const backdrop =
          pressedOnBackdrop.current &&
          event.target === event.currentTarget &&
          onBackdrop(event.currentTarget, event);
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
      {children !== undefined && children !== null ? (
        <div className="tl-sheet__body">{children}</div>
      ) : null}
      {actions !== undefined && actions !== null ? (
        <div className="tl-sheet__actions">{actions}</div>
      ) : null}
    </dialog>
  );
}
