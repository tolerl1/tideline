// A DataTable column's filter: its button beside the heading, and the panel it opens, with the
// text or checklist filter (D-223, D-262, D-341 to D-349). The app's server filters (D-219).
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Button } from "../button/Button.js";
import { Input } from "../field/Input.js";
import { Icon } from "../icon/Icon.js";
import { Popover } from "../popover/Popover.js";
import { Checkbox } from "../selection/Checkbox.js";
import { Tooltip } from "../tooltip/Tooltip.js";
import type { DataTableFilterText } from "./filter-text.js";
import { useTyped } from "./typed.js";

/** One choice in an `options` column's checklist. */
export interface DataTableOption {
  /** What `filters` holds when it's ticked. */
  value: string;
  /** What the checklist shows; `value` unless set. */
  label?: string;
  /** How many rows have it, from the app's server (D-259). */
  count?: number;
}

/** A text column's filter: rows whose value contains the text. */
export interface DataTableTextFilter {
  contains: string;
}

/** An options column's filter: rows with any of these values. */
export interface DataTableOptionsFilter {
  values: string[];
}

/** One column's filter (D-345). */
export type DataTableFilter = DataTableTextFilter | DataTableOptionsFilter;

/** The filters that are on, by column key. A column with no key has none. */
export type DataTableFilters = Record<string, DataTableFilter>;

/** Over this many choices, a checklist gets a search field (D-223). */
const SEARCH_OVER = 6;

/** What a column's filter needs from its column. */
export interface FilterColumn {
  key: string;
  label: string;
  type: "text" | "options";
  options: DataTableOption[];
}

/** Props for `ColumnFilter`. */
interface ColumnFilterProps {
  column: FilterColumn;
  /** The column's filter, if on. */
  filter: DataTableFilter | undefined;
  /** Called with the column's new filter, or `undefined` to turn it off. */
  onChange: (filter: DataTableFilter | undefined) => void;
  text: DataTableFilterText;
  /** Takes a function that drops the panel's pending typing, for Clear filters. */
  register: (key: string, drop: (() => void) | null) => void;
}

/** The ticked values of an options filter, if that's what it is. */
function valuesOf(filter: DataTableFilter | undefined): string[] {
  return filter !== undefined && "values" in filter ? filter.values : [];
}

/** The text of a text filter, if that's what it is. */
function containsOf(filter: DataTableFilter | undefined): string {
  return filter !== undefined && "contains" in filter ? filter.contains : "";
}

/**
 * A short summary of a column's filter, for its button's name: the text in quotes, the one choice,
 * or how many.
 *
 * @returns The summary, or `""` when the filter is off.
 */
function summaryOf(
  column: FilterColumn,
  filter: DataTableFilter | undefined,
  text: DataTableFilterText,
): string {
  if (column.type === "text") {
    const contains = containsOf(filter);
    return contains === "" ? "" : `“${contains}”`;
  }
  const values = valuesOf(filter);
  if (values.length === 1) {
    const option = column.options.find((choice) => choice.value === values[0]);
    return option?.label ?? values[0] ?? "";
  }
  return values.length === 0 ? "" : text.selected(values.length);
}

/**
 * The text filter: one field, reported once typing pauses, at once on Enter (which also closes the
 * panel) and when the panel closes (D-342, D-349).
 */
function TextPanel({
  column,
  filter,
  onChange,
  text,
  drop,
  close,
}: ColumnFilterProps & {
  /** Gets the function that drops pending typing. */
  drop: RefObject<(() => void) | null>;
  close: () => void;
}): ReactNode {
  const field = useRef<HTMLInputElement>(null);
  const typed = useTyped(containsOf(filter), (contains) =>
    onChange(contains === "" ? undefined : { contains }),
  );
  const typedRef = useRef(typed);
  useEffect(() => {
    typedRef.current = typed;
  });

  // Closing the panel reports what's pending at once.
  useEffect(() => {
    const panel = field.current?.closest(".tl-popover__panel");
    const onToggle = (event: Event): void => {
      if (event.target === panel && event instanceof ToggleEvent && event.newState === "closed") {
        typedRef.current.commit();
      }
    };
    panel?.addEventListener("toggle", onToggle);
    return () => panel?.removeEventListener("toggle", onToggle);
  }, []);

  useEffect(() => {
    drop.current = () => typedRef.current.reset("");
    return () => {
      drop.current = null;
    };
  }, [drop]);

  return (
    <Input
      ref={field}
      aria-label={text.contains(column.label)}
      placeholder={text.containsPlaceholder}
      value={typed.draft}
      className="tl-data-table__filter-field"
      onChange={(event) => typed.change(event.currentTarget.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) {
          event.preventDefault();
          typed.commit();
          close();
        }
      }}
    />
  );
}

