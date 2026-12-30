// The phone's select-mode bar (D-240, D-406, D-449): in the search row's place, a checkbox for the rows
// you can see, "Select all" or "N selected", and at the end Actions ▾ (or ⋯ when crowded) while rows are
// selected, then ✕.
import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { moveFocus } from "../focus.js";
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
  /** The app's actions as menu items, or `null` with nothing selected or no `selectionActions`. */
  actions: MenuItem[] | null;
  /** The menu's button text, and the ⋯ button's name. */
  actionsLabel: string;
  /** No results or a reload: Actions stays, but opens nothing (D-357, D-359). */
  actionsOff: boolean;
  stopLabel: string;
  onStop: () => void;
}

/** Keys that move between the bar's controls, as in any toolbar. */
const MOVES = new Set(["ArrowLeft", "ArrowRight", "Home", "End"]);

/** The bar's controls, by name: Actions comes and goes, so they aren't numbered. */
type BarItem = "checkbox" | "actions" | "stop";

/** The bar's controls, in order: its checkbox, Actions (while rows are selected) and ✕. */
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
  moveFocus(items[to]);
}

/** Around Actions: says whether focus was in it, or in its open menu, as it's taken away (D-450). */
function ActionsPlace({
  tookFocus,
  children,
}: {
  tookFocus: RefObject<boolean>;
  children: ReactNode;
}): ReactNode {
  const place = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = place.current;
    // React runs this just before it removes the element, while focus is still there.
    return () => {
      tookFocus.current = element?.contains(document.activeElement) ?? false;
    };
  }, [tookFocus]);
  return (
    <div ref={place} className="tl-data-table__select-menu">
      {children}
    </div>
  );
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
  const [stop, setStop] = useState<BarItem>("checkbox");
  if (stop === "actions" && actions === null) {
    setStop("checkbox");
  }
  const barRef = useRef<HTMLDivElement>(null);
  const sizerRef = useRef<HTMLDivElement>(null);
  /** Whether "N selected" and Actions ▾ don't fit: Actions becomes ⋯ (D-240). */
  const [crowded, setCrowded] = useState(false);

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
      moveFocus(barRef.current?.querySelector<HTMLElement>(".tl-data-table__select-actions"));
      open.hidePopover();
    }
  }, [crowded]);

  // A reload or No results turns the actions off: an open menu closes, as the wide bar's does (D-523).
  useLayoutEffect(() => {
    const open = barRef.current?.querySelector<HTMLElement>(".tl-menu__list:popover-open");
    if (actionsOff && open !== null && open !== undefined) {
      moveFocus(barRef.current?.querySelector<HTMLElement>(".tl-data-table__select-actions"));
      open.hidePopover();
    }
  }, [actionsOff]);

  // Actions goes when the selection empties: the checkbox takes the focus it had (D-450).
  const tookFocus = useRef(false);
  const hasActions = actions !== null;
  useLayoutEffect(() => {
    if (!hasActions && tookFocus.current) {
      moveFocus(barRef.current?.querySelector<HTMLElement>(ITEMS));
    }
    tookFocus.current = false;
  }, [hasActions]);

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
          tabIndex={stop === "checkbox" ? 0 : -1}
          onFocus={() => setStop("checkbox")}
          onChange={() => {
            if (!checkbox.off) {
              checkbox.onToggle();
            }
          }}
        />
        <span className="tl-data-table__select-count">{count}</span>
        {actions === null ? null : (
          <ActionsPlace tookFocus={tookFocus}>
            <Menu
              label={actionsLabel}
              items={actions}
              renderTrigger={({ popoverTarget, onKeyDown: onTriggerKeyDown, ...props }) => (
                <Button
                  {...props}
                  // Off, it opens nothing: no click, Enter, Space, Up or Down (D-359).
                  popoverTarget={actionsOff ? undefined : popoverTarget}
                  onKeyDown={actionsOff ? undefined : onTriggerKeyDown}
                  aria-disabled={actionsOff ? true : undefined}
                  data-bar-item=""
                  tabIndex={stop === "actions" ? 0 : -1}
                  onFocus={() => setStop("actions")}
                  variant="ghost"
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
          </ActionsPlace>
        )}
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label={stopLabel}
          className="tl-data-table__select-stop"
          data-bar-item=""
          tabIndex={stop === "stop" ? 0 : -1}
          onFocus={() => setStop("stop")}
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
            variant="ghost"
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
