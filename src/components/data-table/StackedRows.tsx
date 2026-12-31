// The DataTable's stacked rows, for a box 600px wide or narrower (D-218, D-235): a list of buttons,
// one Tab stop with arrow keys (D-298, D-375), in groups when `groupBy` makes them (D-376). In select
// mode each is a checkbox; a long press or Space starts it (D-240, D-404, D-405).
import {
  Fragment,
  useEffect,
  useId,
  useRef,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { moveFocus } from "../focus.js";
import { hasContent } from "../has-content.js";
import { Skeleton } from "../skeleton/Skeleton.js";
import type { Group } from "./stacked.js";

/** The keys that move between rows (D-298). */
const ROW_KEYS = new Set(["ArrowDown", "ArrowUp", "Home", "End"]);
/** How long a press is held to start select mode, in ms, and how far it may move, in px (D-240). */
export const LONG_PRESS = 500;
export const LONG_PRESS_SLOP = 8;

/** A press that may become a long press. */
interface Press {
  key: string;
  pointerId: number;
  x: number;
  y: number;
  timer: ReturnType<typeof setTimeout>;
}

/** What a stacked row shows. */
export interface StackedLine {
  key: string;
  primary: ReactNode;
  secondary: ReactNode[];
  trailing: ReactNode;
  icon: ReactNode;
}

/** Props for `StackedRows`. */
interface StackedRowsProps {
  ref: Ref<HTMLUListElement>;
  /** Names the list. */
  label: string;
  /** The rows, in groups or in one run. */
  groups: Group<StackedLine>[] | null;
  lines: StackedLine[];
  /** The row that's the Tab stop. */
  stopKey: string | null;
  /** The hint's id, and whether the Tab stop is described by it. */
  hintId: string;
  hinted: boolean;
  /** During a later load: rows don't open (D-311). */
  paused: boolean;
  /** Whether rows can be selected: a long press and Space start select mode. */
  selectable: boolean;
  /** Select mode: each row is a checkbox (D-405). */
  selecting: boolean;
  /** The selected rows' keys. */
  chosen: ReadonlySet<string>;
  /** In select mode, ticks or unticks a row; outside it, starts select mode with the row. */
  onPick: (key: string) => void;
  busy: boolean;
  /** With a footer and no groups: the full count and where these rows start (D-338). */
  count: number | null;
  firstIndex: number;
  /** Whether the primary or secondary line wraps onto multiple lines. */
  wrapPrimary: boolean;
  wrapSecondary: boolean;
  onOpen: (key: string) => void;
  /** An arrow key moved between rows. */
  onMoved: () => void;
  onFocus: (event: FocusEvent<HTMLUListElement>) => void;
  onBlur: (event: FocusEvent<HTMLUListElement>) => void;
}

/**
 * The rows as a list, or a list of groups each with its own list.
 *
 * @param props - See `StackedRowsProps`.
 * @returns The list.
 */
export function StackedRows({
  ref,
  label,
  groups,
  lines,
  stopKey,
  hintId,
  hinted,
  paused,
  selectable,
  selecting,
  chosen,
  onPick,
  busy,
  count,
  firstIndex,
  wrapPrimary,
  wrapSecondary,
  onOpen,
  onMoved,
  onFocus,
  onBlur,
}: StackedRowsProps): ReactNode {
  const headingId = useId();
  /** The press under way, while it may still become a long press. */
  const press = useRef<Press | null>(null);
  /** The row a long press just picked: the release that follows does nothing more. */
  const held = useRef<string | null>(null);
  /** A finger or pen is down on a row: only its long-press menu is held back (D-404). */
  const touching = useRef(false);
  const cancel = (): void => {
    if (press.current !== null) {
      clearTimeout(press.current.timer);
      press.current = null;
    }
  };
  const lift = (): void => {
    touching.current = false;
    cancel();
  };
  // A scroll anywhere cancels a long press; so does going away.
  useEffect(() => {
    const onScroll = (): void => cancel();
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll, { capture: true });
      cancel();
    };
  }, []);
  const longPresses = selectable && !selecting && !paused;
  useEffect(() => {
    if (!longPresses) {
      cancel();
    }
  }, [longPresses]);

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>): void => {
    touching.current = event.pointerType !== "mouse";
    held.current = null;
    if (press.current !== null) {
      // A second pointer: not a long press (D-404).
      cancel();
      return;
    }
    if (!longPresses || !event.isPrimary || event.button !== 0) {
      return;
    }
    const button = event.currentTarget;
    const key = button.dataset["key"];
    if (key === undefined) {
      return;
    }
    press.current = {
      key,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      timer: setTimeout(() => {
        press.current = null;
        held.current = key;
        moveFocus(button, { preventScroll: true });
        onPick(key);
      }, LONG_PRESS),
    };
  };
  const onPointerMove = (event: PointerEvent<HTMLButtonElement>): void => {
    const now = press.current;
    if (
      now !== null &&
      now.pointerId === event.pointerId &&
      Math.hypot(event.clientX - now.x, event.clientY - now.y) > LONG_PRESS_SLOP
    ) {
      cancel();
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const key = event.currentTarget.dataset["key"];
    if (event.key === " " && selectable && key !== undefined) {
      // Space ticks the row in select mode, and starts select mode outside it (D-405).
      event.preventDefault();
      if (!paused && !event.repeat) {
        onPick(key);
      }
      return;
    }
    if (event.key === "Enter" && selecting && key !== undefined) {
      // In select mode Enter still opens the row's details (D-254).
      event.preventDefault();
      if (!paused && !event.repeat) {
        onOpen(key);
      }
      return;
    }
    if (!ROW_KEYS.has(event.key)) {
      return;
    }
    event.preventDefault();
    const list = event.currentTarget.closest(".tl-data-table__list");
    const all = [...(list?.querySelectorAll<HTMLElement>("[data-key]") ?? [])];
    const from = all.indexOf(event.currentTarget);
    const to =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? all.length - 1
          : Math.max(0, Math.min(all.length - 1, from + (event.key === "ArrowDown" ? 1 : -1)));
    onMoved();
    moveFocus(all[to]);
  };

  const row = (line: StackedLine, at: number): ReactNode => {
    const isStop = line.key === stopKey;
    const secondary = line.secondary.filter(hasContent);
    const isChosen = chosen.has(line.key);
    return (
      <li
        key={line.key}
        className="tl-data-table__item"
        aria-setsize={count ?? undefined}
        aria-posinset={count === null ? undefined : firstIndex + at + 1}
      >
        <button
          type="button"
          className="tl-data-table__stacked-row"
          data-key={line.key}
          data-wrap={wrapPrimary || wrapSecondary ? "" : undefined}
          data-single={secondary.length === 0 ? "" : undefined}
          tabIndex={isStop ? 0 : -1}
          role={selecting ? "checkbox" : undefined}
          aria-checked={selecting ? isChosen : undefined}
          aria-describedby={isStop && hinted ? hintId : undefined}
          aria-disabled={paused ? true : undefined}
          onClick={() => {
            if (held.current === line.key) {
              held.current = null;
              return;
            }
            if (paused) {
              return;
            }
            if (selecting) {
              onPick(line.key);
            } else {
              onOpen(line.key);
            }
          }}
          onKeyDown={onKeyDown}
          onKeyUp={(event) => {
            // The button's own Space click is taken by the key down above.
            if (event.key === " " && selectable) {
              event.preventDefault();
            }
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={lift}
          onPointerCancel={lift}
          onPointerLeave={cancel}
          onContextMenu={(event) => {
            // A touch's long press brings no menu; a mouse's right-click keeps the browser's (D-404).
            // The menu's own event says which pointer, where the browser sends one.
            const native = event.nativeEvent;
            const byTouch =
              native instanceof PointerEvent
                ? native.pointerType === "touch" || native.pointerType === "pen"
                : touching.current;
            if (selectable && byTouch) {
              event.preventDefault();
            }
          }}
        >
          {selecting ? (
            <span
              className="tl-data-table__stacked-check"
              data-checked={isChosen ? "" : undefined}
              aria-hidden="true"
            />
          ) : null}
          {hasContent(line.icon) ? (
            <span className="tl-data-table__stacked-icon" aria-hidden="true">
              {line.icon}
            </span>
          ) : null}
          <span className="tl-data-table__stacked-text">
            <span className="tl-data-table__primary" data-wrap={wrapPrimary ? "" : undefined}>
              {line.primary}
            </span>
            {secondary.length === 0 ? null : (
              <span className="tl-data-table__secondary" data-wrap={wrapSecondary ? "" : undefined}>
                {secondary.map((part, index) => (
                  <Fragment key={index}>
                    {index === 0 ? null : " · "}
                    {part}
                  </Fragment>
                ))}
              </span>
            )}
          </span>
          {hasContent(line.trailing) ? (
            <span className="tl-data-table__trailing">{line.trailing}</span>
          ) : null}
        </button>
      </li>
    );
  };

  return (
    <ul
      ref={ref}
      className="tl-data-table__list"
      aria-label={label}
      aria-busy={busy ? true : undefined}
      data-paused={paused ? "" : undefined}
      tabIndex={-1}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      {groups === null
        ? lines.map((line, at) => row(line, at))
        : groups.map((group, index) => (
            <li key={group.id} className="tl-data-table__group">
              <div id={`${headingId}-${index}`} className="tl-data-table__group-heading">
                {group.heading}
              </div>
              <ul className="tl-data-table__group-list" aria-labelledby={`${headingId}-${index}`}>
                {group.rows.map(({ row: line }, at) => row(line, at))}
              </ul>
            </li>
          ))}
    </ul>
  );
}

/** How many placeholder rows a first load shows (D-313). */
const PLACEHOLDER_ROWS = 6;
/** The bars' widths, in %, so they look like text of different lengths. */
const WIDTHS = [70, 55, 62, 48, 66, 58];

/**
 * A first load's stacked placeholder rows, hidden from screen readers (D-313).
 *
 * @returns The placeholder list.
 */
export function StackedPlaceholders(): ReactNode {
  return (
    <ul className="tl-data-table__list" aria-hidden="true">
      {Array.from({ length: PLACEHOLDER_ROWS }, (_, at) => (
        <li key={at} className="tl-data-table__item tl-data-table__stacked-placeholder">
          <span className="tl-data-table__stacked-text">
            <Skeleton
              className="tl-data-table__bar-text"
              width={`${WIDTHS[at % WIDTHS.length] ?? 60}%`}
            />
            <Skeleton className="tl-data-table__bar-text" width="40%" />
          </span>
          <Skeleton className="tl-data-table__bar-end" width="3rem" />
        </li>
      ))}
    </ul>
  );
}
