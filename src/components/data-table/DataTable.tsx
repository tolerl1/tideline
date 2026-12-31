import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { moveFocus, useLastInput } from "../focus.js";
import { mergeDefaults } from "../merge-defaults.js";
import { Button } from "../button/Button.js";
import { withClass } from "../class-name.js";
import { EmptyState } from "../empty-state/EmptyState.js";
import { Input } from "../field/Input.js";
import { InputButton } from "../field/InputButton.js";
import { Icon } from "../icon/Icon.js";
import { Menu } from "../menu/Menu.js";
import { Checkbox } from "../selection/Checkbox.js";
import { Skeleton } from "../skeleton/Skeleton.js";
import { Tooltip } from "../tooltip/Tooltip.js";
import { ColumnResize } from "./ColumnResize.js";
import { EndNote, type MoreStatus } from "./EndNote.js";
import {
  ColumnFilter,
  filterColumn,
  isFilterOn,
  summaryOf,
  type DataTableFilter,
  type DataTableFilters,
  type DataTableOption,
  type FilterColumn,
} from "./Filter.js";
import { FilterChips, type Chip } from "./FilterChips.js";
import { FilterSheet, startSort, type FilterDraft } from "./FilterSheet.js";
import {
  filterWordsOf,
  NO_RESULTS,
  type DataTableDateOptions,
  type DataTableFilterText,
  type DataTableNoResults,
} from "./filter-text.js";
import { FOOTER_TEXT, type DataTableFooterText } from "./footer-text.js";
import { Pager } from "./Pager.js";
import { SelectionBar } from "./SelectionBar.js";
import { SelectModeBar } from "./SelectModeBar.js";
import { SELECTION_TEXT, type DataTableSelectionText } from "./selection-text.js";
import { TEXT_RULES, useTyped } from "./typed.js";
import {
  useView,
  VIEW_TEXT,
  type DataTableDensity,
  type DataTableView,
  type DataTableViewText,
} from "./view.js";
import { ViewMenu } from "./ViewMenu.js";
import { useMergedRef } from "../set-ref.js";
import { DetailsSheet } from "./DetailsSheet.js";
import { groupRows, linesOf, type DataTableStacked, type Group } from "./stacked.js";
import { STACKED_TEXT, type DataTableStackedText } from "./stacked-text.js";
import { StackedPlaceholders, StackedRows, type StackedLine } from "./StackedRows.js";

export type { DataTableFooterText } from "./footer-text.js";
export type { DataTableSelectionText } from "./selection-text.js";
export type { DataTableDensity, DataTableView, DataTableViewText } from "./view.js";
export type {
  DataTableDateOptions,
  DataTableFilterText,
  DataTableNoResults,
} from "./filter-text.js";
export type { DataTableStacked } from "./stacked.js";
export type { DataTableStackedText } from "./stacked-text.js";
export type {
  DataTableDateFilter,
  DataTableDatePreset,
  DataTableFilter,
  DataTableFilters,
  DataTableNumberFilter,
  DataTableOption,
  DataTableOptionsFilter,
  DataTableTextFilter,
} from "./Filter.js";

/** What a column holds. It sets the default sort direction, and the filter a column gets. */
export type DataTableColumnType = "text" | "date" | "number" | "options";

/** Whether a date column's dates are mostly behind or ahead (D-525). */
export type DataTableColumnDates = "past" | "future";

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
  type?: DataTableColumnType | undefined;
  /**
   * For a `date` column: whether its dates are mostly `past`, such as when something was added, or
   * `future`, such as when it's due. It sets the filter's choices (Last or Next 7 and 30 days, and
   * Custom dates) and the first sort: `future` starts soonest first. Without it, the choices are Last
   * 7 days, Last 14 days and This month, and the column starts newest first (D-525 to D-527).
   */
  dates?: DataTableColumnDates | undefined;
  /** The unit of a number column, such as "mi". */
  unit?: string | undefined;
  /** The column's width in px. Columns without one share what's left, each at least 120px. */
  width?: number | undefined;
  /**
   * What a cell shows, such as a formatted date or a `Badge`. Keep it to one line, unless the
   * column sets `wrap`. Without it, a string, number or true/false value shows as text, and
   * anything else shows nothing.
   */
  cell?: ((row: Row) => ReactNode) | undefined;
  /**
   * `true` wraps long text onto multiple lines instead of cutting it off with "…". While any
   * wrapped column is shown, the table's rows align to the top. On phones, the primary or
   * secondary line wraps when a column it shows sets `wrap`. Off by default.
   */
  wrap?: boolean | undefined;
  /**
   * `false` leaves the column without a filter button, such as when the app's server can't filter
   * it. Columns have one when the table has `onFiltersChange` (D-341).
   */
  filter?: boolean | undefined;
  /** An `options` column's choices and their counts, for its checklist filter (D-259). */
  options?: DataTableOption[] | undefined;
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
  tone?: "danger" | undefined;
}

/** One action in the bar that shows while rows are selected (D-227, D-358). */
export interface DataTableSelectionAction<Row> {
  /** What it does, such as "Edit". */
  label: string;
  /** Called with the selected rows that are shown, in the table's order. */
  onSelect: (rows: Row[]) => void;
  /** An icon before the label. Decorative. */
  icon?: ReactNode;
  /** `danger` is for actions that can't be undone, such as Delete. */
  tone?: "danger" | undefined;
}

/** What `renderLink` gets. Spread all of it onto your router's link. */
export interface DataTableLinkProps {
  href: string;
  className: string;
  tabIndex: number;
  children: ReactNode;
}

/** What the No data state says, in the app's words (D-250). */
export interface DataTableEmpty {
  /** What's missing, such as "No trails yet". Screen readers hear it when the state shows. */
  title: string;
  /** A line on what will show here, or how to add the first one. */
  text?: ReactNode;
  /** A button or link that fills it, such as "Add a trail". */
  action?: ReactNode;
}

/** What the error state says, in the app's words (D-250). */
export interface DataTableError {
  /** What went wrong, such as "Couldn't load trails". Screen readers hear it when the state shows. */
  title: string;
  /** A line on what to do, such as "Check your connection and try again." */
  text?: ReactNode;
  /** The Try again button's text. It shows when `onRetry` is given. */
  retryLabel: string;
}

/** What `onLoadMore` asks for: the rows after the first `offset`, `limit` of them. */
export interface DataTableLoadMore {
  offset: number;
  limit: number;
}

/** How rows load: page by page, or more as people scroll (D-387). */
export type DataTableLoading = "pager" | "scroll";

/**
 * The footer: one for both layouts, or one for each. On phones, `pager` is a slim row and `capsule`
 * a floating pill; both page the same way (D-386, D-389, D-390). When to use each: D-470.
 */
export type DataTableFooter =
  | "pager"
  | "scroll"
  | { wide: "pager" | "scroll"; phone: "pager" | "capsule" | "scroll" };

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
  sort?: DataTableSort | null | undefined;
  /** The order to start from when `sort` isn't given. */
  defaultSort?: DataTableSort | undefined;
  /** Called with the new order when a heading is pressed. Fetch the rows in that order. */
  onSortChange?: ((sort: DataTableSort) => void) | undefined;
  /**
   * `false` turns off sorting: column headings don't sort, and on phones the Sort button and Sort
   * sheet option are left out. `sort` and `defaultSort` are ignored while off.
   */
  sortable?: boolean | undefined;
  /** Called when a row is opened: with Enter, or a click anywhere but a control. Off by default. */
  onRowOpen?: ((row: Row) => void) | undefined;
  /** Makes the first column a link to the row's own page. Opening the row follows it. */
  rowHref?: ((row: Row) => string) | undefined;
  /** Draws the row's link with your router. Spread the props it gets onto the link. */
  renderLink?: ((props: DataTableLinkProps) => ReactNode) | undefined;
  /** The actions in each row's ⋯ menu. Leave it out for no ⋯ button. */
  rowActions?: DataTableRowAction<Row>[] | undefined;
  /** The ⋯ button's name. "Actions for" and the row's first column by default. */
  rowActionsLabel?: ((row: Row) => string) | undefined;
  /** Tells screen readers how to move between rows, when Tab lands on them. */
  rowKeysHint?: string | undefined;
  /**
   * Whether rows are on their way. With no rows yet, placeholder rows show; with rows, they fade and
   * pause until the new ones arrive.
   */
  loading?: boolean | undefined;
  /** What's loading, such as "Loading trails". Read by screen readers, not shown. */
  loadingLabel: string;
  /** What the table says when there are no rows at all. */
  empty: DataTableEmpty;
  /** Set when the rows couldn't load: the table shows it in place of the rows. */
  error?: DataTableError | null | undefined;
  /** Called by the error state's Try again button. Load the rows again. */
  onRetry?: (() => void) | undefined;
  /**
   * `pager` adds Rows per page, Previous and Next below the rows (on phones, the range with
   * Previous and Next). `scroll` scrolls the rows in the table's own box and asks for more near the
   * end. `{ wide, phone }` picks one per layout, where the phone may also have `capsule`: a
   * floating pill with Previous, "2 of 6" and Next. Use `capsule` when the table is the page's main
   * content and the last thing on it, and `pager` when it shares the page or has something below it.
   * Leave `footer` out to show every row.
   */
  footer?: DataTableFooter | undefined;
  /**
   * Called when a switch between the wide and stacked layouts changes how rows load, with the new
   * way. The table goes back to page 1 and its top: set `loading`, set `page` to 1 if you keep it,
   * and load the first page or the first rows. Pager and capsule page alike, so a switch between
   * them calls nothing.
   */
  onFooterChange?: ((loading: "pager" | "scroll") => void) | undefined;
  /**
   * The matching rows on the server, for "1–10 of 60" or "Showing 50 of 240". Pass it: without it,
   * the table counts the rows it's given, so endless scroll never asks for more.
   */
  total?: number | undefined;
  /** The page shown, from 1. Pass it with `onPageChange` to keep the page yourself. */
  page?: number | undefined;
  /** The first page shown when the table keeps the page itself. */
  defaultPage?: number | undefined;
  /**
   * Called with the page to show. Load that page's rows: the table never slices `rows` itself. Past
   * the last page, such as after the total shrinks, it asks for the last.
   */
  onPageChange?: ((page: number) => void) | undefined;
  /** The rows on a page. Pass it with `onPageSizeChange` to keep the size yourself. */
  pageSize?: number | undefined;
  /** The first page size when the table keeps it itself. The first of `pageSizes` unless set. */
  defaultPageSize?: number | undefined;
  /** The sizes Rows per page offers. */
  pageSizes?: number[] | undefined;
  /** Called with a new page size; `onPageChange(1)` follows. */
  onPageSizeChange?: ((size: number) => void) | undefined;
  /**
   * Endless scroll: called near the end for the next rows. Add them to `rows`, keeping `loading` off:
   * `loading` is for a new query. Return a promise, and if it fails the table offers Try again.
   */
  onLoadMore?: ((request: DataTableLoadMore) => Promise<unknown> | void) | undefined;
  /** How many rows endless scroll asks for at a time. */
  loadMoreSize?: number | undefined;
  /** Endless scroll: the box's greatest height, such as `"32rem"`; a number is px. */
  maxHeight?: number | string | undefined;
  /** Replaces any of the footers' words, such as `{ next: "Later" }`. */
  footerText?: Partial<DataTableFooterText> | undefined;
  /** Shows a search field above the table, named and filled in with this, such as "Search trails". */
  searchLabel?: string | undefined;
  /** The search, when the app keeps it, such as in the address. */
  search?: string | undefined;
  /** The search to start from when `search` isn't given. */
  defaultSearch?: string | undefined;
  /** Called with the search once typing pauses, or at once on Enter. Fetch the matching rows. */
  onSearchChange?: ((search: string) => void) | undefined;
  /** The filters that are on, by column key, when the app keeps them. */
  filters?: DataTableFilters | undefined;
  /** The filters to start from when `filters` isn't given. */
  defaultFilters?: DataTableFilters | undefined;
  /**
   * Called with every filter that's on when one changes. Fetch the matching rows. Columns get filter
   * buttons only with this.
   */
  onFiltersChange?: ((filters: DataTableFilters) => void) | undefined;
  /** Replaces any of No results' words, shown when a search or filter matches nothing. */
  noResults?: Partial<DataTableNoResults> | undefined;
  /** Replaces any of the filter panels' words, such as `{ clearFilter: "Reset" }`. */
  filterText?: Partial<DataTableFilterText> | undefined;
  /**
   * How Custom dates' From and To read and show days: `locale` (`"en-US"` unless set), the app's own
   * `today` and `weekStartsOn`, as on `DateField`. A phone's or tablet's own picker follows the device.
   */
  dateOptions?: DataTableDateOptions | undefined;
  /**
   * The bar's actions while rows are selected, such as Edit and Delete. With these or
   * `onSelectionChange`, each row gets a checkbox (D-356).
   */
  selectionActions?: DataTableSelectionAction<Row>[] | undefined;
  /**
   * The selected rows' keys, when the app keeps the selection, such as to clear it after an action
   * (D-234). Without it, the table keeps its own.
   */
  selected?: readonly string[] | undefined;
  /** Called with the selected rows' keys after every change, the table's own clears included. */
  onSelectionChange?: ((keys: string[]) => void) | undefined;
  /** A row's checkbox name, if "Select" and the row's first column text isn't clear enough. */
  selectLabel?: ((row: Row) => string) | undefined;
  /** Replaces any of the selection's words, such as `{ clear: "Deselect" }`. */
  selectionText?: Partial<DataTableSelectionText> | undefined;
  /** `false` leaves out the toolbar's View button, with its density and column choices. */
  viewMenu?: boolean | undefined;
  /** Replaces any of the View menu's words, such as `{ compact: "Dense" }`. */
  viewText?: Partial<DataTableViewText> | undefined;
  /**
   * Saves each person's View settings in this browser under this key, such as `"trail-reports"`,
   * and starts from them next time. Leave it out to save nothing, or keep them yourself with `view`.
   */
  settingsKey?: string | undefined;
  /**
   * The View settings, when the app keeps them, such as with the person's account (D-365). The
   * table then never reads or writes browser storage.
   */
  view?: DataTableView | undefined;
  /** The View settings to start from when nothing is saved and `view` isn't given. */
  defaultView?: DataTableView | undefined;
  /** Called with all the View settings after each change. */
  onViewChange?: ((view: DataTableView) => void) | undefined;
  /**
   * In a box 600px wide or narrower, where rows stack (D-218): which columns fill each row's lines,
   * by key, and an optional icon. Every column has a default (D-372).
   */
  stacked?: DataTableStacked<Row> | undefined;
  /**
   * Stacked rows group under a heading by this column's key, such as a date (by day) or a status
   * (D-376). Sort by it on the server first; groups show only while the table is sorted by it or
   * not sorted (D-384).
   */
  groupBy?: string | undefined;
  /** Replaces any of the stacked layout's words: its group headings and its details sheet. */
  stackedText?: Partial<DataTableStackedText> | undefined;
}

