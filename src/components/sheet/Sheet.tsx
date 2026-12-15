import {
  useCallback,
  useEffect,
  useId,
  useRef,
  type ComponentPropsWithRef,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
  type SyntheticEvent,
} from "react";
import { withClass } from "../class-name.js";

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
}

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

/** Sets a ref of any kind. */
function setRef<T>(ref: Ref<T> | undefined, value: T | null): void {
  if (typeof ref === "function") {
    ref(value);
  } else if (ref !== null && ref !== undefined) {
    ref.current = value;
  }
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
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  const hasDescription = description !== undefined && description !== null && description !== false;

  return (
    <dialog
      aria-labelledby={titleId}
      aria-describedby={hasDescription ? descriptionId : undefined}
      {...rest}
      ref={setDialog}
      className={withClass("tl-sheet", className)}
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
      <h2 className="tl-sheet__title" id={titleId}>
        {title}
      </h2>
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
