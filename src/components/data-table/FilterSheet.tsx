// The stacked layout's filter sheet (D-238, D-392 to D-400): a first page with Sort and each filter,
// each opening its own page with Back. Every page edits a draft that only Apply reports.
import { Fragment, useLayoutEffect, useReducer, useRef, useState, type ReactNode } from "react";
import { moveFocus } from "../focus.js";
import { Button } from "../button/Button.js";
import { Icon } from "../icon/Icon.js";
import { RadioGroup } from "../selection/RadioGroup.js";
import { Sheet } from "../sheet/Sheet.js";
import { Tooltip } from "../tooltip/Tooltip.js";
import type { DataTableColumnDates, DataTableColumnType, DataTableSort } from "./DataTable.js";
import {
  FilterBody,
  isFilterOn,
  summaryOf,
  type DataTableFilter,
  type DataTableFilters,
  type FilterColumn,
  type Flush,
} from "./Filter.js";
import type { DataTableDateOptions, FilterWords } from "./filter-text.js";

/** A column as Sort needs it. */
export interface SortColumn {
  key: string;
  label: string;
  type: DataTableColumnType;
  /** A date column's setting (D-525). */
  dates?: DataTableColumnDates | undefined;
}

/** What the sheet edits until Apply. */
export interface FilterDraft {
  sort: DataTableSort | null;
  filters: DataTableFilters;
}

/** Props for `FilterSheet`. */
interface FilterSheetProps {
  /** Every column, for Sort (D-399). */
  sortColumns: SortColumn[];
  /** The shown columns that filter; none for a sort-only sheet (D-393). */
  filterColumns: FilterColumn[];
  /** What's on when the sheet opens: the draft starts from it, and Apply compares with it. */
  start: FilterDraft;
  /** Whether the table has filters at all: without, the sheet is Sort alone (D-393). */
  filters: boolean;
  /** Whether the table can be sorted: without, Sort is left out of the sheet (D-620). */
  sortable: boolean;
  text: FilterWords;
  /** The app's language, today and first weekday for From and To. */
  dates?: DataTableDateOptions | undefined;
  /** Called with what changed, once, when Apply closes the sheet (D-238, D-400). */
  onApply: (changed: Partial<FilterDraft>) => void;
  /** Closes the sheet, dropping the draft: Cancel, Escape or the backdrop (D-238). */
  onClose: () => void;
}

/**
 * The sort a column starts in: newest first for dates, unless they're mostly ahead, which start
 * soonest first; otherwise low to high (D-222, D-527).
 *
 * @returns The column's first sort.
 */
export function startSort(column: {
  key: string;
  type?: DataTableColumnType | undefined;
  dates?: DataTableColumnDates | undefined;
}): DataTableSort {
  return {
    key: column.key,
    direction: column.type === "date" && column.dates !== "future" ? "descending" : "ascending",
  };
}

/** The filters that are on, in a stable form for comparing. */
function keyOf(filters: DataTableFilters): string {
  return JSON.stringify(
    Object.keys(filters)
      .filter((key) => isFilterOn(filters[key]))
      .toSorted()
      .map((key) => [key, filters[key]]),
  );
}

/**
 * The sheet. Its title stays the same on every page; a page has its own heading, which takes focus,
 * and Back (D-396). Every page's foot has Cancel and Apply (D-397).
 *
 * @param props - See `FilterSheetProps`.
 * @returns The sheet.
 */
