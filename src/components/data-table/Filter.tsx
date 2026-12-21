// A DataTable column's filter: its button beside the heading, and the panel it opens, with the
// text, checklist, date or number filter (D-223, D-262, D-341 to D-354). The app's server filters
// (D-219).
import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Button } from "../button/Button.js";
import { Input } from "../field/Input.js";
import { Icon } from "../icon/Icon.js";
import { Popover } from "../popover/Popover.js";
import { Checkbox } from "../selection/Checkbox.js";
import { RadioGroup } from "../selection/RadioGroup.js";
import { Tooltip } from "../tooltip/Tooltip.js";
import { plainNumber, type DataTableFilterText } from "./filter-text.js";
import { TEXT_RULES, useTyped } from "./typed.js";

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

/** A date filter's presets; the app's server works out their dates in its own time zone (D-351). */
export type DataTableDatePreset = "last7" | "last14" | "month";

/** A date column's filter: rows in a preset span of time (D-351). */
export interface DataTableDateFilter {
  preset: DataTableDatePreset;
}

/** A number column's filter: rows from `min` to `max`, either one left out for no limit (D-353). */
export interface DataTableNumberFilter {
  min?: number;
  max?: number;
}

/** One column's filter (D-345). */
export type DataTableFilter =
  | DataTableTextFilter
  | DataTableOptionsFilter
  | DataTableDateFilter
  | DataTableNumberFilter;

/** The filters that are on, by column key. A column with no key has none. */
export type DataTableFilters = Record<string, DataTableFilter>;

/** Over this many choices, a checklist gets a search field (D-223). */
const SEARCH_OVER = 6;

/** The date presets, in order (D-223, D-351). */
const PRESETS: readonly DataTableDatePreset[] = ["last7", "last14", "month"];

/** Whether a range end is set: a finite number, 0 included. */
const isSet = (end: unknown): end is number => typeof end === "number" && Number.isFinite(end);

/**
 * Whether a filter is on: text with something in it, a ticked choice, a preset, or a range with an
 * end. Anything else, `{}` included, is off and dropped (D-345).
 *
 * @returns Whether the filter narrows the rows.
 */
export function isFilterOn(filter: DataTableFilter | undefined): boolean {
  if (filter === undefined) {
    return false;
  }
  if ("contains" in filter) {
    return filter.contains !== "";
  }
  if ("values" in filter) {
    return filter.values.length > 0;
  }
  if ("preset" in filter) {
    // From the app, perhaps from an address: checked as given.
    const preset: unknown = filter.preset;
    return typeof preset === "string" && preset !== "";
  }
  return isSet(filter.min) || isSet(filter.max);
}

