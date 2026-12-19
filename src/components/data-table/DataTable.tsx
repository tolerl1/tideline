import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Button } from "../button/Button.js";
import { withClass } from "../class-name.js";
import { Icon } from "../icon/Icon.js";
import { Menu } from "../menu/Menu.js";
import { Tooltip } from "../tooltip/Tooltip.js";

/** What a column holds. It sets the default sort direction, and the filter a column gets. */
export type DataTableColumnType = "text" | "date" | "number" | "options";

/** One column of a `DataTable`. */
export interface DataTableColumn<Row> {
  /** The column's key, which `sort` names. Without `cell`, the row's value under this key is shown. */
  key: string;
  /** The heading's text, such as "Last report". */
  label: string;
  /**
   * `date` sorts newest first when first pressed; `number` and `options` (a fixed set of values, such
   * as a status) and `text` sort low to high. Number columns line up at the end edge.
   */
  type?: DataTableColumnType;
  /** The unit of a number column, such as "mi". */
  unit?: string;
  /** The column's width in px. Columns without one share what's left, each at least 120px. */
  width?: number;
  /**
   * What a cell shows, such as a formatted date or a `Badge`. Keep it to one line. Without it, a
   * string, number or true/false value shows as text, and anything else shows nothing.
   */
  cell?: (row: Row) => ReactNode;
}

/** The order the rows are in. The app's server sorts them (D-219). */
export interface DataTableSort {
  /** The sorted column's `key`. */
  key: string;
  direction: "ascending" | "descending";
}

/** One action in a row's ⋯ menu. */
export interface DataTableRowAction<Row> {
  /** What it does, such as "Rename". */
  label: string;
  /** Called with the row, after the menu closes and focus is back on the ⋯ button. */
  onSelect: (row: Row) => void;
  /** An icon before the label. Decorative. */
  icon?: ReactNode;
  /** `danger` is for actions that can't be undone, such as Delete. */
  tone?: "danger";
}

/** What `renderLink` gets. Spread all of it onto your router's link. */
export interface DataTableLinkProps {
  href: string;
  className: string;
  tabIndex: number;
  children: ReactNode;
}

/** Props for `DataTable`. Every native `<div>` prop is accepted too. */
export interface DataTableProps<Row> extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The table's name for screen readers, such as "Trail reports". */
  label: string;
  /** The columns, in order. */
  columns: DataTableColumn<Row>[];
  /** The rows to show, in the order the app's server sent them. */
  rows: readonly Row[];
  /** A key that stays the same for a row across sorts and reloads, such as its ID. */
  rowKey: (row: Row) => string;
  /** The order to show, when the app keeps it, such as in the address. `null` is unsorted. */
  sort?: DataTableSort | null;
  /** The order to start from when `sort` isn't given. */
  defaultSort?: DataTableSort;
  /** Called with the new order when a heading is pressed. Fetch the rows in that order. */
  onSortChange?: (sort: DataTableSort) => void;
  /** Called when a row is opened: with Enter, or a click anywhere but a control. Off by default. */
  onRowOpen?: (row: Row) => void;
  /** Makes the first column a link to the row's own page. Opening the row follows it. */
  rowHref?: (row: Row) => string;
  /** Draws the row's link with your router. Spread the props it gets onto the link. */
  renderLink?: (props: DataTableLinkProps) => ReactNode;
  /** The actions in each row's ⋯ menu. Leave it out for no ⋯ button. */
  rowActions?: DataTableRowAction<Row>[];
  /** The ⋯ button's name. "Actions for" and the row's first column by default. */
  rowActionsLabel?: (row: Row) => string;
  /** Tells screen readers how to move between rows, when Tab lands on them. */
  rowKeysHint?: string;
}

/** A column without a width is never narrower than this, in px (D-304). */
const MIN_WIDTH = 120;
/** The ⋯ column's width, in px. */
const ACTIONS_WIDTH = 56;
/** How long the pointer rests on a cut-off cell before its full text shows, as Tooltip waits. */
const HOVER_DELAY = 500;
/** Focusing a row can scroll it into view: a scroll this soon after showing moves the tooltip. */
const FOCUS_SCROLL = 100;
/** The tooltip's gap from its cell, and from the window's edges, in px. */
const GAP = 4;
const EDGE = 8;

/** Controls inside a row, which do their own thing rather than open it. */
const CONTROLS = "a[href], button, input, select, textarea, [role='menu'], [popover]";

/**
 * The row's value under a key, as text.
 *
 * @param row - The row.
 * @param key - The column's key.
 * @returns A string, number or true/false value as text; anything else as an empty string.
 */
function valueOf(row: unknown, key: string): string {
  const value: unknown =
    typeof row === "object" && row !== null && key in row ? Reflect.get(row, key) : undefined;
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean"
    ? String(value)
    : "";
}

