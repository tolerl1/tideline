import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type FocusEvent,
  type ReactNode,
  type RefObject,
  type ToggleEvent,
} from "react";
import { moveFocus, useLastInput } from "../focus.js";
import { Button } from "../button/Button.js";
import { withClass } from "../class-name.js";

/** What `renderTrigger` gets. Spread all of it onto one `Button` or `<button>`. */
export interface PopoverTriggerProps {
  ref: RefObject<HTMLButtonElement | null>;
  popoverTarget: string;
  disabled: boolean;
  "aria-haspopup": "dialog";
  "aria-expanded": boolean;
  "aria-controls": string;
}

/** Props for `Popover`. Every native `<div>` prop is accepted too. */
export interface PopoverProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The panel's name for screen readers, such as "Filter Region", and the default button's text. */
  label: string;
  /**
   * What the panel holds, such as a short form. Pass a function to get `close`, which closes the
   * panel and gives focus back to the button, for a choice that applies at once.
   */
  children: ReactNode | ((close: () => void) => ReactNode);
  /**
   * Draws your own button instead, such as an icon-only filter button. Spread the props it gets onto
   * the button, and name the button if it has no text.
   */
  renderTrigger?: ((props: PopoverTriggerProps) => ReactNode) | undefined;
  /** Stops the panel being opened, and closes it if it's open. */
  disabled?: boolean | undefined;
}

/** Controls that can take focus. Hidden ones, and ones taken out of the tab order, are skipped. */
const FOCUSABLE =
  "a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]";

/** Whether an element shows. Safari has `checkVisibility` from 17.4, and tideline supports 17. */
function isShown(element: HTMLElement): boolean {
  return "checkVisibility" in element
    ? element.checkVisibility()
    : (element as HTMLElement).getClientRects().length > 0;
}

/**
 * Where focus starts in the panel: its first control, or for a radio group the chosen option, as Tab
 * would reach it (D-291).
 *
 * @param panel - The open panel.
 * @returns The control, or `undefined` when the panel holds none.
 */
function firstControlIn(panel: HTMLElement): HTMLElement | undefined {
  return [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].find((element) => {
    if (element.tabIndex < 0 || !isShown(element)) {
      return false;
    }
    if (!(element instanceof HTMLInputElement) || element.type !== "radio" || element.checked) {
      return true;
    }
    const group = [...panel.querySelectorAll<HTMLInputElement>('input[type="radio"]')].filter(
      (radio) => radio.name === element.name && radio.form === element.form,
    );
    return element.name === "" || !group.some((radio) => radio.checked);
  });
}

/**
 * A button that opens a small panel beside it, such as a column's filter form. The panel isn't
 * modal: the browser keeps it above the page and closes it on Escape or a press outside it.
 *
 * @param props - See `PopoverProps`.
 * @returns The button and its panel.
 */
export function Popover({
  label,
  children,
  renderTrigger,
  disabled = false,
  className,
  ...rest
}: PopoverProps): ReactNode {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const focusedRef = useRef<Element | null>(null);
  const [open, setOpen] = useState(false);

  const close = (): void => {
    // Focus first: a browser that gives it back by itself as the panel hides may add a ring (D-451).
    moveFocus(triggerRef.current);
    panelRef.current?.hidePopover();
  };
  useLastInput();

  // Disabled while open: close (D-294).
  useEffect(() => {
    if (open && disabled) {
      panelRef.current?.hidePopover();
    }
  }, [open, disabled]);

  // The focused control going away, even from a child's own state: keep the place in the panel.
  useEffect(() => {
    const panel = panelRef.current;
    if (!open || panel === null) {
      return undefined;
    }
    const watcher = new MutationObserver(() => {
      if (document.activeElement === document.body && focusedRef.current?.isConnected === false) {
        moveFocus(panel);
      }
    });
    watcher.observe(panel, { childList: true, subtree: true });
    return () => watcher.disconnect();
  }, [open]);

  const onToggle = (event: ToggleEvent<HTMLDivElement>): void => {
    // React passes on the toggles of popovers inside the panel, such as a Menu's.
    if (event.target !== event.currentTarget) {
      return;
    }
    const opened = event.newState === "open";
    setOpen(opened);
    const panel = event.currentTarget;
    if (opened) {
      moveFocus(firstControlIn(panel) ?? panel);
    } else if (document.activeElement === document.body || panel.contains(document.activeElement)) {
      // Escape, or a press on something that can't take focus (D-287). Some browsers don't focus a
      // clicked button, so the browser can't give focus back to it by itself, and inside another
      // popover focus can stay on the hidden control.
      moveFocus(triggerRef.current);
    }
  };

  const onBlur = (event: FocusEvent<HTMLDivElement>): void => {
    const next = event.relatedTarget;
    // No next element: a press on plain text, or another window. Neither closes it.
    if (
      !(next instanceof Element) ||
      event.currentTarget.contains(next) ||
      next === triggerRef.current
    ) {
      return;
    }
    // Tab past the last control (D-288). Once focus has moved, so the browser doesn't pull it back.
    const panel = event.currentTarget;
    requestAnimationFrame(() => {
      const now = document.activeElement;
      if (panel.matches(":popover-open") && !panel.contains(now) && now !== triggerRef.current) {
        panel.hidePopover();
      }
    });
  };

  const triggerProps: PopoverTriggerProps = {
    ref: triggerRef,
    popoverTarget: id,
    disabled,
    "aria-haspopup": "dialog",
    "aria-expanded": open,
    "aria-controls": id,
  };

  return (
    <div {...rest} className={withClass("tl-popover", className)}>
      {renderTrigger === undefined ? (
        <Button {...triggerProps} variant="outline" iconEnd="▾">
          {label}
        </Button>
      ) : (
        renderTrigger(triggerProps)
      )}
      <div
        ref={panelRef}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={label}
        tabIndex={-1}
        className="tl-popover__panel"
        onToggle={onToggle}
        onFocus={(event) => {
          focusedRef.current = event.target;
        }}
        onBlur={onBlur}
      >
        {typeof children === "function" ? children(close) : children}
      </div>
    </div>
  );
}
