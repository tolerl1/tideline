import { useState, type KeyboardEvent, type ReactNode } from "react";
import { moveFocus } from "../focus.js";
import { Button } from "../button/Button.js";

/** One of the bar's actions, bound to the selected rows. */
export interface BarAction {
  label: string;
  icon: ReactNode;
  tone: "danger" | undefined;
  run: () => void;
}

interface SelectionBarProps {
  /** Names the bar. */
  label: string;
  /** "N selected". */
  count: string;
  actions: BarAction[];
  /** Whether the actions do nothing for now: during a reload, and in No results (D-357, D-359). */
  off: boolean;
  /** Whether the bar has its own line, below search (D-227). */
  wrapped: boolean;
  clearLabel: string;
  onClear: () => void;
}

/** Keys that move between the bar's buttons, as in any toolbar. */
const MOVES = new Set(["ArrowLeft", "ArrowRight", "Home", "End"]);

/** Moves focus between the bar's buttons with the arrow keys, Home and End. */
function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
  if (!MOVES.has(event.key) || event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }
  const buttons = [
    ...event.currentTarget.querySelectorAll<HTMLButtonElement>(".tl-data-table__bar-button"),
  ];
  const from = buttons.findIndex((button) => button === document.activeElement);
  if (from === -1) {
    return;
  }
  event.preventDefault();
  // Left and Right follow the screen: flipped in right-to-left text.
  const forward =
    (event.key === "ArrowRight") === (getComputedStyle(event.currentTarget).direction !== "rtl");
  const to =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? buttons.length - 1
        : (from + (forward ? 1 : -1) + buttons.length) % buttons.length;
  moveFocus(buttons[to]);
}

/**
 * The bar that shows while rows are selected: "N selected", the app's actions, then Clear (D-227).
 * A toolbar: one Tab stop, with the arrow keys between its buttons.
 *
 * @param props - See `SelectionBarProps`.
 * @returns The bar.
 */
export function SelectionBar({
  label,
  count,
  actions,
  off,
  wrapped,
  clearLabel,
  onClear,
}: SelectionBarProps): ReactNode {
  /** The button Tab reaches: the one used last, or the first. */
  const [stop, setStop] = useState(0);
  const last = actions.length;
  const tabStop = Math.min(stop, last);

  return (
    <div
      role="toolbar"
      aria-label={label}
      className="tl-data-table__bar"
      data-wrapped={wrapped ? "" : undefined}
      onKeyDown={onKeyDown}
    >
      <span className="tl-data-table__bar-count">{count}</span>
      {actions.map((action, at) => (
        <Button
          key={action.label}
          variant="outline"
          size="sm"
          className="tl-data-table__bar-button"
          data-tone={action.tone}
          iconStart={action.icon}
          tabIndex={at === tabStop ? 0 : -1}
          aria-disabled={off ? true : undefined}
          onFocus={() => setStop(at)}
          onClick={() => {
            if (!off) {
              action.run();
            }
          }}
        >
          {action.label}
        </Button>
      ))}
      <Button
        variant="ghost"
        size="sm"
        className="tl-data-table__bar-button tl-data-table__bar-clear"
        tabIndex={tabStop === last ? 0 : -1}
        onFocus={() => setStop(last)}
        onClick={onClear}
      >
        {clearLabel}
      </Button>
    </div>
  );
}