/**
 * Places the tooltip above its cell, or below where it doesn't fit, inside the window. It lines up
 * with the text's start edge: the right one in right-to-left text.
 *
 * @param cell - The cut-off cell's text.
 * @param tip - The tooltip.
 */
function placeOver(cell: Element, tip: HTMLElement): void {
  const box = cell.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = tip;
  const { clientWidth, clientHeight } = document.documentElement;
  const start = getComputedStyle(cell).direction === "rtl" ? box.right - width : box.left;
  const left = Math.max(EDGE, Math.min(start, clientWidth - EDGE - width));
  const above = box.top - GAP - height;
  const top = above >= EDGE ? above : Math.min(box.bottom + GAP, clientHeight - EDGE - height);
  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
}

/** Whether a cell's text is cut off. */
function isCut(text: Element): boolean {
  return text.scrollWidth > text.clientWidth;
}

/**
 * Runs the table's one full-text tooltip (D-299): the hovered cut-off cell, or the keyboard-focused
 * row's first, or a tapped one in a row that doesn't open. Hidden from screen readers, which read the
 * cell itself.
 *
 * @param body - The table's body.
 * @param tip - The tooltip.
 * @param opens - Whether a row opens, so a tap is for opening it.
 * @returns What stops it.
 */
function runTip(body: HTMLElement, tip: HTMLElement, opens: boolean): () => void {
  const stop = new AbortController();
  const { signal } = stop;
  let timer = 0;
  let shownAt = 0;
  let shownFor: Element | null = null;
  /** What showed it: a tooltip shown for keyboard focus goes when that focus moves. */
  let shownBy: "pointer" | "focus" = "pointer";

  const isOpen = (): boolean => tip.matches(":popover-open");
  const show = (text: Element, by: "pointer" | "focus" = "pointer"): void => {
    window.clearTimeout(timer);
    shownBy = by;
    tip.textContent = text.textContent;
    if (!isOpen()) {
      tip.showPopover();
    }
    shownFor = text;
    shownAt = performance.now();
    placeOver(text, tip);
  };
  const hide = (): void => {
    window.clearTimeout(timer);
    shownFor = null;
    if (isOpen()) {
      tip.hidePopover();
    }
  };
  /** Whether a cell's text starts inside the table's box, which can scroll sideways. */
  const inView = (text: Element): boolean => {
    const box = (body.closest(".tl-data-table__scroll") ?? body).getBoundingClientRect();
    const at = text.getBoundingClientRect();
    const start = getComputedStyle(text).direction === "rtl" ? at.right : at.left;
    return start >= box.left - 1 && start <= box.right + 1;
  };
  /** The cut-off text an event is on, if any. */
  const cutAt = (target: EventTarget | null): Element | null => {
    const text = target instanceof Element ? target.closest(".tl-data-table__text") : null;
    return text !== null && body.contains(text) && isCut(text) ? text : null;
  };

  const onOver = (event: PointerEvent): void => {
    if (event.pointerType === "touch") {
      return;
    }
    const text = cutAt(event.target);
    if (text === shownFor && text !== null) {
      return;
    }
    window.clearTimeout(timer);
    if (text === null) {
      if (!(event.target instanceof Node && tip.contains(event.target))) {
        hide();
      }
      return;
    }
    timer = window.setTimeout(() => show(text), HOVER_DELAY);
  };
  const onLeave = (event: PointerEvent): void => {
    // A finger leaves as it lifts: a tapped tooltip stays until the next tap.
    if (event.pointerType === "touch") {
      return;
    }
    const next = event.relatedTarget;
    if (!(next instanceof Node && (tip.contains(next) || body.contains(next)))) {
      hide();
    }
  };
  const onTipLeave = (event: PointerEvent): void => {
    const next = event.relatedTarget;
    if (!(next instanceof Node && shownFor?.contains(next) === true)) {
      hide();
    }
  };
  const onTap = (event: PointerEvent): void => {
    if (event.pointerType !== "touch" || opens) {
      return;
    }
    const text = cutAt(event.target);
    if (text !== null && text !== shownFor) {
      show(text);
    } else {
      hide();
    }
  };
  const onAnyTap = (event: PointerEvent): void => {
    const inside = event.target instanceof Node && body.contains(event.target);
    if (event.pointerType === "touch" && !inside) {
      hide();
    }
  };
  const onFocus = (event: globalThis.FocusEvent): void => {
    const row = event.target;
    if (!(row instanceof HTMLTableRowElement)) {
      // A control in the row (D-299).
      hide();
      return;
    }
    // A click or tap focuses the row too, after a tap has shown its cell: leave that be.
    const first = row.matches(":focus-visible")
      ? [...row.querySelectorAll(".tl-data-table__text")].find(
          (text) => isCut(text) && inView(text),
        )
      : undefined;
    if (first !== undefined) {
      show(first, "focus");
    } else if (shownBy === "focus") {
      hide();
    }
  };
  const onBlur = (event: globalThis.FocusEvent): void => {
    if (!(event.relatedTarget instanceof Node && body.contains(event.relatedTarget))) {
      hide();
    }
  };
  const onKey = (event: globalThis.KeyboardEvent): void => {
    if (event.key === "Escape" && !event.isComposing && isOpen()) {
      // This press is for the tooltip only, not a sheet or menu around the table.
      event.preventDefault();
      event.stopPropagation();
      hide();
    }
  };
  const onScroll = (): void => {
    const focusScroll = shownBy === "focus" && performance.now() - shownAt < FOCUS_SCROLL;
    if (isOpen() && shownFor !== null && focusScroll) {
      placeOver(shownFor, tip);
    } else {
      hide();
    }
  };

  body.addEventListener("pointerover", onOver, { signal });
  body.addEventListener("pointerleave", onLeave, { signal });
  body.addEventListener("pointerup", onTap, { signal });
  body.addEventListener("focusin", onFocus, { signal });
  body.addEventListener("focusout", onBlur, { signal });
  tip.addEventListener("pointerleave", onTipLeave, { signal });
  document.addEventListener("pointerdown", onAnyTap, { signal, capture: true });
  document.addEventListener("keydown", onKey, { signal, capture: true });
  // Captured, so it hears the table's own box scroll too.
  document.addEventListener("scroll", onScroll, { signal, capture: true });
  window.addEventListener("resize", hide, { signal });
  return () => {
    stop.abort();
    hide();
  };
}