/** What a column's filter needs from its column. */
export interface FilterColumn {
  key: string;
  label: string;
  type: "text" | "options" | "date" | "number";
  options: DataTableOption[];
  /** A number column's unit, such as "mi". */
  unit?: string | undefined;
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

/**
 * Takes pending typing at once: `true` when it's taken. `leaving` drops a range that can't be taken,
 * as closing a popover does; otherwise it stays, with its message (D-398).
 */
export type Flush = (leaving: boolean) => boolean;

/** What a filter's panel needs: its column, filter and words, and where to report. */
interface PanelProps {
  column: FilterColumn;
  filter: DataTableFilter | undefined;
  onChange: (filter: DataTableFilter | undefined) => void;
  text: DataTableFilterText;
  /** In the phone's sheet: gets the function that takes pending typing at once. */
  flush?: RefObject<Flush | null> | undefined;
}

/** The ticked values of an options filter, if that's what it is. */
function valuesOf(filter: DataTableFilter | undefined): string[] {
  return filter !== undefined && "values" in filter ? filter.values : [];
}

/** The text of a text filter, if that's what it is. */
function containsOf(filter: DataTableFilter | undefined): string {
  return filter !== undefined && "contains" in filter ? filter.contains : "";
}

/** The preset of a date filter, as given, if that's what it is. */
function presetOf(filter: DataTableFilter | undefined): string {
  return filter !== undefined && "preset" in filter && typeof filter.preset === "string"
    ? filter.preset
    : "";
}

/** The ends of a number filter, if that's what it is. */
function rangeOf(filter: DataTableFilter | undefined): DataTableNumberFilter {
  if (filter === undefined || "contains" in filter || "values" in filter || "preset" in filter) {
    return {};
  }
  return filter;
}

/** Whether a text is a preset the table knows. */
const isPreset = (preset: string): preset is DataTableDatePreset =>
  (PRESETS as readonly string[]).includes(preset);

/**
 * A short summary of a column's filter, for its button's name: the text in quotes, the one choice,
 * or how many.
 *
 * @returns The summary, or `""` when the filter is off.
 */
export function summaryOf(
  column: FilterColumn,
  filter: DataTableFilter | undefined,
  text: DataTableFilterText,
): string {
  if (column.type === "text") {
    const contains = containsOf(filter);
    return contains === "" ? "" : `“${contains}”`;
  }
  if (column.type === "date") {
    const preset = presetOf(filter);
    return isPreset(preset) ? text.datePresets[preset] : preset;
  }
  if (column.type === "number") {
    const { min, max } = rangeOf(filter);
    if (isSet(min)) {
      return isSet(max) ? text.between(min, max, column.unit) : text.atLeast(min, column.unit);
    }
    return isSet(max) ? text.upTo(max, column.unit) : "";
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
  flush,
}: PanelProps & {
  /** Gets the function that drops pending typing. */
  drop: RefObject<(() => void) | null>;
  close: () => void;
}): ReactNode {
  const field = useRef<HTMLInputElement>(null);
  const typed = useTyped(
    containsOf(filter),
    (contains) => onChange(contains === "" ? undefined : { contains }),
    TEXT_RULES,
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
    if (flush !== undefined) {
      flush.current = () => typedRef.current.commit();
    }
    return () => {
      drop.current = null;
      if (flush !== undefined) {
        flush.current = null;
      }
    };
  }, [drop, flush]);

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

/** The date filter: a choice of presets, each reported at once; the panel stays open (D-352). */
function DatePanel({ column, filter, onChange, text }: PanelProps): ReactNode {
  const preset = presetOf(filter);
  // An unknown preset, such as from an old address, chooses nothing, so Any time can clear it.
  const chosen = preset === "" ? "any" : isPreset(preset) ? preset : undefined;
  return (
    <RadioGroup
      legend={column.label}
      legendHidden
      className="tl-data-table__presets"
      options={(["any", ...PRESETS] as const).map((value) => ({
        value,
        label: text.datePresets[value],
      }))}
      {...(chosen === undefined ? {} : { value: chosen })}
      onChange={(value) => onChange(isPreset(value) ? { preset: value } : undefined)}
    />
  );
}

/** A number range's two fields, as typed. */
interface RangeDraft {
  min: string;
  max: string;
}

/** Plain decimal text: an optional minus, digits and at most one point (D-353). */
const DECIMAL = /^-?(?:\d+\.?\d*|\.\d+)$/;

/**
 * A range field's number.
 *
 * @returns The number, `null` for an empty field, or `NaN` for text that isn't a number.
 */
function numberIn(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed === "") {
    return null;
  }
  const value = DECIMAL.test(trimmed) ? Number(trimmed) : Number.NaN;
  return Number.isFinite(value) ? value : Number.NaN;
}

/** What's wrong with a range, and which fields it marks. */
interface RangeProblem {
  message: "notANumber" | "minAboveMax";
  min: boolean;
  max: boolean;
}

/**
 * What's wrong with a range draft, if anything.
 *
 * @returns The problem, or `null` when it can be reported.
 */
function problemOf(draft: RangeDraft): RangeProblem | null {
  const min = numberIn(draft.min);
  const max = numberIn(draft.max);
  const badMin = Number.isNaN(min);
  const badMax = Number.isNaN(max);
  if (badMin || badMax) {
    return { message: "notANumber", min: badMin, max: badMax };
  }
  return min !== null && max !== null && min > max
    ? { message: "minAboveMax", min: true, max: true }
    : null;
}

/** A range's fields, as the filter says. */
function draftOf(filter: DataTableFilter | undefined): RangeDraft {
  const { min, max } = rangeOf(filter);
  return { min: isSet(min) ? plainNumber(min) : "", max: isSet(max) ? plainNumber(max) : "" };
}

/** The filter a valid draft stands for, or `undefined` for none. */
function rangeFilter(draft: RangeDraft): DataTableNumberFilter | undefined {
  const min = numberIn(draft.min);
  const max = numberIn(draft.max);
  if (min === null && max === null) {
    return undefined;
  }
  return { ...(min === null ? {} : { min }), ...(max === null ? {} : { max }) };
}

const rangeKey = (draft: RangeDraft): string => `${draft.min}\u0000${draft.max}`;

/**
 * The number filter: Min to Max, reported once typing pauses, at once on Enter (which also closes
 * the panel) and when the panel closes. A range that isn't valid says why and reports nothing; closing
 * then puts back the filter that's on (D-353).
 */
