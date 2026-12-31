import { useEffect, useRef, useState, type ComponentPropsWithRef, type ReactNode } from "react";
import { moveFocus, useLastInput } from "../focus.js";
import { withClass } from "../class-name.js";
import { useKeepClear } from "./keep-clear.js";

/** A button on a toast, such as "Undo" or "View". */
export interface ToastAction {
  /** The button's label. */
  label: ReactNode;
  /**
   * Called when the button is pressed; the toast is dismissed right after. If it leaves focus on the
   * button, focus goes back to where it was before it came to the toast.
   */
  onAction: () => void;
}

/** A short message about something that just happened. */
export interface ToastMessage {
  /** What happened, such as "Photo moved to Archive". */
  text: ReactNode;
  /** An optional button, such as one that undoes what happened. */
  action?: ToastAction | undefined;
}

/** Props for `Toast`. Every native `<output>` prop is accepted too. */
export interface ToastProps extends Omit<ComponentPropsWithRef<"output">, "children"> {
  /** What to show, or `null` for nothing. A new message object starts the countdown again. */
  message: ToastMessage | null;
  /** Called when the message should go away: its time is up, or its action was pressed. */
  onDismiss: () => void;
  /** How long a message stays, in milliseconds: 6000 unless set. */
  duration?: number | undefined;
}

/**
 * An ink message bar at the foot of the screen that screen readers announce and that goes away
 * by itself. Its countdown pauses while the pointer is over it or focus is inside it. It moves up to
 * keep clear of a `DataTable`'s capsule pager. Keep one
 * `Toast` in the app and pass it the latest message.
 *
 * @param props - See `ToastProps`.
 * @returns The toast's live region, empty when there's no message.
 */
export function Toast({
  message,
  onDismiss,
  duration = 6000,
  className,
  ...rest
}: ToastProps): ReactNode {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(message);
  // The bar goes away with its message, so nothing holds it any more. A message that replaces
  // another keeps the same bar, still under the pointer or holding focus.
  if (shown !== message) {
    setShown(message);
    if (message === null) {
      setHovered(false);
      setFocused(false);
    }
  }
  // A new message can remove the focused element (an action it no longer has) without a blur
  // event reaching the bar: if focus has left the bar, stop holding the countdown.
  const bar = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (bar.current === null || !bar.current.contains(document.activeElement)) {
      setFocused(false);
    }
  }, [message]);
  useKeepClear(bar, message !== null);
  // Where focus came from when it entered the bar, to give it back after the action (D-425).
  const cameFrom = useRef<HTMLElement | null>(null);
  useLastInput();
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  const remaining = useRef(duration);

  // Each new message gets the full time, and so does a new duration.
  useEffect(() => {
    remaining.current = duration;
  }, [message, duration]);

  const paused = hovered || focused;
  useEffect(() => {
    if (message === null || paused) {
      return undefined;
    }
    const started = Date.now();
    const timer = setTimeout(() => dismiss.current(), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (Date.now() - started));
    };
  }, [message, duration, paused]);

  const action = message?.action;
  return (
    <output {...rest} className={withClass("tl-toast", className)}>
      {message !== null ? (
        <div
          ref={bar}
          className="tl-toast__bar"
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          onFocus={(event) => {
            const from = event.relatedTarget;
            if (!event.currentTarget.contains(from)) {
              cameFrom.current = from instanceof HTMLElement ? from : null;
            }
            setFocused(true);
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setFocused(false);
            }
          }}
        >
          <span className="tl-toast__text">{message.text}</span>
          {action !== undefined ? (
            <button
              type="button"
              className="tl-toast__action"
              onClick={(event) => {
                const button = event.currentTarget;
                action.onAction();
                // The button goes with the toast: unless the action moved focus itself, give it
                // back to where it came from, if that's still on the page.
                const from = cameFrom.current;
                if (document.activeElement === button && from?.isConnected === true) {
                  moveFocus(from, { preventScroll: true });
                }
                dismiss.current();
              }}
            >
              {action.label}
            </button>
          ) : null}
        </div>
      ) : null}
    </output>
  );
}