export function FilterSheet({
  sortColumns,
  filterColumns,
  start,
  filters: hasFilters,
  sortable,
  text,
  dates,
  onApply,
  onClose,
}: FilterSheetProps): ReactNode {
  // The draft, read by Apply right after a field reports into it, so it's kept in a ref.
  const draft = useRef<FilterDraft>(start);
  /** What was on when it opened: Apply reports only what differs from it (D-400). */
  const opened = useRef(start).current;
  const [, redraw] = useReducer((count: number) => count + 1, 0);
  const change = (next: Partial<FilterDraft>): void => {
    draft.current = { ...draft.current, ...next };
    redraw();
  };
  const setFilter = (key: string, filter: DataTableFilter | undefined): void => {
    const next = { ...draft.current.filters };
    if (filter === undefined) {
      delete next[key];
    } else {
      next[key] = filter;
    }
    change({ filters: next });
  };

  /** The page shown: the first, Sort, or a filter's column key. */
  const [chosenPage, setPage] = useState<string | null>(hasFilters ? null : SORT_PAGE);
  /** Where focus goes once the page has drawn: its heading, or the row Back came to. */
  const focusTo = useRef<string | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const drop = useRef<(() => void) | null>(null);
  const flush = useRef<Flush | null>(null);
  useLayoutEffect(() => {
    const to = focusTo.current;
    focusTo.current = null;
    if (to === null) {
      return;
    }
    const panel = body.current?.closest("dialog");
    const target =
      to === HEADING
        ? panel?.querySelector<HTMLElement>(".tl-data-table__sheet-heading")
        : [...(panel?.querySelectorAll<HTMLElement>("[data-page]") ?? [])].find(
            (row) => row.dataset["page"] === to,
          );
    moveFocus(target);
  });

  const open = (to: string): void => {
    focusTo.current = HEADING;
    setPage(to);
  };
  const back = (): void => {
    flush.current?.(true);
    focusTo.current = page;
    setPage(null);
  };
  const apply = (): void => {
    if (flush.current !== null && !flush.current(false)) {
      return;
    }
    const { sort, filters } = draft.current;
    const changed: Partial<FilterDraft> = {};
    if (
      sortable &&
      sort !== null &&
      (sort.key !== opened.sort?.key || sort.direction !== opened.sort.direction)
    ) {
      changed.sort = sort;
    }
    if (keyOf(filters) !== keyOf(opened.filters)) {
      changed.filters = filters;
    }
    onApply(changed);
  };

  const sorted = sortColumns.find((column) => column.key === draft.current.sort?.key);
  const sortSummary =
    sorted === undefined || draft.current.sort === null
      ? text.noSort
      : text.sortSummary(
          sorted.label,
          draft.current.sort.direction === "ascending",
          sorted.type,
          sorted.type === "date" ? sorted.dates : undefined,
        );
  const shownColumn = filterColumns.find((column) => column.key === chosenPage);
  // A filter page whose column has gone shows the first page.
  const page =
    (sortable && chosenPage === SORT_PAGE) || shownColumn !== undefined ? chosenPage : null;
  const shownFilter =
    shownColumn === undefined ? undefined : draft.current.filters[shownColumn.key];

  /** A first-page row: its label, its draft value and a chevron, named with both. */
  const row = (to: string, label: string, value: string, on: boolean): ReactNode => (
    <button
      type="button"
      data-page={to}
      data-on={on ? "" : undefined}
      aria-label={`${label}, ${value}`}
      className="tl-data-table__sheet-row"
      onClick={() => open(to)}
    >
      <span className="tl-data-table__sheet-label">{label}</span>
      <span className="tl-data-table__sheet-value">{value}</span>
      <Icon name="chevron-right" className="tl-data-table__chevron" />
    </button>
  );

  let content: ReactNode = null;
  let foot: ReactNode = null;
  const cancel = (
    <Button variant="outline" size="lg" onClick={onClose}>
      {text.cancel}
    </Button>
  );
  const applyButton = (
    <Button variant="accent" size="lg" onClick={apply}>
      {text.apply}
    </Button>
  );
  if (page === null) {
    content = (
      <div className="tl-data-table__sheet-rows">
        {sortable ? row(SORT_PAGE, text.sortBy, sortSummary, false) : null}
        {filterColumns.map((column) => {
          const filter = draft.current.filters[column.key];
          const on = isFilterOn(filter);
          return (
            <Fragment key={column.key}>
              {row(
                column.key,
                column.label,
                on ? summaryOf(column, filter, text) : text.anyValue,
                on,
              )}
            </Fragment>
          );
        })}
      </div>
    );
    foot = (
      <>
        <Button
          variant="outline"
          size="lg"
          className="tl-data-table__sheet-clear"
          onClick={() => change({ filters: {} })}
        >
          {text.clearAll}
        </Button>
        {cancel}
        {applyButton}
      </>
    );
  } else if (page === SORT_PAGE) {
    const chosen = draft.current.sort;
    content = (
      <>
        {hasFilters ? pageHead(text.sortBy, text.back, back) : null}
        <RadioGroup
          legend={text.sortBy}
          legendHidden={hasFilters}
          className="tl-data-table__sort-choices"
          options={sortColumns.map((column) => ({ value: column.key, label: column.label }))}
          {...(sorted === undefined ? {} : { value: sorted.key })}
          onChange={(key) => {
            const column = sortColumns.find((each) => each.key === key);
            if (column !== undefined && key !== chosen?.key) {
              change({ sort: startSort(column) });
            }
          }}
        />
        <RadioGroup
          legend={text.order}
          className="tl-data-table__sort-choices"
          disabled={sorted === undefined}
          options={[
            { value: "ascending", label: text.ascending },
            { value: "descending", label: text.descending },
          ]}
          {...(sorted === undefined || chosen === null ? {} : { value: chosen.direction })}
          onChange={(direction) => {
            if (chosen !== null && (direction === "ascending" || direction === "descending")) {
              change({ sort: { key: chosen.key, direction } });
            }
          }}
        />
      </>
    );
    foot = (
      <>
        {cancel}
        {applyButton}
      </>
    );
  } else if (shownColumn !== undefined) {
    content = (
      <>
        {pageHead(shownColumn.label, text.back, back)}
        <div className="tl-data-table__filter-panel">
          <FilterBody
            key={shownColumn.key}
            column={shownColumn}
            filter={shownFilter}
            onChange={(filter) => setFilter(shownColumn.key, filter)}
            text={text}
            dates={dates}
            drop={drop}
            flush={flush}
            close={apply}
          />
        </div>
      </>
    );
    foot = (
      <>
        {isFilterOn(shownFilter) ? (
          <Button
            variant="outline"
            size="lg"
            className="tl-data-table__sheet-clear"
            onClick={() => {
              drop.current?.();
              setFilter(shownColumn.key, undefined);
              focusTo.current = HEADING;
            }}
          >
            {text.clear}
          </Button>
        ) : null}
        {cancel}
        {applyButton}
      </>
    );
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={hasFilters ? (sortable ? text.filterAndSort : text.filterOnly) : text.sortOnly}
      className="tl-data-table__filter-sheet"
      actions={foot}
    >
      <div ref={body} className="tl-data-table__sheet-page">
        {content}
      </div>
    </Sheet>
  );
}

/** The Sort page's key: column keys are the filters' pages. */
const SORT_PAGE = "\u0000sort";

/** Where focus goes when a page opens. */
const HEADING = "\u0000heading";

/**
 * A page's Back button and heading. The heading takes focus when the page opens, so a screen reader
 * hears which page it is (D-396).
 */
function pageHead(title: string, backLabel: string, onBack: () => void): ReactNode {
  return (
    <div className="tl-data-table__sheet-head">
      <Tooltip text={backLabel}>
        <Button variant="ghost" iconOnly aria-label={backLabel} onClick={onBack}>
          <Icon name="chevron-left" className="tl-data-table__chevron" />
        </Button>
      </Tooltip>
      <h3 tabIndex={-1} className="tl-data-table__sheet-heading">
        {title}
      </h3>
    </div>
  );
}
