// The phone's select-mode bar (D-240, D-406): in the search row's place, a checkbox for the rows you
// can see, "Select all" or "N selected", Actions ▾ (or ⋯ when crowded) and ✕.
import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { Button } from "../button/Button.js";
import { Icon } from "../icon/Icon.js";
import { Menu, type MenuItem } from "../menu/Menu.js";
import { Checkbox } from "../selection/Checkbox.js";

/** The bar's checkbox for the rows you can see. */
export interface BarCheckbox {
  ref: Ref<HTMLInputElement>;
  label: string;
  checked: boolean;
  mixed: boolean;
  /** No rows to select, or paused: it does nothing (D-231, D-359). */
  off: boolean;
  onToggle: () => void;
}

/** Props for `SelectModeBar`. */
interface SelectModeBarProps {
  /** Names the bar. */
  label: string;
  checkbox: BarCheckbox;
  /** "Select all" or "N selected". */
  count: string;
  /** The app's actions as menu items, or `null` without `selectionActions`. */
  actions: MenuItem[] | null;
  /** The menu's button text, and the ⋯ button's name. */
  actionsLabel: string;
  /** Nothing selected, No results or a reload: Actions opens nothing (D-357, D-359). */
  actionsOff: boolean;
  stopLabel: string;
  onStop: () => void;
}

/** Keys that move between the bar's controls, as in any toolbar. */
const MOVES = new Set(["ArrowLeft", "ArrowRight", "Home", "End"]);

/** The bar's controls, in order: its checkbox, Actions and ✕. */
const ITEMS = "[data-bar-item]";

/** Moves focus between the bar's controls with the arrow keys, Home and End. */
function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
  if (!MOVES.has(event.key) || event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>(ITEMS)];
  const from = items.findIndex((item) => item === document.activeElement);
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
        ? items.length - 1
        : (from + (forward ? 1 : -1) + items.length) % items.length;
  items[to]?.focus();
}

/**
 * The select-mode bar: a toolbar, one Tab stop, with the arrow keys between its controls.
 *
 * @param props - See `SelectModeBarProps`.
 * @returns The bar.
 */
export function SelectModeBar({
  label,
  checkbox,
  count,
  actions,
  actionsLabel,
  actionsOff,
  stopLabel,
  onStop,
}: SelectModeBarProps): ReactNode {
  /** The control Tab reaches: the one used last, or the checkbox. */
  const [stop, setStop] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);
  const sizerRef = useRef<HTMLDivElement>(null);
  /** Whether "N selected" and Actions ▾ don't fit: Actions becomes ⋯ (D-240). */
  const [crowded, setCrowded] = useState(false);
  const last = actions === null ? 1 : 2;
  const tabStop = Math.min(stop, last);

  // An unseen copy with Actions ▾ says how wide the bar needs to be.
  useLayoutEffect(() => {
    const bar = barRef.current;
    const sizer = sizerRef.current;
    if (bar === null || sizer === null) {
      return undefined;
    }
    const measure = (): void => setCrowded(sizer.offsetWidth > bar.offsetWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    observer.observe(sizer);
    return () => observer.disconnect();
  }, [actions]);

  // An open menu closes when its button changes shape; focus stays on the button in its place.
  const lastCrowded = useRef(crowded);
  useLayoutEffect(() => {
    if (lastCrowded.current === crowded) {
      return;
    }
    lastCrowded.current = crowded;
    const open = barRef.current?.querySelector<HTMLElement>(".tl-menu__list:popover-open");
    if (open !== null && open !== undefined) {
      open.hidePopover();
      barRef.current?.querySelector<HTMLElement>(".tl-data-table__select-actions")?.focus();
    }
  }, [crowded]);

  return (
    <div className="tl-data-table__select-place">
      <div
        ref={barRef}
        role="toolbar"
        aria-label={label}
        className="tl-data-table__select-bar"
        data-crowded={crowded ? "" : undefined}
        onKeyDown={onKeyDown}
      >
        <Checkbox
          ref={checkbox.ref}
          className="tl-data-table__check"
          data-bar-item=""
          aria-label={checkbox.label}
          checked={checkbox.checked}
          indeterminate={checkbox.mixed}
          aria-disabled={checkbox.off ? true : undefined}
          tabIndex={tabStop === 0 ? 0 : -1}
          onFocus={() => setStop(0)}
          onChange={() => {
            if (!checkbox.off) {
              checkbox.onToggle();
            }
          }}
        />
        <span className="tl-data-table__select-count">{count}</span>
        {actions === null ? null : (
          <Menu
            label={actionsLabel}
            items={actions}
            className="tl-data-table__select-menu"
            renderTrigger={({ popoverTarget, onKeyDown: onTriggerKeyDown, ...props }) => (
              <Button
                {...props}
                // Off, it opens nothing: no click, Enter, Space, Up or Down (D-359).
                popoverTarget={actionsOff ? undefined : popoverTarget}
                onKeyDown={actionsOff ? undefined : onTriggerKeyDown}
                aria-disabled={actionsOff ? true : undefined}
                data-bar-item=""
                tabIndex={tabStop === 1 ? 0 : -1}
                onFocus={() => setStop(1)}
                variant="outline"
                size="sm"
                className="tl-data-table__select-actions"
                {...(crowded
                  ? { iconOnly: true as const, "aria-label": actionsLabel }
                  : { iconEnd: "▾" })}
              >
                {crowded ? <Icon name="more" /> : actionsLabel}
              </Button>
            )}
          />
        )}
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label={stopLabel}
          className="tl-data-table__select-stop"
          data-bar-item=""
          tabIndex={tabStop === last ? 0 : -1}
          onFocus={() => setStop(last)}
          onClick={onStop}
        >
          <Icon name="close" />
        </Button>
      </div>
      {/* The bar with Actions ▾, unseen, for its width. */}
      <div
        ref={sizerRef}
        className="tl-data-table__select-bar tl-data-table__select-sizer"
        aria-hidden="true"
        inert
      >
        <span className="tl-data-table__select-box" />
        <span className="tl-data-table__select-count">{count}</span>
        {actions === null ? null : (
          <Button
            variant="outline"
            size="sm"
            tabIndex={-1}
            iconEnd="▾"
            className="tl-data-table__select-actions"
          >
            {actionsLabel}
          </Button>
        )}
        <Button variant="ghost" size="sm" iconOnly aria-label={stopLabel} tabIndex={-1}>
          <Icon name="close" />
        </Button>
      </div>
    </div>
  );
}
