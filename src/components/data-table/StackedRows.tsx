// The DataTable's stacked rows, for a box 600px wide or narrower (D-218, D-235): a list of buttons,
// one Tab stop with arrow keys (D-298, D-375), in groups when `groupBy` makes them (D-376).
import {
  Fragment,
  useId,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { hasContent } from "../has-content.js";
import { Skeleton } from "../skeleton/Skeleton.js";
import type { Group } from "./stacked.js";

/** The keys that move between rows (D-298). */
const ROW_KEYS = new Set(["ArrowDown", "ArrowUp", "Home", "End"]);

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
  busy: boolean;
  /** With a footer and no groups: the full count and where these rows start (D-338). */
  count: number | null;
  firstIndex: number;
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
  busy,
  count,
  firstIndex,
  onOpen,
  onMoved,
  onFocus,
  onBlur,
}: StackedRowsProps): ReactNode {
  const headingId = useId();

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (!ROW_KEYS.has(event.key) || event.altKey || event.ctrlKey || event.metaKey) {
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
    all[to]?.focus();
  };

  const row = (line: StackedLine, at: number): ReactNode => {
    const isStop = line.key === stopKey;
    const secondary = line.secondary.filter(hasContent);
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
          tabIndex={isStop ? 0 : -1}
          aria-describedby={isStop && hinted ? hintId : undefined}
          aria-disabled={paused ? true : undefined}
          onClick={() => {
            if (!paused) {
              onOpen(line.key);
            }
          }}
          onKeyDown={onKeyDown}
        >
          {hasContent(line.icon) ? (
            <span className="tl-data-table__stacked-icon" aria-hidden="true">
              {line.icon}
            </span>
          ) : null}
          <span className="tl-data-table__stacked-text">
            <span className="tl-data-table__primary">{line.primary}</span>
            {secondary.length === 0 ? null : (
              <span className="tl-data-table__secondary">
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