/** At this box width and narrower, rows stack (D-218, D-374). */
const STACK_AT = 600;

/** The sizes Rows per page offers unless the app passes its own (D-230). */
const PAGE_SIZES = [10, 20, 50];
/** How many rows endless scroll asks for at a time (D-230, D-337). */
const LOAD_MORE_SIZE = 50;
/** Endless scroll's box height unless the app passes its own (D-333). */
const MAX_HEIGHT = "28rem";
/** How near the box's bottom the end comes before the table asks for more, in px (D-334). */
const NEAR_END = 88;
/**
 * How long "Loading more…" stays after `onLoadMore` settles, for the app's rows to land (D-350). A
 * request that brought nothing stops only after this.
 */
const LAND_WAIT = 500;

/** A request for more rows: what it asked from, how it stands, and which request it is. */
interface Ask {
  offset: number;
  status: "waiting" | "failed" | "stalled";
  id: number;
  /** Whether the end has left view since the table asked: then a stall ends at once (D-355). */
  left?: boolean;
}

/** A column without a width is never narrower than this, in px (D-304). */
const MIN_WIDTH = 120;
/** The ⋯ column's width, in px. */
const ACTIONS_WIDTH = 56;
/** The checkbox column's width, in px: a 44px tap area (D-042). */
const SELECT_WIDTH = 48;
/** The least width a resized column takes, in px; the first column keeps `MIN_WIDTH` (D-369). */
const RESIZE_MIN = 80;
/** The most a resized column takes, in px (D-369). */
const RESIZE_MAX = 960;
/** The most of the box's visible width the pinned columns may take (D-366). */
const PIN_SHARE = 0.4;
/** How long the pointer rests on a cut-off cell before its full text shows, as Tooltip waits. */
const HOVER_DELAY = 500;
/** Focusing a row can scroll it into view: a scroll this soon after showing moves the tooltip. */
const FOCUS_SCROLL = 100;
/** The tooltip's gap from its cell, and from the window's edges, in px. */
const GAP = 4;
const EDGE = 8;

/** How many placeholder rows a first load shows (D-313). */
const PLACEHOLDER_ROWS = 6;
/** The placeholder bars' widths, in %, so they look like text of different lengths. */
const PLACEHOLDER_WIDTHS = [70, 55, 60, 48, 62];
/** How long the hidden lines wait before speaking: a screen reader misses text there at once. */
const ANNOUNCE_AFTER = 100;

/** What the table measures for widths and pinning: the box, each heading, and the overflow. */
interface Measured {
  /** The box's visible width, in px; 0 before the first measure. */
  box: number;
  /** Each shown column's width, by key, in px. */
  heads: Record<string, number>;
  /** Whether the table is wider than its box. */
  over: boolean;
}

/** Measures before the first one. */
const UNMEASURED: Measured = { box: 0, heads: {}, over: false };

/** A cell's padding at its two ends, in px. */
function paddingOf(cell: Element): number {
  const style = getComputedStyle(cell);
  return parseFloat(style.paddingInlineStart) + parseFloat(style.paddingInlineEnd);
}

/**
 * How wide a column's content wants to be: its widest cell's text and its heading's buttons, with
 * the cell's own padding (D-370).
 *
 * @param heading - The column's heading cell.
 * @param body - The table's body.
 * @returns The width, in px.
 */
function fitWidth(heading: HTMLTableCellElement, body: HTMLTableSectionElement | null): number {
  const range = document.createRange();
  const textWidth = (node: Node): number => {
    range.selectNodeContents(node);
    return range.getBoundingClientRect().width;
  };
  const head = heading.querySelector(".tl-data-table__head");
  const label = heading.querySelector(".tl-data-table__label");
  let widest = 0;
  if (head !== null && label !== null) {
    // The heading's buttons as they are, with the label at its full width.
    const parts = [...head.children].reduce(
      (sum, part) => sum + part.getBoundingClientRect().width,
      0,
    );
    const gaps = (head.children.length - 1) * (parseFloat(getComputedStyle(head).columnGap) || 0);
    widest = parts + gaps - label.getBoundingClientRect().width + textWidth(label);
    // The first child is either the sort button (negative margins) or the plain label (zero margins).
    const sort = head.firstElementChild;
    if (sort !== null) {
      const style = getComputedStyle(sort);
      widest += parseFloat(style.marginInlineStart) + parseFloat(style.marginInlineEnd);
    }
    widest += paddingOf(heading);
  }
  let probe: HTMLDivElement | null = null;
  try {
    for (const row of body?.querySelectorAll<HTMLTableRowElement>(".tl-data-table__row") ?? []) {
      const cell = row.cells[heading.cellIndex];
      if (cell === undefined) {
        continue;
      }
      const content = cell.firstElementChild ?? cell;
      if (cell.hasAttribute("data-wrap")) {
        // Measure a hidden copy instead of unwrapping the cell in place, which shrinks the table
        // for a moment and lets WebKit move the scroll position when it's near the end.
        if (probe === null) {
          probe = document.createElement("div");
          probe.style.position = "fixed";
          probe.style.inset = "0 auto auto 0";
          probe.style.visibility = "hidden";
          probe.style.pointerEvents = "none";
          probe.style.whiteSpace = "nowrap";
          // Mount inside the table root (outside the scrolling box) so app-scoped CSS and custom
          // properties around the table apply to the measured copy.
          (heading.closest(".tl-data-table") ?? document.body).append(probe);
        }
        const style = getComputedStyle(cell);
        // Copy individual font properties: Chromium leaves shorthand `font` empty when
        // `font-variant-numeric` isn't `normal` (such as tabular-nums on number columns).
        probe.style.fontFamily = style.fontFamily;
        probe.style.fontSize = style.fontSize;
        probe.style.fontWeight = style.fontWeight;
        probe.style.fontStyle = style.fontStyle;
        probe.style.fontStretch = style.fontStretch;
        probe.style.fontVariantNumeric = style.fontVariantNumeric;
        probe.style.letterSpacing = style.letterSpacing;
        const copy = content.cloneNode(true);
        if (copy instanceof HTMLElement) {
          copy.style.display = "inline";
          copy.style.whiteSpace = "nowrap";
          copy.style.overflow = "visible";
          // Avoid duplicate ids or stealing a checked radio button from the live row.
          for (const el of [copy, ...copy.querySelectorAll("[id], [name]")]) {
            el.removeAttribute("id");
            el.removeAttribute("name");
          }
        }
        probe.replaceChildren(copy);
        widest = Math.max(widest, probe.getBoundingClientRect().width + paddingOf(cell));
      } else {
        widest = Math.max(widest, textWidth(content) + paddingOf(cell));
      }
    }
  } finally {
    probe?.remove();
  }
  return Math.ceil(widest);
}

/** What the table's body shows (D-312): No results is `results`. */
type View = "rows" | "paused" | "placeholder" | "error" | "results" | "empty";

/** The filters with the ones that are off dropped (D-345). */
function onesOn(filters: DataTableFilters): DataTableFilters {
  return Object.fromEntries(Object.entries(filters).filter(([, filter]) => isFilterOn(filter)));
}