/** The checklist: each tick reports at once; a long list gets a search field (D-348). */
function ChecklistPanel({ column, filter, onChange, text }: ColumnFilterProps): ReactNode {
  const [query, setQuery] = useState("");
  const ticked = valuesOf(filter);
  const long = column.options.length > SEARCH_OVER;
  const wanted = query.trim().toLocaleLowerCase();
  const shown = column.options.filter(
    (option) =>
      !long || wanted === "" || (option.label ?? option.value).toLocaleLowerCase().includes(wanted),
  );
  const tick = (value: string, on: boolean): void => {
    const next = column.options
      .map((option) => option.value)
      .filter((each) => (each === value ? on : ticked.includes(each)));
    onChange(next.length === 0 ? undefined : { values: next });
  };
  return (
    <>
      {long ? (
        <Input
          type="text"
          icon="search"
          aria-label={text.searchOptions(column.label)}
          placeholder={text.searchOptions(column.label)}
          value={query}
          className="tl-data-table__filter-field"
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
      ) : null}
      <div className="tl-data-table__checklist">
        {shown.map((option) => (
          <Checkbox
            key={option.value}
            className="tl-data-table__choice"
            checked={ticked.includes(option.value)}
            onChange={(event) => tick(option.value, event.currentTarget.checked)}
            label={
              <span className="tl-data-table__choice-label">
                <span className="tl-data-table__choice-text">{option.label ?? option.value}</span>
                {/* A space, so the count isn't run into the name: "Open 12". */}
                {option.count === undefined ? null : " "}
                {option.count === undefined ? null : (
                  <span className="tl-data-table__choice-count">{option.count}</span>
                )}
              </span>
            }
          />
        ))}
        {shown.length === 0 ? <p className="tl-data-table__no-matches">{text.noMatches}</p> : null}
      </div>
    </>
  );
}

/**
 * A column's filter button and its panel. The button stays enabled while the rows reload, so an
 * open panel stays open (D-294).
 *
 * @param props - See `ColumnFilterProps`.
 * @returns The button and panel.
 */
export function ColumnFilter(props: ColumnFilterProps): ReactNode {
  const { column, filter, onChange, text, register } = props;
  const summary = summaryOf(column, filter, text);
  const on = summary !== "";
  const name = on ? `${text.filter(column.label)}, ${summary}` : text.filter(column.label);
  const count = column.type === "options" && on ? valuesOf(filter).length : 0;
  /** Drops the text panel's pending typing, so a cleared filter's old text never comes back. */
  const drop = useRef<(() => void) | null>(null);
  useEffect(() => {
    register(column.key, () => drop.current?.());
    return () => register(column.key, null);
  }, [register, column.key]);
  return (
    <Popover
      label={text.filter(column.label)}
      className="tl-data-table__filter-popover"
      renderTrigger={(trigger) => (
        <Tooltip text={name}>
          {count > 0 ? (
            <Button
              {...trigger}
              variant="ghost"
              size="sm"
              aria-label={name}
              className="tl-data-table__filter"
              data-on=""
            >
              <Icon name="filter" />
              <span className="tl-data-table__filter-count" aria-hidden="true">
                {count}
              </span>
            </Button>
          ) : (
            <Button
              {...trigger}
              variant="ghost"
              size="sm"
              iconOnly
              aria-label={name}
              className="tl-data-table__filter"
              data-on={on ? "" : undefined}
            >
              <Icon name="filter" />
              {on ? <span className="tl-data-table__filter-dot" /> : null}
            </Button>
          )}
        </Tooltip>
      )}
    >
      {(close) => (
        <div className="tl-data-table__filter-panel">
          {column.type === "text" ? (
            <TextPanel {...props} drop={drop} close={close} />
          ) : (
            <ChecklistPanel {...props} />
          )}
          {on ? (
            <div className="tl-data-table__filter-foot">
              <Button
                variant="ghost"
                size="sm"
                className="tl-data-table__clear-filter"
                onClick={() => {
                  drop.current?.();
                  onChange(undefined);
                  close();
                }}
              >
                {text.clearFilter}
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </Popover>
  );
}

/**
 * Whether a column gets a filter, and what it needs (D-341). `date` and `number` columns get theirs
 * in F14c2.
 *
 * @returns The column's filter shape, or `null` for none.
 */
export function filterColumn(column: {
  key: string;
  label: string;
  type?: string | undefined;
  filter?: boolean | undefined;
  options?: DataTableOption[] | undefined;
}): FilterColumn | null {
  if (column.filter === false) {
    return null;
  }
  const type = column.type ?? "text";
  if (type === "text") {
    return { key: column.key, label: column.label, type, options: [] };
  }
  if (type === "options" && column.options !== undefined && column.options.length > 0) {
    return { key: column.key, label: column.label, type, options: column.options };
  }
  return null;
}