/** The keys that move between rows (D-298). */
const ROW_KEYS = new Set(["ArrowDown", "ArrowUp", "Home", "End"]);

/**
 * A table of records that people can sort, scan and open. The app's server sorts, filters and pages
 * the rows; the table shows them and says what changed.
 *
 * @param props - See `DataTableProps`.
 * @returns The table.
 */
export function DataTable<Row>({
  label,
  columns,
  rows,
  rowKey,
  sort,
  defaultSort,
  onSortChange,
  onRowOpen,
  rowHref,
  renderLink,
  rowActions,
  rowActionsLabel,
  rowKeysHint = "Up and Down move between rows.",
  className,
  ...rest
}: DataTableProps<Row>): ReactNode {
  const hintId = useId();
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [ownSort, setOwnSort] = useState<DataTableSort | null>(defaultSort ?? null);
  const [usedKey, setUsedKey] = useState<string | null>(null);
  const [hinted, setHinted] = useState(true);

  const shown = sort === undefined ? ownSort : sort;
  const sorted = columns.some((column) => column.key === shown?.key) ? shown : null;
  const keys = rows.map(rowKey);
  const stopKey = usedKey !== null && keys.includes(usedKey) ? usedKey : (keys[0] ?? null);
  const opens = onRowOpen !== undefined || rowHref !== undefined;
  const hasActions = rowActions !== undefined && rowActions.length > 0;

  useEffect(() => {
    const body = bodyRef.current;
    const tip = tipRef.current;
    return body === null || tip === null ? undefined : runTip(body, tip, opens);
  }, [opens]);

  const press = (column: DataTableColumn<Row>): void => {
    const next: DataTableSort =
      sorted?.key === column.key
        ? {
            key: column.key,
            direction: sorted.direction === "ascending" ? "descending" : "ascending",
          }
        : { key: column.key, direction: column.type === "date" ? "descending" : "ascending" };
    if (sort === undefined) {
      setOwnSort(next);
    }
    onSortChange?.(next);
  };

  const rowElements = (): HTMLTableRowElement[] => [
    ...(bodyRef.current?.querySelectorAll<HTMLTableRowElement>(":scope > tr") ?? []),
  ];

  const open = (row: Row, element: HTMLTableRowElement): void => {
    if (onRowOpen !== undefined) {
      onRowOpen(row);
    } else {
      element.querySelector<HTMLElement>(".tl-data-table__link")?.click();
    }
  };

  const onRowKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, row: Row): void => {
    // Only on the row itself: a link or ⋯ button keeps its own keys (AC-4).
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === "Enter" && opens && !event.repeat) {
      event.preventDefault();
      open(row, event.currentTarget);
      return;
    }
    if (!ROW_KEYS.has(event.key)) {
      return;
    }
    event.preventDefault();
    const all = rowElements();
    const from = all.indexOf(event.currentTarget);
    const to =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? all.length - 1
          : Math.max(0, Math.min(all.length - 1, from + (event.key === "ArrowDown" ? 1 : -1)));
    setHinted(false);
    all[to]?.focus();
  };

  const onRowClick = (event: MouseEvent<HTMLTableRowElement>, row: Row): void => {
    const onControl = event.target instanceof Element && event.target.closest(CONTROLS) !== null;
    const selecting = window.getSelection()?.isCollapsed === false;
    const held = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
    if (opens && !onControl && !selecting && !held) {
      open(row, event.currentTarget);
    }
  };

  const onBodyFocus = (event: FocusEvent<HTMLTableSectionElement>): void => {
    const row = (event.target as Element).closest("tr");
    if (row?.dataset["key"] !== undefined) {
      setUsedKey(row.dataset["key"]);
    }
    const from = event.relatedTarget;
    if (!(from instanceof Node && event.currentTarget.contains(from))) {
      // Back from outside the rows: say how to move again (D-307).
      setHinted(true);
    }
  };

  const minWidth =
    columns.reduce((sum, column) => sum + (column.width ?? MIN_WIDTH), 0) +
    (hasActions ? ACTIONS_WIDTH : 0);

  const cellOf = (
    row: Row,
    column: DataTableColumn<Row>,
    index: number,
    tab: number,
  ): ReactNode => {
    const content = column.cell === undefined ? valueOf(row, column.key) : column.cell(row);
    if (index === 0 && rowHref !== undefined) {
      const link: DataTableLinkProps = {
        href: rowHref(row),
        className: "tl-data-table__link",
        tabIndex: tab,
        children: content,
      };
      return renderLink === undefined ? <a {...link} /> : renderLink(link);
    }
    return content;
  };

  return (
    <div {...rest} className={withClass("tl-data-table", className)}>
      <div className="tl-data-table__scroll">
        <table
          className="tl-data-table__table"
          aria-label={label}
          style={{ minInlineSize: `${minWidth}px` }}
        >
          <colgroup>
            {columns.map((column) => (
              <col
                key={column.key}
                style={column.width === undefined ? undefined : { inlineSize: `${column.width}px` }}
              />
            ))}
            {hasActions ? <col style={{ inlineSize: `${ACTIONS_WIDTH}px` }} /> : null}
          </colgroup>
          <thead>
            <tr>
              {columns.map((column) => {
                const direction = sorted?.key === column.key ? sorted.direction : undefined;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    className="tl-data-table__heading"
                    data-type={column.type ?? "text"}
                    aria-sort={direction}
                  >
                    <button
                      type="button"
                      className="tl-data-table__sort"
                      onClick={() => press(column)}
                    >
                      <span className="tl-data-table__label">{column.label}</span>
                      <Icon
                        name={
                          direction === undefined
                            ? "sort"
                            : direction === "ascending"
                              ? "arrow-up"
                              : "arrow-down"
                        }
                        className="tl-data-table__sort-icon"
                      />
                    </button>
                  </th>
                );
              })}
              {hasActions ? (
                <th scope="col" className="tl-data-table__heading" data-type="actions">
                  <span className="tl-visually-hidden">Actions</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody ref={bodyRef} onFocus={onBodyFocus}>
            {rows.map((row, at) => {
              const key = keys[at] ?? String(at);
              const isStop = key === stopKey;
              const tab = isStop ? 0 : -1;
              const name =
                rowActionsLabel?.(row) ?? `Actions for ${valueOf(row, columns[0]?.key ?? "")}`;
              return (
                <tr
                  key={key}
                  data-key={key}
                  tabIndex={tab}
                  className="tl-data-table__row"
                  data-opens={opens ? "" : undefined}
                  aria-describedby={isStop && hinted ? hintId : undefined}
                  onKeyDown={(event) => onRowKeyDown(event, row)}
                  onClick={(event) => onRowClick(event, row)}
                >
                  {columns.map((column, index) => (
                    <td
                      key={column.key}
                      className="tl-data-table__cell"
                      data-type={column.type ?? "text"}
                    >
                      <span className="tl-data-table__text">{cellOf(row, column, index, tab)}</span>
                    </td>
                  ))}
                  {hasActions ? (
                    <td className="tl-data-table__cell" data-type="actions">
                      <Menu
                        label={name}
                        className="tl-data-table__actions"
                        items={rowActions.map((action) => ({
                          label: action.label,
                          onSelect: () => action.onSelect(row),
                          ...(action.icon === undefined ? {} : { icon: action.icon }),
                          ...(action.tone === undefined ? {} : { tone: action.tone }),
                        }))}
                        renderTrigger={(props) => (
                          <Tooltip text={name}>
                            <Button
                              {...props}
                              tabIndex={tab}
                              variant="ghost"
                              iconOnly
                              aria-label={name}
                            >
                              <Icon name="more" />
                            </Button>
                          </Tooltip>
                        )}
                      />
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <span id={hintId} className="tl-visually-hidden">
        {rowKeysHint}
      </span>
      <div ref={tipRef} popover="manual" aria-hidden="true" className="tl-data-table__tip" />
    </div>
  );
}