/** Controls inside a row, which do their own thing rather than open it. */
const CONTROLS = "a[href], button, input, label, select, textarea, [role='menu'], [popover]";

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

/** The row's value under a key, as it is: a date column's `Date`, time or string (D-376). */
function rawOf(row: unknown, key: string): unknown {
  return typeof row === "object" && row !== null && key in row ? Reflect.get(row, key) : undefined;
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
  /** Where the mouse was last seen, and whether that's on the rows (D-472). */
  let mouseAt: { x: number; y: number } | null = null;
  let onRows = false;
  /** Whether Escape, a tap or the keyboard put the tooltip away: until the mouse moves. */
  let dismissed = false;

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

  const onMove = ({ pointerType, clientX: x, clientY: y }: PointerEvent): void => {
    // Browsers also send these when what's under a still mouse changes, as in a scroll.
    if (pointerType !== "touch" && (mouseAt?.x !== x || mouseAt.y !== y)) {
      mouseAt = { x, y };
      dismissed = false;
    }
  };
  const onOver = (event: PointerEvent): void => {
    if (event.pointerType === "touch") {
      return;
    }
    onMove(event);
    onRows = true;
    if (dismissed) {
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
    onMove(event);
    onRows = false;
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
    if (event.pointerType === "touch") {
      dismissed = true;
    }
    const inside = event.target instanceof Node && body.contains(event.target);
    if (event.pointerType === "touch" && !inside) {
      hide();
    }
  };
  const onFocus = (event: globalThis.FocusEvent): void => {
    const row = event.target;
    if (row instanceof Element && row.matches(":focus-visible")) {
      // The keyboard has taken over from the mouse, until it moves.
      dismissed = true;
      window.clearTimeout(timer);
    }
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
      dismissed = true;
      hide();
    }
  };
  /** Hides, then shows again for what's under a mouse that rests there: a scroll can come late. */
  const settle = (): void => {
    hide();
    if (onRows && !dismissed) {
      timer = window.setTimeout(() => {
        const text =
          mouseAt === null ? null : cutAt(document.elementFromPoint(mouseAt.x, mouseAt.y));
        if (text !== null) {
          show(text);
        }
      }, HOVER_DELAY);
    }
  };
  const onScroll = (): void => {
    const focusScroll = shownBy === "focus" && performance.now() - shownAt < FOCUS_SCROLL;
    if (isOpen() && shownFor !== null && focusScroll) {
      placeOver(shownFor, tip);
    } else {
      settle();
    }
  };

  body.addEventListener("pointerover", onOver, { signal });
  body.addEventListener("pointermove", onMove, { signal, passive: true });
  body.addEventListener("pointerleave", onLeave, { signal });
  body.addEventListener("pointerup", onTap, { signal });
  body.addEventListener("focusin", onFocus, { signal });
  body.addEventListener("focusout", onBlur, { signal });
  tip.addEventListener("pointerleave", onTipLeave, { signal });
  tip.addEventListener("pointermove", onMove, { signal, passive: true });
  document.addEventListener("pointerdown", onAnyTap, { signal, capture: true });
  document.addEventListener("keydown", onKey, { signal, capture: true });
  // Captured, so it hears the table's own box scroll too.
  document.addEventListener("scroll", onScroll, { signal, capture: true });
  window.addEventListener("resize", settle, { signal });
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
  sortable = true,
  onRowOpen,
  rowHref,
  renderLink,
  rowActions,
  rowActionsLabel,
  rowKeysHint = "Up and Down move between rows.",
  loading = false,
  loadingLabel,
  empty,
  error,
  onRetry,
  footer,
  onFooterChange,
  total,
  page,
  defaultPage = 1,
  onPageChange,
  pageSize,
  defaultPageSize,
  pageSizes = PAGE_SIZES,
  onPageSizeChange,
  onLoadMore,
  loadMoreSize = LOAD_MORE_SIZE,
  maxHeight = MAX_HEIGHT,
  footerText,
  searchLabel,
  search,
  defaultSearch = "",
  onSearchChange,
  filters,
  defaultFilters = {},
  onFiltersChange,
  noResults,
  filterText,
  dateOptions,
  selectionActions,
  selected,
  onSelectionChange,
  selectLabel,
  selectionText,
  viewMenu = true,
  viewText,
  settingsKey,
  view: viewSettings,
  defaultView,
  onViewChange,
  stacked: stackedLines,
  groupBy,
  stackedText,
  className,
  ref,
  ...rest
}: DataTableProps<Row>): ReactNode {
  const hintId = useId();
  /** The start of each heading label's id: a heading is named by its label alone. */
  const labelId = useId();
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const setRoot = useMergedRef(rootRef, ref);
  // Rows stack in a box 600px wide or narrower (D-218, D-374). Read before the first paint, so the
  // first frame has the right layout; a box with no width yet draws the table.
  const [stacked, setStacked] = useState(false);
  useLayoutEffect(() => {
    const box = rootRef.current;
    if (box === null) {
      return undefined;
    }
    const measure = (): void => {
      const width = box.getBoundingClientRect().width;
      setStacked(width > 0 && width <= STACK_AT);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  /** The row whose details sheet is open, by key (D-239). */
  const [details, setDetails] = useState<string | null>(null);
  /** Where focus goes after the sheet closes, and what runs once it's there (D-377, D-383). */
  const refocus = useRef<{ key: string; run?: () => void } | null>(null);
  /** Whether focus is in the body, so it can be kept in the table when its element goes. */
  const focusInBody = useRef(false);
  const [ownSort, setOwnSort] = useState<DataTableSort | null>(defaultSort ?? null);
  const [usedKey, setUsedKey] = useState<string | null>(null);
  const [hinted, setHinted] = useState(true);
  const [said, setSaid] = useState({ status: "", alert: "" });
  /** The first cell's text, for ⋯ names of rows with no plain value under its key (D-317). */
  const [cellNames, setCellNames] = useState<Record<string, string>>({});

  // Search and filters (D-219, D-341 to D-349).
  const [ownSearch, setOwnSearch] = useState(defaultSearch);
  const [ownFilters, setOwnFilters] = useState(defaultFilters);
  const searched = search ?? ownSearch;
  const filtered = filters ?? ownFilters;

  // View: density and the columns shown, kept, saved or passed in (D-220, D-363 to D-365).
  const [settings, changeSettings] = useView({
    view: viewSettings,
    defaultView,
    onViewChange,
    settingsKey,
  });
  const density: DataTableDensity = settings.density ?? "comfortable";
  const firstKey = columns[0]?.key;
  const hidden = new Set((settings.hidden ?? []).filter((key) => key !== firstKey));
  /** The columns drawn: every place that walks columns uses these. */
  const shownColumns = columns.filter((column) => !hidden.has(column.key));
  /** Whether any shown column wraps: hiding the last one restores centered rows. */
  const hasWrap = shownColumns.some((column) => column.wrap === true);
  const viewWords = mergeDefaults(VIEW_TEXT, viewText);

  // Column widths: saved, kept or passed in with the rest of the view (D-220, D-369, D-370).
  /** A column's least and most width when resized. */
  const limitsOf = (key: string): [number, number] => [
    key === firstKey ? MIN_WIDTH : RESIZE_MIN,
    RESIZE_MAX,
  ];
  const clampWidth = (key: string, width: number): number => {
    const [least, most] = limitsOf(key);
    return Math.min(most, Math.max(least, Math.round(width)));
  };
  /** The saved widths of the table's own columns, inside their limits. */
  const savedWidths: Record<string, number> = {};
  for (const column of columns) {
    const width = settings.widths?.[column.key];
    if (width !== undefined) {
      savedWidths[column.key] = clampWidth(column.key, width);
    }
  }
  /** The widths while a drag is under way; they're reported when it ends. */
  const [draft, setDraft] = useState<Record<string, number> | null>(null);
  /** The same, for the handlers: the drag's last width is reported before React draws it. */
  const draftRef = useRef<Record<string, number> | null>(null);
  const changeDraft = (next: Record<string, number> | null): void => {
    draftRef.current = next;
    setDraft(next);
  };
  const widths = draft ?? savedWidths;
  /** Once a shown column has a width of its own, every shown column has a fixed width (D-369). */
  const custom = shownColumns.some((column) => widths[column.key] !== undefined);
  const widthOf = (column: DataTableColumn<Row>): number | undefined =>
    custom ? (widths[column.key] ?? column.width ?? MIN_WIDTH) : column.width;
  const headRefs = useRef(new Map<string, HTMLTableCellElement>());
  const [measured, setMeasured] = useState<Measured>(UNMEASURED);
  const searching = searched !== "" || Object.values(filtered).some(isFilterOn);
  const searchRef = useRef<HTMLInputElement>(null);
  /** Each text filter's way to drop its pending typing, for Clear filters. */
  const drops = useRef(new Map<string, () => void>());
  const register = useCallback((key: string, drop: (() => void) | null): void => {
    if (drop === null) {
      drops.current.delete(key);
    } else {
      drops.current.set(key, drop);
    }
  }, []);

  const view: View = loading
    ? rows.length === 0 || (error ?? null) !== null
      ? "placeholder"
      : "paused"
    : (error ?? null) !== null
      ? "error"
      : rows.length === 0
        ? searching
          ? "results"
          : "empty"
        : "rows";
  const paused = view === "paused";

  const [ownPage, setOwnPage] = useState(defaultPage);
  const [ownSize, setOwnSize] = useState(defaultPageSize ?? pageSizes[0] ?? 10);
  const size = pageSize ?? ownSize;
  const count = total ?? rows.length;
  const lastPage = Math.max(1, Math.ceil(count / size));
  const wanted = page ?? ownPage;
  const shownPage = Math.min(Math.max(1, wanted), lastPage);
  /** The footer of the layout shown (D-386); unmeasured counts as wide. */
  const shownFooter =
    footer === undefined || typeof footer === "string"
      ? footer
      : stacked
        ? footer.phone
        : footer.wide;
  const paging = shownFooter === "pager" || shownFooter === "capsule";
  const goTo = (next: number): void => {
    if (page === undefined) {
      setOwnPage(next);
    }
    onPageChange?.(next);
  };
  const resize = (next: number): void => {
    if (pageSize === undefined) {
      setOwnSize(next);
    }
    onPageSizeChange?.(next);
    goTo(1);
  };
  /** The last page asked for after the total shrank, so it's asked for once (D-329). */
  const askedFor = useRef<number | null>(null);
  useEffect(() => {
    if (!paging || loading || wanted <= lastPage) {
      askedFor.current = null;
      return;
    }
    if (askedFor.current === lastPage) {
      return;
    }
    askedFor.current = lastPage;
    if (page === undefined) {
      setOwnPage(lastPage);
    }
    onPageChange?.(lastPage);
  }, [paging, loading, wanted, lastPage, page, onPageChange]);
  const showsRows = view === "rows" || paused;

  // Endless scroll (D-333 to D-339).
  const scrolling = shownFooter === "scroll";
  const loaded = Math.max(total ?? rows.length, rows.length);
  const noteRef = useRef<HTMLDivElement>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  /**
   * How many rows there were when the browser last said the end was near, or `null` when it isn't.
   * New rows move the end, so an older reading doesn't count (D-350).
   */
  const [nearAt, setNearAt] = useState<number | null>(null);
  const near = nearAt === rows.length;
  /** The row count, for the observer's readings. */
  const rowCount = useRef(rows.length);
  /** Bumped to watch the note afresh, after the box scrolls back to its top. */
  const [watch, setWatch] = useState(0);
  const asks = useRef(0);

  /** A request stands until the rows change length (D-334). */
  const asking = ask !== null && ask.offset === rows.length ? ask : null;
  const moreStatus: MoreStatus =
    rows.length >= loaded
      ? "idle"
      : asking?.status === "waiting"
        ? "waiting"
        : asking?.status === "failed"
          ? "failed"
          : "idle";
  const askForMore = (): void => {
    asks.current += 1;
    const id = asks.current;
    const offset = rows.length;
    const settle = (status: "failed" | "stalled"): void =>
      setAsk((now) => (now?.id === id ? { ...now, status } : now));
    setAsk({ offset, status: "waiting", id });
    try {
      const result = onLoadMore?.({ offset, limit: loadMoreSize });
      // Settled: the app's rows may land a moment later, so keep waiting a little (D-350). Still
      // unchanged then: stop until the end comes back into view (D-334).
      void result?.then(
        () => window.setTimeout(() => settle("stalled"), LAND_WAIT),
        () => settle("failed"),
      );
    } catch {
      settle("failed");
    }
  };
  const canAsk =
    scrolling &&
    near &&
    view === "rows" &&
    rows.length < loaded &&
    asking === null &&
    onLoadMore !== undefined;
  // Only after the browser says the end is near, which is never on mount: so StrictMode's second run
  // of this asks nothing either.
  useEffect(() => {
    if (canAsk) {
      askForMore();
    }
  });
  // The end leaving view ends a stall, so it can ask again when it's back (D-334). Leaving while the
  // request stands counts too, so coming back before it stalls doesn't need another leave (D-355).
  const stalled = asking?.status === "stalled";
  const left = asking?.left === true;
  useEffect(() => {
    if (stalled && (!near || left)) {
      setAsk(null);
    } else if (!near && !left && asking?.status === "waiting") {
      setAsk((now) => (now === null ? now : { ...now, left: true }));
    }
  }, [near, stalled, left, asking?.status]);
  // Watches the note: the end is near when it's within NEAR_END px of the box's bottom.
  const noteShown = scrolling && showsRows;
  useEffect(() => {
    const note = noteRef.current;
    const scroll = scrollRef.current;
    if (!noteShown || note === null || scroll === null) {
      setNearAt(null);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) =>
        setNearAt(entries.some((entry) => entry.isIntersecting) ? rowCount.current : null),
      { root: scroll, rootMargin: `0px 0px ${NEAR_END}px 0px` },
    );
    observer.observe(note);
    return () => observer.disconnect();
  }, [noteShown, watch, stacked]);
  // New rows move the end: ask the browser again where it is, rather than ask for more at once
  // (D-350).
  useLayoutEffect(() => {
    if (rowCount.current !== rows.length) {
      rowCount.current = rows.length;
      // The last request is over, whatever came of it: rows deleted later mustn't bring it back.
      setAsk(null);
      setWatch((now) => now + 1);
    }
  }, [rows.length]);
  // A load with `loading` on brings a new query's rows: back to the top, with no request standing
  // (D-339). A load-more never sets `loading`, so it keeps its place.
  const wasLoading = useRef(loading);
  useLayoutEffect(() => {
    if (wasLoading.current && !loading && scrolling) {
      scrollRef.current?.scrollTo({ top: 0 });
      asks.current += 1;
      setAsk(null);
      // What was near the end before isn't now: ask the browser again.
      setNearAt(null);
      setWatch((now) => now + 1);
    }
    wasLoading.current = loading;
  }, [loading, scrolling]);
  /** Try again: focus on it moves to the last row as it goes, never to the page (AC-4). */
  const retry = (button: HTMLButtonElement): void => {
    if (document.activeElement === button) {
      const last = [
        ...((stacked ? listRef.current : bodyRef.current)?.querySelectorAll<HTMLElement>(
          "[data-key]",
        ) ?? []),
      ].at(-1);
      if (last?.dataset["key"] !== undefined) {
        setUsedKey(last.dataset["key"]);
        moveFocus(last, { preventScroll: true });
      }
    }
    askForMore();
  };
  /** A new search or filter starts at the top: page 1, or the top of endless scroll (D-346). */
  const startOver = (): void => {
    if (paging && shownPage !== 1) {
      goTo(1);
    }
    if (scrolling) {
      scrollRef.current?.scrollTo({ top: 0 });
      asks.current += 1;
      setAsk(null);
      setNearAt(null);
      setWatch((now) => now + 1);
    }
  };
  const typedSearch = useTyped(
    searched,
    (text) => {
      if (search === undefined) {
        setOwnSearch(text);
      }
      onSearchChange?.(text);
      startOver();
    },
    TEXT_RULES,
  );
  /** Empties the search and reports it at once, dropping a pending report (D-391). */
  const clearSearch = (): void => {
    typedSearch.change("");
    typedSearch.commit();
    moveFocus(searchRef.current);
  };
  const changeFilters = (next: DataTableFilters): void => {
    const on = onesOn(next);
    if (filters === undefined) {
      setOwnFilters(on);
    }
    onFiltersChange?.(on);
    startOver();
  };
  const setFilter = (key: string, filter: DataTableFilter | undefined): void => {
    const next = { ...filtered };
    if (filter === undefined) {
      delete next[key];
    } else {
      next[key] = filter;
    }
    changeFilters(next);
  };
  // A hidden column never keeps a filter, since nothing would show it's on (D-363). Each one is
  // reported once, so an app that keeps the filters and doesn't drop it isn't asked again and again.
  const hiddenFiltered = Object.keys(onesOn(filtered)).filter((key) => hidden.has(key));
  const droppedFor = useRef("");
  const dropKey = hiddenFiltered.length === 0 ? "" : JSON.stringify([hiddenFiltered, filtered]);
  useLayoutEffect(() => {
    if (dropKey === droppedFor.current) {
      return;
    }
    droppedFor.current = dropKey;
    if (dropKey !== "") {
      const next = { ...filtered };
      for (const key of hiddenFiltered) {
        delete next[key];
      }
      changeFilters(next);
    }
  });
  const viewShown = viewMenu && columns.length > 0;
  const showColumn = (key: string, show: boolean): void => {
    const others = [...hidden].filter((each) => each !== key);
    changeSettings({ ...settings, hidden: show ? others : [...others, key] });
  };

  /**
   * Every shown column's width fixed as it is now, with the hidden columns' saved widths kept: the
   * first resize starts from this (D-369).
   */
  const fixedWidths = (): Record<string, number> => {
    // Only the table's own columns: a width saved for a column it no longer has is dropped.
    const next: Record<string, number> = { ...savedWidths };
    for (const column of shownColumns) {
      const now = custom
        ? widthOf(column)
        : headRefs.current.get(column.key)?.getBoundingClientRect().width;
      next[column.key] = clampWidth(column.key, now ?? column.width ?? MIN_WIDTH);
    }
    return next;
  };
  const saveWidths = (next: Record<string, number>): void =>
    changeSettings({ ...settings, widths: next });
  /** Reset column widths: off while no column has a width of its own (D-370). */
  const resetWidths =
    Object.keys(savedWidths).length === 0
      ? null
      : (): void => {
          const { widths: _dropped, ...others } = settings;
          changeSettings(others);
        };
  /** A column's resize handle, wired to the widths (D-224, D-369, D-370). */
  const resizer = (column: DataTableColumn<Row>): ReactNode => {
    const { key } = column;
    const [least, most] = limitsOf(key);
    return (
      <ColumnResize
        label={viewWords.resize(column.label)}
        width={custom ? widthOf(column) : measured.heads[key]}
        min={least}
        max={most}
        onStart={() => {
          const start = fixedWidths();
          changeDraft(start);
          return start[key] ?? least;
        }}
        onDrag={(width) => changeDraft({ ...draftRef.current, [key]: width })}
        onEnd={() => {
          const done = draftRef.current;
          changeDraft(null);
          if (done !== null) {
            saveWidths(done);
          }
        }}
        onCancel={() => changeDraft(null)}
        onStep={(by) => {
          const next = fixedWidths();
          next[key] = clampWidth(key, (next[key] ?? least) + by);
          saveWidths(next);
        }}
        onFit={() => {
          const heading = headRefs.current.get(key);
          if (heading !== undefined) {
            saveWidths({
              ...fixedWidths(),
              [key]: clampWidth(key, fitWidth(heading, bodyRef.current)),
            });
          }
        }}
      />
    );
  };

  /** No results' Clear filters: the search and every filter, with nothing pending (D-246). */
  const clearAll = (): void => {
    const hadSearch = searched !== "";
    const hadFilters = Object.values(filtered).some(isFilterOn);
    typedSearch.reset("");
    for (const drop of drops.current.values()) {
      drop();
    }
    if (hadSearch) {
      if (search === undefined) {
        setOwnSearch("");
      }
      onSearchChange?.("");
    }
    if (hadFilters) {
      if (filters === undefined) {
        setOwnFilters({});
      }
      onFiltersChange?.({});
    }
    startOver();
    // Stacked without search, or in select mode, the toolbar has another control in its place.
    moveFocus(
      searchRef.current ??
        tableRef.current ??
        sheetButtonRef.current ??
        barCheckRef.current ??
        listRef.current,
    );
  };
  const filterWords = filterWordsOf(filterText, dateOptions);

  // The phone's filter button, chips and sheet (D-237, D-238, D-392 to D-400). Only shown columns
  // filter, since a hidden one never keeps a filter (D-363, D-399).
  const sheetFilters: FilterColumn[] =
    onFiltersChange === undefined
      ? []
      : shownColumns.flatMap((column) => {
          const shape = filterColumn(column);
          return shape === null ? [] : [shape];
        });
  const chips: Chip[] = sheetFilters
    .filter((column) => isFilterOn(filtered[column.key]))
    .map((column) => ({
      key: column.key,
      text: filterWords.chip(column.label, summaryOf(column, filtered[column.key], filterWords)),
    }));
  const hasSheet = sortable || sheetFilters.length > 0;
  const sheetButtonLabel =
    onFiltersChange === undefined
      ? filterWords.sortOnly
      : sortable
        ? chips.length === 0
          ? filterWords.filterAndSort
          : filterWords.filtersOn(chips.length)
        : chips.length === 0
          ? filterWords.filterOnly
          : filterWords.filterOnlyOn(chips.length);
  const [sheetOpen, setSheetOpen] = useState(false);
  const sheetButtonRef = useRef<HTMLButtonElement>(null);
  /** Where focus goes once the sheet has closed: its button, or, turned wide, search or the table. */
  const sheetRefocus = useRef(false);
  const closeSheet = (): void => {
    sheetRefocus.current = true;
    setSheetOpen(false);
  };
  // The sheet closes, dropping its draft, when the table turns wide (D-400) or loses Sort/Filter.
  const sheetShown = sheetOpen && stacked && hasSheet;
  useLayoutEffect(() => {
    if (sheetOpen && (!stacked || !hasSheet)) {
      closeSheet();
    }
    if (!sheetShown && sheetRefocus.current) {
      sheetRefocus.current = false;
      const list = listRef.current;
      moveFocus(
        sheetButtonRef.current ??
          searchRef.current ??
          tableRef.current ??
          selectButtonRef.current ??
          list?.querySelector<HTMLElement>("[data-key][tabindex='0']") ??
          list,
      );
    }
  });
  const applySheet = (changed: Partial<FilterDraft>): void => {
    closeSheet();
    if (changed.sort !== undefined && changed.sort !== null) {
      if (sort === undefined) {
        setOwnSort(changed.sort);
      }
      onSortChange?.(changed.sort);
    }
    if (changed.filters !== undefined) {
      changeFilters(changed.filters);
    }
  };
  const sheetButton =
    searchLabel !== undefined ? (
      <InputButton
        ref={sheetButtonRef}
        icon="filter"
        label={sheetButtonLabel}
        count={chips.length}
        aria-haspopup="dialog"
        aria-expanded={sheetOpen}
        className="tl-data-table__sheet-button"
        onClick={() => setSheetOpen(true)}
      />
    ) : (
      <Button
        ref={sheetButtonRef}
        variant="outline"
        iconStart={<Icon name="filter" />}
        aria-label={sheetButtonLabel}
        aria-haspopup="dialog"
        aria-expanded={sheetOpen}
        data-on={chips.length > 0 ? "" : undefined}
        className="tl-data-table__sheet-button"
        onClick={() => setSheetOpen(true)}
      >
        {onFiltersChange === undefined
          ? filterWords.sortOnly
          : sortable
            ? filterWords.filterAndSort
            : filterWords.filterOnly}
        {chips.length > 0 ? (
          <span className="tl-data-table__sheet-count" aria-hidden="true">
            {chips.length > 99 ? "99+" : chips.length}
          </span>
        ) : null}
      </Button>
    );
  const noResultsWords = mergeDefaults(NO_RESULTS, noResults);

  /** The full count for screen readers, with either footer (D-338). */
  const counted = shownFooter !== undefined && showsRows;
  const firstIndex = paging ? (shownPage - 1) * size : 0;

  const shown = sort === undefined ? ownSort : sort;
  const sorted = sortable && columns.some((column) => column.key === shown?.key) ? shown : null;
  const keys = rows.map(rowKey);
  const stopKey = usedKey !== null && keys.includes(usedKey) ? usedKey : (keys[0] ?? null);
  const opens = (onRowOpen !== undefined || rowHref !== undefined) && !paused;
  const hasActions = rowActions !== undefined && rowActions.length > 0;

  // The stacked layout: each row's lines (D-235, D-372, D-380) and its groups (D-376, D-384).
  const stackedWords = mergeDefaults(STACKED_TEXT, stackedText);
  const contentOf = (row: Row, column: DataTableColumn<Row> | undefined): ReactNode =>
    column === undefined
      ? null
      : column.cell === undefined
        ? valueOf(row, column.key)
        : column.cell(row);
  const groupColumn = columns.find((column) => column.key === groupBy);
  const grouping =
    stacked && groupColumn !== undefined && (sorted === null || sorted.key === groupColumn.key);
  // The group's column leaves the second line only while its headings show it (D-385).
  const lineColumns = linesOf(columns, stackedLines, grouping ? groupBy : undefined);
  const lines: StackedLine[] =
    stacked && showsRows
      ? rows.map((row, at) => ({
          key: keys[at] ?? String(at),
          primary: contentOf(row, lineColumns.primary),
          secondary: lineColumns.secondary.map((column) => contentOf(row, column)),
          trailing: contentOf(row, lineColumns.trailing),
          icon: stackedLines?.icon?.(row),
        }))
      : [];
  const groups: Group<StackedLine>[] | null =
    grouping && groupColumn !== undefined
      ? groupRows(rows, groupColumn, valueOf, rawOf, stackedWords, new Date()).map(
          ({ id, heading, rows: members }) => ({
            id,
            heading,
            rows: members.flatMap(({ at }) => {
              const line = lines[at];
              return line === undefined ? [] : [{ row: line, at }];
            }),
          }),
        )
      : null;

  /** The groups there are, so what measures their headings looks again when they change. */
  const groupIds = groups?.map((group) => group.id).join("\n");

  // The details sheet's row, with its newest values; it closes when the row goes, or when the
  // table stops stacking (D-383).
  const detailsRow =
    details === null || !stacked || !showsRows
      ? undefined
      : rows.find((row) => rowKey(row) === details);
  useLayoutEffect(() => {
    if (details !== null && detailsRow === undefined) {
      refocus.current = { key: details };
      setDetails(null);
    }
  });
  const closeDetails = (run?: () => void): void => {
    if (details !== null) {
      refocus.current = run === undefined ? { key: details } : { key: details, run };
      setDetails(null);
    }
  };

  // Selection (D-227, D-231 to D-234, D-249, D-356 to D-361).
  const selectable = selectionActions !== undefined || onSelectionChange !== undefined;
  const selectionWords = mergeDefaults(SELECTION_TEXT, selectionText);
  const [ownSelected, setOwnSelected] = useState<readonly string[]>([]);
  /** Phone select mode, asked for (D-240); it shows only while stacked. */
  const [selectMode, setSelectMode] = useState(false);
  const chosen = selected ?? ownSelected;
  const chosenSet = new Set(chosen);
  /** The selected rows that are shown, in the table's order: what the count and actions cover. */
  const shownChosen = showsRows ? keys.filter((key) => chosenSet.has(key)) : [];
  /** No results, and a load from it, keep the selection as it was, and count all of it (D-357). */
  const keptCount = showsRows ? shownChosen.length : chosen.length;
  /** Whether the person's own ticks emptied the selection, so select mode stays on (D-402). */
  const emptiedByPerson = useRef(false);
  /**
   * Changes the selection. `person` marks the person's own ticks, select-all and page changes, as
   * against the table's clears and trims.
   */
  const select = (next: readonly string[], person = false): void => {
    if (next.length === chosen.length && next.every((key) => chosenSet.has(key))) {
      return;
    }
    emptiedByPerson.current = person && next.length === 0;
    if (selected === undefined) {
      setOwnSelected(next);
    }
    onSelectionChange?.([...next]);
  };
  const toggle = (key: string): void =>
    select(chosenSet.has(key) ? chosen.filter((each) => each !== key) : [...chosen, key], true);
  const allShown = keys.length > 0 && shownChosen.length === keys.length;
  /** Select-all does nothing with no rows to select, or while they're paused (D-359). */
  const selectAllOff = !showsRows || paused || keys.length === 0;
  const toggleAll = (): void => {
    const keySet = new Set(keys);
    select(
      allShown
        ? chosen.filter((key) => !keySet.has(key))
        : [...chosen, ...keys.filter((key) => !chosenSet.has(key))],
      true,
    );
  };

  // What keeps and clears the selection (D-232, D-357, D-361). Each rule acts once, on a change.
  const queryKey = JSON.stringify([searched, onesOn(filtered)]);
  const seenQuery = useRef(queryKey);
  /** The rows a new search or filter replaces: the selection is trimmed once others land. */
  const trimFrom = useRef<readonly Row[] | null>(null);
  const lastRows = useRef(rows);
  const lastView = useRef<View | null>(null);
  const pageNow = paging ? `${wanted}:${size}` : "";
  const lastPageShown = useRef(pageNow);
  /** Whether rows or No results have shown: a later placeholder isn't the first load. */
  const shownBefore = useRef(false);
  // A switch that changes how rows load starts over, as a new search does, and tells the app; the
  // rows it has are trimmed from once new ones land (D-387, D-388). Pager and capsule page alike.
  // Before this, so the selection's rules below see the trim and don't clear it as a page move. A
  // change of `footer` itself is the app's own doing, so only a switch counts.
  const way: DataTableLoading | null = paging ? "pager" : scrolling ? "scroll" : null;
  const lastWay = useRef({ way, stacked });
  useLayoutEffect(() => {
    const last = lastWay.current;
    lastWay.current = { way, stacked };
    if (last.stacked === stacked || last.way === way || way === null) {
      return;
    }
    if (page === undefined) {
      setOwnPage(1);
    }
    trimFrom.current ??= rows;
    // One side is always a pager, whose box doesn't scroll: it's back at its top already.
    asks.current += 1;
    setAsk(null);
    setNearAt(null);
    setWatch((now) => now + 1);
    onFooterChange?.(way);
  });
  useLayoutEffect(() => {
    const before = lastRows.current;
    lastRows.current = rows;
    const entered = lastView.current !== view;
    lastView.current = view;
    const pageMoved = lastPageShown.current !== pageNow;
    lastPageShown.current = pageNow;
    if (seenQuery.current !== queryKey) {
      seenQuery.current = queryKey;
      trimFrom.current ??= before;
    }
    const firstLoad = view === "placeholder" && !shownBefore.current;
    if (view === "rows" || view === "paused" || view === "results") {
      shownBefore.current = true;
    }
    if (!selectable) {
      return;
    }
    if (entered && (view === "error" || view === "empty" || firstLoad)) {
      trimFrom.current = null;
      select([]);
      // Nothing to pick: select mode ends too (D-402).
      setSelectMode(false);
    } else if (trimFrom.current !== null && view === "rows" && rows !== trimFrom.current) {
      // A search's or filter's rows have landed: keep only the selected ones among them. No
      // results has no rows, so the trim waits for the next ones (D-357).
      trimFrom.current = null;
      select(shownChosen);
    } else if (pageMoved && trimFrom.current === null) {
      // A page or page size change clears it; a search's or filter's jump to page 1 trims (D-361).
      // It's the person's own move: select mode stays, to keep picking on the new page (D-402).
      select([], true);
    }
  });

  // Phone select mode (D-240 to D-241, D-401 to D-407): only while stacked.
  const selecting = stacked && selectable && selectMode;
  // A selection the person can't see starts it, so it shows; turning wide ends it (D-403).
  useLayoutEffect(() => {
    if (!stacked) {
      if (selectMode) {
        setSelectMode(false);
      }
    } else if (selectable && !selectMode && keptCount > 0) {
      setSelectMode(true);
    }
  });
  // Emptied by anything but the person's own ticks, such as the app after an action, it ends (D-402).
  const lastChosen = useRef(chosen.length);
  useLayoutEffect(() => {
    const before = lastChosen.current;
    lastChosen.current = chosen.length;
    if (before === chosen.length) {
      return;
    }
    const mine = emptiedByPerson.current;
    emptiedByPerson.current = false;
    if (before > 0 && chosen.length === 0 && !mine) {
      setSelectMode(false);
    }
  });

  const selectButtonRef = useRef<HTMLButtonElement>(null);
  const barCheckRef = useRef<HTMLInputElement>(null);
  /** Select gives focus to the bar's checkbox once it draws (D-406). */
  const focusBar = useRef(false);
  /** Whether focus is in the select-mode bar, so it goes to Select when the bar does. */
  const focusInSelectBar = useRef(false);
  const startSelecting = (key?: string): void => {
    setSelectMode(true);
    if (key !== undefined && !chosenSet.has(key)) {
      select([...chosen, key], true);
    }
  };
  /** ✕: ends select mode and empties the selection (D-240). */
  const stopSelecting = (): void => {
    if (chosen.length === 0) {
      setSelectMode(false);
    } else {
      // Ends once the selection is empty (above), which an app that keeps it may do a moment later. Not
      // marked as the person's ticks, which keep select mode on.
      select([]);
    }
  };
  /** A row's tap or Space in select mode, or Space and a long press outside it (D-405). */
  const pick = (key: string): void => (selecting ? toggle(key) : startSelecting(key));
  useLayoutEffect(() => {
    if (selecting && focusBar.current) {
      focusBar.current = false;
      moveFocus(barCheckRef.current);
    }
    if (!selecting && focusInSelectBar.current) {
      focusInSelectBar.current = false;
      const active = document.activeElement;
      if (active === null || active === document.body) {
        moveFocus(
          selectButtonRef.current ?? selectAllRef.current ?? searchRef.current ?? tableRef.current,
        );
      }
    }
  });
  // A tap outside the open Actions menu only closes it: it never ticks a row (D-240, D-407).
  useEffect(() => {
    const root = rootRef.current;
    if (!selecting || root === null) {
      return undefined;
    }
    /** The pointer whose click to swallow. */
    let swallow: number | null = null;
    const onDown = (event: globalThis.PointerEvent): void => {
      // A second finger never clicks, so it doesn't replace the first.
      if (!event.isPrimary) {
        return;
      }
      const menu = root.querySelector(".tl-data-table__select-menu");
      const target = event.target;
      const outside =
        menu?.querySelector(".tl-menu__list:popover-open") != null &&
        target instanceof Node &&
        root.contains(target) &&
        !menu.contains(target);
      swallow = outside ? event.pointerId : null;
    };
    // A press that turns into a scroll sends no click: forget it, so a later key's click isn't lost.
    const onCancel = (event: globalThis.PointerEvent): void => {
      if (event.pointerId === swallow) {
        swallow = null;
      }
    };
    const onClick = (event: globalThis.MouseEvent): void => {
      // Only a pointer's click: Enter or Space gives a click with no count.
      if (swallow !== null && event.detail > 0) {
        swallow = null;
        event.preventDefault();
        event.stopPropagation();
      }
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointercancel", onCancel, true);
    return () => {
      document.removeEventListener("pointercancel", onCancel, true);
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("click", onClick, true);
    };
  }, [selecting]);

  // Says the count after every change, the table's own included (D-254).
  const [selectionSaid, setSelectionSaid] = useState("");
  const saidCount = useRef(keptCount);
  const selectedWords = selectionWords.selected;
  const noneWords = selectionWords.noneSelected;
  useEffect(() => {
    if (saidCount.current === keptCount) {
      return;
    }
    saidCount.current = keptCount;
    setSelectionSaid(keptCount > 0 ? selectedWords(keptCount) : noneWords);
  }, [keptCount, selectedWords, noneWords]);

  // The bar: after search, on the strip's one line (D-227, D-517).
  const barShown = selectable && keptCount > 0;
  /** The actions do nothing in No results and during a reload; Clear always works (D-359). */
  const actionsOff = !showsRows || paused;
  useLastInput();
  const selectAllRef = useRef<HTMLInputElement>(null);
  const hasSearch = searchLabel !== undefined;
  /** The wide layout's strip: there with search, View or rows to select, whatever is selected (D-518). */
  const hasStrip = hasSearch || viewShown || selectable;
  /** The stacked layout's toolbar: there with search, the filter/sort button or selection (D-620). */
  const hasStackedToolbar = hasSearch || hasSheet || selectable;
  /** Whether focus is in the bar, so it isn't lost to the page when the bar goes. */
  const focusInBar = useRef(false);
  useLayoutEffect(() => {
    // Turned narrow, the select-mode bar comes a draw later (D-403): wait for it.
    if ((barShown && !(stacked && selecting)) || !focusInBar.current) {
      return;
    }
    focusInBar.current = false;
    const active = document.activeElement;
    if (active === null || active === document.body) {
      if (stacked) {
        // The table turned narrow: to the select-mode bar, which shows the same selection.
        moveFocus(barCheckRef.current ?? searchRef.current ?? listRef.current);
        return;
      }
      const all = selectAllRef.current;
      moveFocus(
        keys.length > 0 && showsRows && all !== null
          ? all
          : (searchRef.current ?? tableRef.current),
      );
    }
  });

  useEffect(() => {
    const body = bodyRef.current;
    const tip = tipRef.current;
    return body === null || tip === null ? undefined : runTip(body, tip, opens);
  }, [opens, stacked]);

  // The hidden lines speak a moment after a state shows, so screen readers notice (D-314).
  const statusText =
    view === "placeholder" || view === "paused"
      ? loadingLabel
      : view === "empty"
        ? empty.title
        : view === "results"
          ? noResultsWords.title
          : "";
  const alertText = view === "error" ? (error?.title ?? "") : "";
  useEffect(() => {
    if (statusText === "" && alertText === "") {
      return undefined;
    }
    const timer = setTimeout(
      () => setSaid({ status: statusText, alert: alertText }),
      ANNOUNCE_AFTER,
    );
    return () => {
      clearTimeout(timer);
      setSaid({ status: "", alert: "" });
    };
  }, [statusText, alertText]);

  // A ⋯ menu open when a load starts closes; Menu gives focus back to its button (D-311).
  useEffect(() => {
    if (paused) {
      for (const menu of bodyRef.current?.querySelectorAll<HTMLElement>(
        ".tl-menu__list:popover-open",
      ) ?? []) {
        // Focus first, as Menu does (D-451).
        if (menu.contains(document.activeElement)) {
          moveFocus(
            bodyRef.current?.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(menu.id)}"]`),
          );
        }
        menu.hidePopover();
      }
    }
  }, [paused]);

  // The state's message is as wide as the part of the box you can see (D-315).
  useEffect(() => {
    const scroll = scrollRef.current;
    if (scroll === null) {
      return undefined;
    }
    // What sticks to the top: the headings, or in the stacked layout each group's own (D-376).
    const head = tableRef.current?.tHead ?? null;
    const heads: HTMLElement[] =
      head === null
        ? [...scroll.querySelectorAll<HTMLElement>(".tl-data-table__group-heading")]
        : [head];
    const measure = (): void => {
      scroll.style.setProperty("--tl-data-table-box", `${scroll.clientWidth}px`);
      // Room kept above a focused row, so the stuck headings never cover it (D-333).
      const tallest = Math.max(0, ...heads.map((each) => each.offsetHeight));
      scroll.style.setProperty("--tl-data-table-head", `${tallest}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scroll);
    for (const each of heads) {
      observer.observe(each);
    }
    return () => observer.disconnect();
  }, [stacked, groupIds]);

  // The box's and each heading's width, for the resize handles' values and the pinning cap (D-366).
  const shownKeys = shownColumns.map((column) => column.key).join("\n");
  useLayoutEffect(() => {
    const scroll = scrollRef.current;
    const table = tableRef.current;
    if (scroll === null || table === null) {
      return undefined;
    }
    const measure = (): void => {
      const heads: Record<string, number> = {};
      for (const [key, heading] of headRefs.current) {
        heads[key] = Math.round(heading.getBoundingClientRect().width);
      }
      const next: Measured = {
        box: scroll.clientWidth,
        heads,
        over: scroll.scrollWidth > scroll.clientWidth + 1,
      };
      setMeasured((last) => (JSON.stringify(last) === JSON.stringify(next) ? last : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scroll);
    observer.observe(table);
    for (const heading of headRefs.current.values()) {
      observer.observe(heading);
    }
    return () => observer.disconnect();
  }, [shownKeys, stacked]);

  // After every render: keep focus in the table when its element went (D-316), and read the first
  // cells' text for ⋯ names (D-317).
  useLayoutEffect(() => {
    const rowsIn = stacked ? listRef.current : bodyRef.current;
    const fallback = stacked ? listRef.current : tableRef.current;
    const stopRow = (): HTMLElement | null | undefined =>
      rowsIn?.querySelector<HTMLElement>("[data-key][tabindex='0']");
    // The details sheet went: back to its row, or the Tab-stop row, then run what was chosen (D-377,
    // D-383).
    const back = refocus.current;
    if (back !== null && details === null) {
      refocus.current = null;
      const row =
        rowsIn?.querySelector<HTMLElement>(`[data-key="${CSS.escape(back.key)}"]`) ?? stopRow();
      moveFocus(row ?? fallback, { preventScroll: true });
      back.run?.();
    }
    const active = document.activeElement;
    if (focusInBody.current && (active === null || active === document.body)) {
      const stop = stopRow();
      moveFocus(stop ?? fallback, { preventScroll: true });
      focusInBody.current = stop !== null && stop !== undefined;
    }
    const named = (hasActions && rowActionsLabel === undefined) || (selectable && !selectLabel);
    if (!named) {
      return;
    }
    const first = columns[0];
    const next: Record<string, string> = {};
    for (const row of showsRows && first !== undefined ? rows : []) {
      const key = rowKey(row);
      if (valueOf(row, first?.key ?? "") === "") {
        const text = bodyRef.current?.querySelector(
          `:scope > tr[data-key="${CSS.escape(key)}"] .tl-data-table__text`,
        );
        next[key] = text?.textContent.trim() ?? "";
      }
    }
    const changed =
      Object.keys(next).length !== Object.keys(cellNames).length ||
      Object.entries(next).some(([key, text]) => cellNames[key] !== text);
    if (changed) {
      setCellNames(next);
    }
  });

  /** A phone pager's buttons both turned off with focus: the rows take it (D-389). */
  const stranded = useCallback((): void => {
    const list = listRef.current;
    moveFocus(list?.querySelector<HTMLElement>("[data-key][tabindex='0']") ?? list, {
      preventScroll: true,
    });
  }, []);

  const press = (column: DataTableColumn<Row>): void => {
    const next: DataTableSort =
      sorted?.key === column.key
        ? {
            key: column.key,
            direction: sorted.direction === "ascending" ? "descending" : "ascending",
          }
        : startSort(column);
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
    if (event.key === "Enter" && paused) {
      // Paused rows don't open (D-311).
      event.preventDefault();
      return;
    }
    if (event.key === " " && selectable) {
      // Space selects the row, and never scrolls the page; paused rows ignore it (D-254, D-359).
      event.preventDefault();
      const key = event.currentTarget.dataset["key"];
      if (!paused && !event.repeat && key !== undefined) {
        toggle(key);
      }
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
    moveFocus(all[to]);
  };

  const onRowClick = (event: MouseEvent<HTMLTableRowElement>, row: Row): void => {
    const onControl = event.target instanceof Element && event.target.closest(CONTROLS) !== null;
    const textSelected = window.getSelection()?.isCollapsed === false;
    const held = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
    if (opens && !onControl && !textSelected && !held) {
      open(row, event.currentTarget);
    }
  };

  // While paused, a click does nothing: not a link, not a ⋯ button, not opening the row (D-311).
  const onBodyClickCapture = (event: MouseEvent<HTMLTableSectionElement>): void => {
    if (paused) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const onBodyBlur = (event: FocusEvent<HTMLElement>): void => {
    const from = event.target;
    const to = event.relatedTarget;
    if (to instanceof Node && event.currentTarget.contains(to)) {
      return;
    }
    // An element that's being taken away can blur as it goes: that's no reason to forget.
    queueMicrotask(() => {
      if (from.isConnected) {
        focusInBody.current = false;
      }
    });
  };

  const onBodyFocus = (event: FocusEvent<HTMLElement>): void => {
    focusInBody.current = true;
    const row = (event.target as Element).closest<HTMLElement>("[data-key]");
    if (row?.dataset["key"] !== undefined) {
      setUsedKey(row.dataset["key"]);
    }
    const from = event.relatedTarget;
    if (!(from instanceof Node && event.currentTarget.contains(from))) {
      // Back from outside the rows: say how to move again (D-307).
      setHinted(true);
    }
  };

  const fixedColumns = (hasActions ? ACTIONS_WIDTH : 0) + (selectable ? SELECT_WIDTH : 0);
  const minWidth =
    shownColumns.reduce((sum, column) => sum + (widthOf(column) ?? MIN_WIDTH), 0) + fixedColumns;
  // Pinned: the checkbox column, and the first column while the two take at most 40% of the box's
  // visible width (D-366).
  const selectWidth = selectable ? SELECT_WIDTH : 0;
  const firstWide = firstKey === undefined ? undefined : measured.heads[firstKey];
  const pinFirst =
    firstWide !== undefined &&
    measured.box > 0 &&
    selectWidth + firstWide <= PIN_SHARE * measured.box;
  const pinnedWidth = selectWidth + (pinFirst ? firstWide : 0);
  /** Each pinned cell's mark: `end` on the last, which draws the line while the table scrolls. */
  const firstPin = pinFirst ? "end" : undefined;
  const selectPin = pinFirst ? "" : "end";
  /** After a resize, an empty column takes what the columns leave of the box (D-369). */
  const filler = custom ? <td className="tl-data-table__filler" aria-hidden="true" /> : null;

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

  const span = shownColumns.length + (hasActions ? 1 : 0) + (selectable ? 1 : 0) + (custom ? 1 : 0);

  /** A column's filter button, with `onFiltersChange` (D-341). */
  const filterable = (column: DataTableColumn<Row>): ReactNode => {
    const shape = onFiltersChange === undefined ? null : filterColumn(column);
    return shape === null ? null : (
      <ColumnFilter
        column={shape}
        filter={filtered[column.key]}
        onChange={(filter) => setFilter(column.key, filter)}
        text={filterWords}
        dates={dateOptions}
        register={register}
      />
    );
  };

  /** The first load's placeholder rows, hidden from screen readers (D-313). */
  const placeholders = (): ReactNode =>
    Array.from({ length: PLACEHOLDER_ROWS }, (_, at) => (
      <tr key={at} className="tl-data-table__placeholder" aria-hidden="true">
        {selectable ? (
          <td className="tl-data-table__cell" data-type="select" data-pinned={selectPin} />
        ) : null}
        {shownColumns.map((column, index) => (
          <td
            key={column.key}
            className="tl-data-table__cell"
            data-type={column.type ?? "text"}
            data-pinned={index === 0 ? firstPin : undefined}
          >
            <Skeleton
              className="tl-data-table__bar-text"
              width={`${PLACEHOLDER_WIDTHS[(at + index) % PLACEHOLDER_WIDTHS.length] ?? 60}%`}
            />
          </td>
        ))}
        {hasActions ? <td className="tl-data-table__cell" data-type="actions" /> : null}
        {filler}
      </tr>
    ));

  /** No data or the error, in one cell across every column (D-315). */
  const stateBox = (): ReactNode => {
    const failed = view === "error" && error !== undefined && error !== null;
    return (
      <div
        className="tl-data-table__state"
        data-state={failed ? "error" : view === "results" ? "results" : "empty"}
        // Stacked, it's beside the list, not in the body: its button's focus is kept here too.
        onFocus={stacked ? onBodyFocus : undefined}
        onBlur={stacked ? onBodyBlur : undefined}
      >
        {failed ? (
          <EmptyState
            icon={<Icon name="alert" />}
            title={error.title}
            actions={
              onRetry === undefined ? undefined : (
                <Button variant="outline" onClick={onRetry}>
                  {error.retryLabel}
                </Button>
              )
            }
          >
            {error.text}
          </EmptyState>
        ) : view === "results" ? (
          <EmptyState
            icon={<Icon name="search" />}
            title={noResultsWords.title}
            actions={
              <Button variant="outline" onClick={clearAll}>
                {noResultsWords.clearLabel}
              </Button>
            }
          >
            {noResultsWords.text}
          </EmptyState>
        ) : (
          <EmptyState icon={<Icon name="list" />} title={empty.title} actions={empty.action}>
            {empty.text}
          </EmptyState>
        )}
      </div>
    );
  };
  const state = (): ReactNode => (
    <tr className="tl-data-table__state-row">
      <td colSpan={span} className="tl-data-table__state-cell">
        {stateBox()}
      </td>
    </tr>
  );

  return (
    <div
      {...rest}
      ref={setRoot}
      className={withClass("tl-data-table", className)}
      data-layout={stacked ? "stacked" : undefined}
      data-strip={hasStrip && !stacked ? "" : undefined}
      data-footer={paging && showsRows && shownFooter !== "capsule" ? "" : undefined}
      data-scrolls={scrolling ? "" : undefined}
      data-density={density === "compact" ? "compact" : undefined}
      data-pin-first={pinFirst ? "" : undefined}
      data-overflows={measured.over ? "" : undefined}
    >
      {(!stacked && !hasStrip) || (stacked && !hasStackedToolbar) ? null : (
        <div className="tl-data-table__toolbar">
          <div className="tl-data-table__tools">
            {selecting ? (
              <div
                className="tl-data-table__select-slot"
                onFocus={() => {
                  focusInSelectBar.current = true;
                }}
                onBlur={(event) => {
                  const from = event.target;
                  const to = event.relatedTarget;
                  if (to instanceof Node && event.currentTarget.contains(to)) {
                    return;
                  }
                  // A control that's being taken away can blur as it goes: that's no reason to forget.
                  queueMicrotask(() => {
                    if (from.isConnected) {
                      focusInSelectBar.current = false;
                    }
                  });
                }}
              >
                <SelectModeBar
                  label={selectionWords.bar}
                  checkbox={{
                    ref: barCheckRef,
                    label: paging
                      ? selectionWords.selectPage
                      : scrolling
                        ? selectionWords.selectLoaded
                        : selectionWords.selectAll,
                    checked: allShown,
                    mixed: shownChosen.length > 0 && !allShown,
                    off: selectAllOff,
                    onToggle: toggleAll,
                  }}
                  count={
                    keptCount === 0
                      ? selectionWords.selectAllShort
                      : selectionWords.selected(keptCount)
                  }
                  actions={
                    // Only while rows are selected: with none there's nothing to act on (D-449).
                    selectionActions === undefined ||
                    selectionActions.length === 0 ||
                    keptCount === 0
                      ? null
                      : selectionActions.map((action) => ({
                          label: action.label,
                          ...(action.icon === undefined ? {} : { icon: action.icon }),
                          ...(action.tone === undefined ? {} : { tone: action.tone }),
                          onSelect: () => {
                            if (!actionsOff) {
                              action.onSelect(rows.filter((row) => chosenSet.has(rowKey(row))));
                            }
                          },
                        }))
                  }
                  actionsLabel={selectionWords.actions}
                  actionsOff={actionsOff}
                  stopLabel={selectionWords.stop}
                  onStop={stopSelecting}
                />
              </div>
            ) : hasSearch ? (
              <Input
                ref={searchRef}
                type="search"
                icon="search"
                aria-label={searchLabel}
                placeholder={searchLabel}
                className="tl-data-table__search"
                value={typedSearch.draft}
                onChange={(event) => typedSearch.change(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (event.nativeEvent.isComposing) {
                    return;
                  }
                  if (event.key === "Enter") {
                    typedSearch.commit();
                  } else if (event.key === "Escape" && typedSearch.draft !== "") {
                    // As the clear button, in every browser, and nothing else hears it (D-391).
                    event.preventDefault();
                    event.stopPropagation();
                    clearSearch();
                  }
                }}
                end={
                  typedSearch.draft === "" && !(stacked && hasSheet) ? undefined : (
                    <>
                      {typedSearch.draft === "" ? null : (
                        <InputButton
                          icon="close"
                          label={filterWords.clearSearch}
                          onClick={clearSearch}
                        />
                      )}
                      {/* The filter button last, at the very end (D-394). */}
                      {stacked && hasSheet ? sheetButton : null}
                    </>
                  )
                }
              />
            ) : stacked && hasSheet ? (
              sheetButton
            ) : null}
            {stacked && selectable && !selecting ? (
              <Button
                ref={selectButtonRef}
                variant="ghost"
                className="tl-data-table__select-button"
                // With no rows to pick, it does nothing (D-404).
                aria-disabled={showsRows ? undefined : true}
                onClick={() => {
                  if (showsRows) {
                    focusBar.current = true;
                    startSelecting();
                  }
                }}
              >
                {selectionWords.start}
              </Button>
            ) : null}
            {/* The phone's own selection comes with select mode (D-381). */}
            {selectable && !stacked ? (
              <div
                className="tl-data-table__bar-slot"
                onFocus={() => {
                  focusInBar.current = true;
                }}
                onBlur={(event) => {
                  const from = event.target;
                  const to = event.relatedTarget;
                  if (to instanceof Node && event.currentTarget.contains(to)) {
                    return;
                  }
                  // A button that's being taken away can blur as it goes: that's no reason to forget.
                  queueMicrotask(() => {
                    if (from.isConnected) {
                      focusInBar.current = false;
                    }
                  });
                }}
              >
                <SelectionBar
                  label={selectionWords.bar}
                  count={barShown ? selectionWords.selected(keptCount) : null}
                  hint={hasSearch ? null : selectionWords.noneSelected}
                  divided={hasSearch}
                  actions={(selectionActions ?? []).map((action) => ({
                    label: action.label,
                    icon: action.icon,
                    tone: action.tone,
                    run: () => action.onSelect(rows.filter((row) => chosenSet.has(rowKey(row)))),
                  }))}
                  off={actionsOff}
                  moreLabel={selectionWords.more}
                  clearLabel={selectionWords.clear}
                  onClear={() => select([])}
                />
              </div>
            ) : null}
          </div>
          {viewShown && !stacked ? (
            <ViewMenu
              columns={columns}
              hidden={hidden}
              density={density}
              text={viewWords}
              onDensity={(next) => changeSettings({ ...settings, density: next })}
              onColumn={showColumn}
              onReset={resetWidths}
            />
          ) : null}
        </div>
      )}
      {stacked && !selecting ? (
        <FilterChips
          chips={chips}
          label={filterWords.chipsLabel}
          removeLabel={filterWords.removeChip}
          onRemove={(key) => setFilter(key, undefined)}
          onEmptied={() => moveFocus(sheetButtonRef.current)}
        />
      ) : null}
      <div
        ref={scrollRef}
        className="tl-data-table__scroll"
        style={{
          // A control focused under the pinned columns scrolls clear of them (D-366).
          scrollPaddingInlineStart: `${pinnedWidth}px`,
          ...(scrolling
            ? { maxBlockSize: typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight }
            : {}),
        }}
      >
        {stacked ? (
          <>
            <StackedRows
              ref={listRef}
              label={label}
              groups={groups}
              lines={lines}
              stopKey={stopKey}
              hintId={hintId}
              hinted={hinted}
              paused={paused}
              selectable={selectable}
              selecting={selecting}
              chosen={chosenSet}
              onPick={pick}
              busy={loading}
              count={counted && groups === null ? (paging ? count : loaded) : null}
              firstIndex={firstIndex}
              wrapPrimary={lineColumns.primary?.wrap === true}
              wrapSecondary={lineColumns.secondary.some((column) => column.wrap === true)}
              onOpen={(key) => {
                setUsedKey(key);
                setDetails(key);
              }}
              onMoved={() => setHinted(false)}
              onFocus={onBodyFocus}
              onBlur={onBodyBlur}
            />
            {view === "placeholder" ? <StackedPlaceholders /> : null}
            {view === "error" || view === "empty" || view === "results" ? stateBox() : null}
          </>
        ) : (
          <table
            ref={tableRef}
            tabIndex={-1}
            className="tl-data-table__table"
            data-wrap={hasWrap ? "" : undefined}
            aria-label={label}
            aria-busy={loading ? true : undefined}
            aria-rowcount={counted ? (paging ? count : loaded) + 1 : undefined}
            style={
              custom
                ? { inlineSize: `${minWidth}px`, minInlineSize: "100%" }
                : { minInlineSize: `${minWidth}px` }
            }
          >
            <colgroup>
              {selectable ? <col style={{ inlineSize: `${SELECT_WIDTH}px` }} /> : null}
              {shownColumns.map((column) => {
                const width = widthOf(column);
                return (
                  <col
                    key={column.key}
                    style={width === undefined ? undefined : { inlineSize: `${width}px` }}
                  />
                );
              })}
              {hasActions ? <col style={{ inlineSize: `${ACTIONS_WIDTH}px` }} /> : null}
              {custom ? <col /> : null}
            </colgroup>
            <thead>
              <tr aria-rowindex={counted ? 1 : undefined}>
                {selectable ? (
                  <th
                    scope="col"
                    className="tl-data-table__heading"
                    data-type="select"
                    data-pinned={selectPin}
                  >
                    <Checkbox
                      ref={selectAllRef}
                      className="tl-data-table__check"
                      aria-label={
                        paging
                          ? selectionWords.selectPage
                          : scrolling
                            ? selectionWords.selectLoaded
                            : selectionWords.selectAll
                      }
                      checked={allShown}
                      indeterminate={shownChosen.length > 0 && !allShown}
                      aria-disabled={selectAllOff ? true : undefined}
                      onChange={() => {
                        if (!selectAllOff) {
                          toggleAll();
                        }
                      }}
                    />
                  </th>
                ) : null}
                {shownColumns.map((column, index) => {
                  const direction = sorted?.key === column.key ? sorted.direction : undefined;
                  const { key } = column;
                  return (
                    <th
                      key={key}
                      ref={(heading) => {
                        if (heading === null) {
                          headRefs.current.delete(key);
                        } else {
                          headRefs.current.set(key, heading);
                        }
                      }}
                      scope="col"
                      className="tl-data-table__heading"
                      data-type={column.type ?? "text"}
                      data-pinned={index === 0 ? firstPin : undefined}
                      aria-sort={direction}
                      // Named by the label alone: the buttons and the resize handle's width aren't
                      // part of the column's name.
                      aria-labelledby={`${labelId}-${index}`}
                    >
                      <div className="tl-data-table__head">
                        {sortable ? (
                          <button
                            type="button"
                            className="tl-data-table__sort"
                            onClick={() => press(column)}
                          >
                            <span id={`${labelId}-${index}`} className="tl-data-table__label">
                              {column.label}
                            </span>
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
                        ) : (
                          <span id={`${labelId}-${index}`} className="tl-data-table__label">
                            {column.label}
                          </span>
                        )}
                        {filterable(column)}
                      </div>
                      {resizer(column)}
                    </th>
                  );
                })}
                {hasActions ? (
                  <th scope="col" className="tl-data-table__heading" data-type="actions">
                    <span className="tl-visually-hidden">Actions</span>
                  </th>
                ) : null}
                {filler}
              </tr>
            </thead>
            <tbody
              ref={bodyRef}
              className="tl-data-table__body"
              data-paused={paused ? "" : undefined}
              onFocus={onBodyFocus}
              onBlur={onBodyBlur}
              onClickCapture={onBodyClickCapture}
            >
              {view === "placeholder" ? placeholders() : null}
              {view === "error" || view === "empty" || view === "results" ? state() : null}
              {(showsRows ? rows : []).map((row, at) => {
                const key = keys[at] ?? String(at);
                const isStop = key === stopKey;
                const tab = isStop ? 0 : -1;
                const plain = valueOf(row, columns[0]?.key ?? "");
                const rowName = plain === "" ? (cellNames[key] ?? "") : plain;
                const name = rowActionsLabel?.(row) ?? `Actions for ${rowName}`.trim();
                const isChosen = selectable && chosenSet.has(key);
                return (
                  <tr
                    key={key}
                    data-key={key}
                    aria-rowindex={counted ? firstIndex + at + 2 : undefined}
                    tabIndex={tab}
                    className="tl-data-table__row"
                    data-opens={opens ? "" : undefined}
                    aria-describedby={isStop && hinted ? hintId : undefined}
                    aria-selected={selectable ? isChosen : undefined}
                    onKeyDown={(event) => onRowKeyDown(event, row)}
                    onClick={(event) => onRowClick(event, row)}
                  >
                    {selectable ? (
                      <td
                        className="tl-data-table__cell"
                        data-type="select"
                        data-pinned={selectPin}
                      >
                        <Checkbox
                          className="tl-data-table__check"
                          aria-label={selectLabel?.(row) ?? selectionWords.selectRow(rowName)}
                          checked={isChosen}
                          tabIndex={tab}
                          aria-disabled={paused ? true : undefined}
                          onChange={() => {
                            if (!paused) {
                              toggle(key);
                            }
                          }}
                        />
                      </td>
                    ) : null}
                    {shownColumns.map((column, index) => (
                      <td
                        key={column.key}
                        className="tl-data-table__cell"
                        data-type={column.type ?? "text"}
                        data-pinned={index === 0 ? firstPin : undefined}
                        data-wrap={column.wrap ? "" : undefined}
                      >
                        <span className="tl-data-table__text">
                          {cellOf(row, column, index, tab)}
                        </span>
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
                          renderTrigger={({ popoverTarget, onKeyDown, ...props }) => (
                            <Tooltip text={name}>
                              <Button
                                {...props}
                                // Paused, it opens nothing: no click, Enter, Space, Up or Down (D-311).
                                // Other keys, such as Tab, still work.
                                popoverTarget={paused ? undefined : popoverTarget}
                                onKeyDown={paused ? undefined : onKeyDown}
                                aria-disabled={paused ? true : undefined}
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
                    {filler}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {/* After the rows, inside the box; hidden in every state but a later load (D-248). */}
        {noteShown ? (
          <EndNote
            ref={noteRef}
            shown={rows.length}
            total={loaded}
            status={moreStatus}
            text={mergeDefaults(FOOTER_TEXT, footerText)}
            onRetry={retry}
          />
        ) : null}
      </div>
      {/* Below the box, so it doesn't scroll sideways with the columns; hidden in every state (D-248). */}
      {paging && showsRows ? (
        <Pager
          look={!stacked ? "wide" : shownFooter === "capsule" ? "capsule" : "row"}
          onStranded={stranded}
          page={shownPage}
          size={size}
          sizes={pageSizes}
          total={count}
          text={mergeDefaults(FOOTER_TEXT, footerText)}
          onPage={goTo}
          onSize={resize}
        />
      ) : null}
      {/* Along the top of the box, outside it so it doesn't scroll sideways with the columns. */}
      {paused ? <div className="tl-data-table__progress" aria-hidden="true" /> : null}
      <span id={hintId} className="tl-visually-hidden">
        {rowKeysHint}
      </span>
      {/* Outside the busy table: screen readers may hold back changes inside one (D-314). */}
      <span role="status" className="tl-visually-hidden">
        {said.status}
      </span>
      <span role="alert" className="tl-visually-hidden">
        {said.alert}
      </span>
      {selectable ? (
        <span role="status" className="tl-visually-hidden">
          {selectionSaid}
        </span>
      ) : null}
      <div ref={tipRef} popover="manual" aria-hidden="true" className="tl-data-table__tip" />
      {sheetShown ? (
        <FilterSheet
          sortColumns={columns.map((column) => ({
            key: column.key,
            label: column.label,
            type: column.type ?? "text",
            dates: column.dates,
          }))}
          filterColumns={sheetFilters}
          start={{ sort: sorted, filters: onesOn(filtered) }}
          filters={onFiltersChange !== undefined}
          sortable={sortable}
          text={filterWords}
          dates={dateOptions}
          onApply={applySheet}
          onClose={closeSheet}
        />
      ) : null}
      {detailsRow === undefined ? null : (
        <DetailsSheet
          title={contentOf(detailsRow, lineColumns.primary)}
          value={contentOf(detailsRow, lineColumns.trailing)}
          fields={columns
            .filter((column) => column !== lineColumns.primary && column !== lineColumns.trailing)
            .map((column) => ({
              key: column.key,
              label: column.label,
              value: contentOf(detailsRow, column),
            }))}
          open={
            onRowOpen !== undefined
              ? { run: () => onRowOpen(detailsRow) }
              : rowHref !== undefined
                ? {
                    href: rowHref(detailsRow),
                    link: (link) => (renderLink === undefined ? <a {...link} /> : renderLink(link)),
                  }
                : null
          }
          actions={(rowActions ?? []).map((action) => ({
            label: action.label,
            icon: action.icon,
            tone: action.tone,
            run: () => action.onSelect(detailsRow),
          }))}
          paused={paused}
          text={stackedWords}
          onClose={() => closeDetails()}
          onRun={closeDetails}
        />
      )}
    </div>
  );
}