function NumberPanel({
  column,
  filter,
  onChange,
  text,
  drop,
  close,
  flush,
}: PanelProps & {
  drop: RefObject<(() => void) | null>;
  close: () => void;
}): ReactNode {
  const base = useId();
  const unitId = `${base}-unit`;
  const messageId = `${base}-message`;
  const row = useRef<HTMLDivElement>(null);
  const value = draftOf(filter);
  /** The problem found when typing last settled; it goes as soon as the text is fixed. */
  const [settled, setSettled] = useState<RangeProblem | null>(null);
  const typed = useTyped<RangeDraft>(value, (draft) => onChange(rangeFilter(draft)), {
    key: rangeKey,
    valid: (draft) => problemOf(draft) === null,
    settled: (draft) => setSettled(problemOf(draft)),
  });
  const typedRef = useRef(typed);
  const filterRef = useRef(filter);
  useEffect(() => {
    typedRef.current = typed;
    filterRef.current = filter;
  });
  // The app's own range shows its problem at once, such as a Min above the Max.
  const problem = rangeKey(typed.draft) === rangeKey(value) ? problemOf(value) : settled;

  // Closing the panel reports what's pending at once, or puts back the filter that's on.
  useEffect(() => {
    const panel = row.current?.closest(".tl-popover__panel");
    const onToggle = (event: Event): void => {
      if (event.target === panel && event instanceof ToggleEvent && event.newState === "closed") {
        if (!typedRef.current.commit()) {
          typedRef.current.reset(draftOf(filterRef.current));
          setSettled(null);
        }
      }
    };
    panel?.addEventListener("toggle", onToggle);
    return () => panel?.removeEventListener("toggle", onToggle);
  }, []);

  useEffect(() => {
    drop.current = () => {
      typedRef.current.reset({ min: "", max: "" });
      setSettled(null);
    };
    if (flush !== undefined) {
      // Applying an invalid range stays put, with its message; leaving drops the edit (D-398).
      flush.current = (leaving) => {
        if (typedRef.current.commit()) {
          return true;
        }
        if (leaving) {
          typedRef.current.reset(draftOf(filterRef.current));
          setSettled(null);
        }
        return false;
      };
    }
    return () => {
      drop.current = null;
      if (flush !== undefined) {
        flush.current = null;
      }
    };
  }, [drop, flush]);

  const field = (end: "min" | "max"): ReactNode => (
    <Input
      inputMode="decimal"
      autoComplete="off"
      aria-label={end === "min" ? text.min(column.label) : text.max(column.label)}
      placeholder={end === "min" ? text.minPlaceholder : text.maxPlaceholder}
      value={typed.draft[end]}
      aria-invalid={problem?.[end] === true ? true : undefined}
      aria-describedby={
        [column.unit === undefined ? "" : unitId, problem?.[end] === true ? messageId : ""]
          .filter(Boolean)
          .join(" ") || undefined
      }
      className="tl-data-table__number-field"
      onChange={(event) => {
        const draft = { ...typed.draft, [end]: event.currentTarget.value };
        typed.change(draft);
        if (problemOf(draft) === null) {
          setSettled(null);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) {
          event.preventDefault();
          if (typed.commit()) {
            close();
          }
        }
      }}
    />
  );

  return (
    <>
      <div ref={row} className="tl-data-table__number-range">
        {field("min")}
        <span className="tl-data-table__number-word">{text.rangeTo}</span>
        {field("max")}
        {column.unit === undefined ? null : (
          <span id={unitId} className="tl-data-table__number-word">
            {column.unit}
          </span>
        )}
      </div>
      <p id={messageId} className="tl-data-table__number-message" aria-live="polite">
        {problem === null ? null : text[problem.message]}
      </p>
    </>
  );
}

/** The checklist: each tick reports at once; a long list gets a search field (D-348). */
function ChecklistPanel({ column, filter, onChange, text }: PanelProps): ReactNode {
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
 * A filter's controls alone, for the phone's filter sheet (D-238): the same text, checklist, date
 * and number filters as the popovers. Each change goes to `onChange`; typing after a pause, or at
 * once through `flush`.
 *
 * @param props - The panel's column, filter and words, `drop` and `flush` for pending typing, and
 *   `close`, which Enter in a field calls.
 * @returns The controls.
 */
export function FilterBody(
  props: PanelProps & { drop: RefObject<(() => void) | null>; close: () => void },
): ReactNode {
  const { column } = props;
  return column.type === "text" ? (
    <TextPanel {...props} />
  ) : column.type === "number" ? (
    <NumberPanel {...props} />
  ) : column.type === "date" ? (
    <DatePanel {...props} />
  ) : (
    <ChecklistPanel {...props} />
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
  /** Drops a typed panel's pending typing, so a cleared filter's old text never comes back. */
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
          ) : column.type === "number" ? (
            <NumberPanel {...props} drop={drop} close={close} />
          ) : column.type === "date" ? (
            <DatePanel {...props} />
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
 * Whether a column gets a filter, and what it needs (D-341).
 *
 * @returns The column's filter shape, or `null` for none.
 */
export function filterColumn(column: {
  key: string;
  label: string;
  type?: string | undefined;
  unit?: string | undefined;
  filter?: boolean | undefined;
  options?: DataTableOption[] | undefined;
}): FilterColumn | null {
  if (column.filter === false) {
    return null;
  }
  const type = column.type ?? "text";
  if (type === "text" || type === "date") {
    return { key: column.key, label: column.label, type, options: [] };
  }
  if (type === "number") {
    return { key: column.key, label: column.label, type, options: [], unit: column.unit };
  }
  if (type === "options" && column.options !== undefined && column.options.length > 0) {
    return { key: column.key, label: column.label, type, options: column.options };
  }
  return null;
}
