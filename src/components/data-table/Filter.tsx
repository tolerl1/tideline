// A DataTable column's filter: its button beside the heading, and the panel it opens, with the
// text, checklist, date or number filter (D-223, D-262, D-341 to D-354). The app's server filters
// (D-219).
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/Button.js";
import { DateField } from "../calendar/DateField.js";
import { Field } from "../field/Field.js";
import { Input } from "../field/Input.js";
import { Icon } from "../icon/Icon.js";
import { usePressHold } from "../press-hold.js";
import { Popover } from "../popover/Popover.js";
import { Checkbox } from "../selection/Checkbox.js";
import { RadioGroup } from "../selection/RadioGroup.js";
import { Tooltip } from "../tooltip/Tooltip.js";
import { plainNumber, type DataTableDateOptions, type FilterWords } from "./filter-text.js";
import { TEXT_RULES, useTyped } from "./typed.js";

/** One choice in an `options` column's checklist. */
export interface DataTableOption {
  /** What `filters` holds when it's ticked. */
  value: string;
  /** What the checklist shows; `value` unless set. */
  label?: string | undefined;
  /** How many rows have it, from the app's server (D-259). */
  count?: number | undefined;
}

/** A text column's filter: rows whose value contains the text. */
export interface DataTableTextFilter {
  contains: string;
}

/** An options column's filter: rows with any of these values. */
export interface DataTableOptionsFilter {
  values: string[];
}

/**
 * A date filter's presets; the app's server works out their dates in its own time zone, counting
 * today as one of the days (D-351, D-529). `custom` is a range the person chose (D-528).
 */
export type DataTableDatePreset =
  | "last7"
  | "last14"
  | "month"
  | "last30"
  | "next7"
  | "next30"
  | "custom";

/**
 * A date column's filter: rows in a preset span of time (D-351). With `preset: "custom"`, rows from
 * `from` to `to`, both days included: each is plain `YYYY-MM-DD` text with no time or time zone, and
 * one left out is no limit (D-528).
 */
export interface DataTableDateFilter {
  preset: DataTableDatePreset;
  from?: string | undefined;
  to?: string | undefined;
}

/** A number column's filter: rows from `min` to `max`, either one left out for no limit (D-353). */
export interface DataTableNumberFilter {
  min?: number | undefined;
  max?: number | undefined;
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

/** A preset that only has a name: every one but Custom dates. */
type NamedPreset = Exclude<DataTableDatePreset, "custom">;

/** The presets the table knows by name. */
const NAMED: readonly NamedPreset[] = ["last7", "last14", "month", "last30", "next7", "next30"];

/** A date column's presets, in order, by its `dates` (D-223, D-351, D-526). */
const PRESETS: Record<"past" | "future" | "unset", readonly NamedPreset[]> = {
  unset: ["last7", "last14", "month"],
  past: ["last7", "last30"],
  future: ["next7", "next30"],
};

/**
 * Whether a text is a whole, real day: `YYYY-MM-DD`, with a year from 1000 to 9999 (D-531).
 *
 * @returns Whether it's a day a filter can hold.
 */
export function isDay(text: unknown): text is string {
  if (typeof text !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(text)) {
    return false;
  }
  const at = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === text;
}

/** A custom date filter's real ends, `""` for one that's missing or isn't a day (D-533). */
function endsOf(filter: DataTableFilter | undefined): { from: string; to: string } {
  if (filter === undefined || !("preset" in filter) || filter.preset !== "custom") {
    return { from: "", to: "" };
  }
  return { from: isDay(filter.from) ? filter.from : "", to: isDay(filter.to) ? filter.to : "" };
}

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
    if (preset === "custom") {
      const { from, to } = endsOf(filter);
      return from !== "" || to !== "";
    }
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
  /** A date column's setting (D-525). */
  dates?: "past" | "future" | undefined;
}

/** Props for `ColumnFilter`. */
interface ColumnFilterProps {
  column: FilterColumn;
  /** The column's filter, if on. */
  filter: DataTableFilter | undefined;
  /** Called with the column's new filter, or `undefined` to turn it off. */
  onChange: (filter: DataTableFilter | undefined) => void;
  text: FilterWords;
  /** The app's language, today and first weekday for From and To. */
  dates?: DataTableDateOptions | undefined;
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
  text: FilterWords;
  /** The app's language, today and first weekday for From and To. */
  dates?: DataTableDateOptions | undefined;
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

/** Whether a text is a preset the table knows by name. */
const isPreset = (preset: string): preset is NamedPreset =>
  (NAMED as readonly string[]).includes(preset);

/**
 * A short summary of a column's filter, for its button's name: the text in quotes, the one choice,
 * or how many.
 *
 * @returns The summary, or `""` when the filter is off.
 */
export function summaryOf(
  column: FilterColumn,
  filter: DataTableFilter | undefined,
  text: FilterWords,
): string {
  if (column.type === "text") {
    const contains = containsOf(filter);
    return contains === "" ? "" : `“${contains}”`;
  }
  if (column.type === "date") {
    const preset = presetOf(filter);
    if (preset === "custom") {
      const { from, to } = endsOf(filter);
      if (from !== "") {
        return to === "" ? text.datesFrom(from) : text.datesBetween(from, to);
      }
      return to === "" ? "" : text.datesUntil(to);
    }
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

/** Custom dates' two fields: each a day as its field gives it, or `""`. */
interface DatesDraft {
  from: string;
  to: string;
}

/** What's wrong with custom dates, and which fields it marks. */
interface DatesProblem {
  /** `null` where the field says it itself, as `DateField` does under text that isn't a date. */
  message: "dateIncomplete" | "fromAfterTo" | null;
  from: boolean;
  to: boolean;
}

const NO_DATES: DatesDraft = { from: "", to: "" };

/** Custom dates' fields, as the filter says. */
const datesOf = (filter: DataTableFilter | undefined): DatesDraft => endsOf(filter);

const datesKey = (draft: DatesDraft): string => `${draft.from}\u0000${draft.to}`;

/**
 * Whether a date field has a part missing. Its value is empty then, as when it's emptied, and the
 * browser sends no event while an empty field is being filled in: only its own check tells (D-531).
 */
const isPartial = (field: HTMLInputElement | null): boolean =>
  field !== null && field.value === "" && field.validity.badInput;

/** Whether a field is `DateField`'s text box, as on a computer, and not the device's own field. */
const isTextBox = (field: EventTarget | null): boolean =>
  field instanceof HTMLInputElement && field.type === "text";

/** Whether a field holds something that isn't a whole date: a missing part, or text it refuses. */
const isUnread = (field: HTMLInputElement | null): boolean =>
  isTextBox(field) ? field?.validity.customError === true : isPartial(field);

/** Whether a date field's own calendar is showing, where the browser can say (`:open`). */
function hasOpenPicker(field: HTMLInputElement): boolean {
  try {
    return field.matches(":open");
  } catch {
    return false;
  }
}

/**
 * What's wrong with custom dates, if anything: a field with a part missing or a year that isn't four
 * digits, or a From after To (D-530, D-531).
 *
 * @param draft - The fields' values.
 * @param partial - Which fields have a part missing.
 * @returns The problem, or `null` when the dates can be reported.
 */
function datesProblem(
  draft: DatesDraft,
  partial: { from: boolean; to: boolean } = { from: false, to: false },
): DatesProblem | null {
  const badFrom = partial.from || (draft.from !== "" && !isDay(draft.from));
  const badTo = partial.to || (draft.to !== "" && !isDay(draft.to));
  if (badFrom || badTo) {
    return { message: "dateIncomplete", from: badFrom, to: badTo };
  }
  return draft.from !== "" && draft.to !== "" && draft.from > draft.to
    ? { message: "fromAfterTo", from: true, to: true }
    : null;
}

/** The filter valid custom dates stand for, or `undefined` with both ends empty (D-528). */
function datesFilter(draft: DatesDraft): DataTableDateFilter | undefined {
  if (draft.from === "" && draft.to === "") {
    return undefined;
  }
  return {
    preset: "custom",
    ...(draft.from === "" ? {} : { from: draft.from }),
    ...(draft.to === "" ? {} : { to: draft.to }),
  };
}

/**
 * The date filter: a choice of presets, each reported at once; the panel stays open (D-352). A
 * column that says whether its dates are past or future also has Custom dates, whose From and To are
 * `DateField`s: a computer's gives whole dates only, and a device's own may have a part missing. They're
 * reported after the typing pause, at once on Enter (which also closes the panel, or first a
 * computer's open calendar) and when the panel closes. A date that isn't whole, or a From after To,
 * reports nothing (D-526 to D-531, D-592 to D-597).
 */
function DatePanel({
  column,
  filter,
  onChange,
  text,
  dates,
  drop,
  close,
  flush,
}: PanelProps & {
  drop: RefObject<(() => void) | null>;
  close: () => void;
}): ReactNode {
  const messageId = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const fromField = useRef<HTMLInputElement>(null);
  const toField = useRef<HTMLInputElement>(null);
  /** What's wrong with a draft, with the fields as they stand now. */
  const problemNow = (draft: DatesDraft): DatesProblem | null => {
    const unread = { from: isUnread(fromField.current), to: isUnread(toField.current) };
    const problem = datesProblem(draft, unread);
    return problem?.message === "dateIncomplete" && isTextBox(fromField.current)
      ? { ...problem, message: null }
      : problem;
  };
  const presets = PRESETS[column.dates ?? "unset"];
  const hasCustom = column.dates !== undefined;
  const preset = presetOf(filter);
  const value = datesOf(filter);
  const customOn = value.from !== "" || value.to !== "";
  /** Whether Custom dates is chosen while it holds no date, which is no filter (D-530). */
  const [chosen, setChosen] = useState(customOn);
  /** Counts the times the fields start again, so half-typed parts go with what's dropped. */
  const [fresh, setFresh] = useState(0);
  const [settled, setSettled] = useState<DatesProblem | null>(null);
  const { held, hold } = usePressHold();
  /** Whether the message says something, as last drawn. */
  const saying = useRef(false);
  /** Set while Enter or Apply asks for the dates: only then does a missing part say so. */
  const asked = useRef(false);
  /** Set when this panel turned the filter off itself, so its fields stay. */
  const emptied = useRef(false);
  const startAgain = (): void => {
    setSettled(null);
    setFresh((count) => count + 1);
  };
  const typed = useTyped<DatesDraft>(
    value,
    (draft) => {
      const next = datesFilter(draft);
      emptied.current = next === undefined;
      onChange(next);
    },
    {
      key: datesKey,
      valid: (draft) => problemNow(draft) === null,
      settled: (draft) => {
        const problem = problemNow(draft);
        const quiet =
          problem?.message === null || (problem?.message === "dateIncomplete" && !asked.current);
        // One that shows already keeps its place, the app's own dates' too.
        if (!saying.current) {
          hold();
        }
        setSettled(quiet ? null : problem);
      },
      replaced: startAgain,
    },
  );
  const typedRef = useRef(typed);
  const filterRef = useRef(filter);
  useEffect(() => {
    typedRef.current = typed;
    filterRef.current = filter;
  });

  // The filter decides, whoever set it: custom dates show their fields, another choice or a clear
  // from outside hides them. Only this panel's own emptying keeps them (D-530).
  const on = isFilterOn(filter);
  useEffect(() => {
    if (customOn) {
      setChosen(true);
    } else if (on || !emptied.current) {
      setChosen(false);
    }
    emptied.current = false;
  }, [customOn, on, preset]);

  /** Takes what's typed at once, saying so if a part is missing. */
  const ask = (): boolean => {
    asked.current = true;
    const taken = typedRef.current.commit();
    asked.current = false;
    return taken;
  };
  /** Puts back the filter that's on, dropping what's typed. */
  const putBack = (): void => {
    typedRef.current.reset(datesOf(filterRef.current));
    startAgain();
  };

  // Closing the panel reports what's pending at once, or puts back the filter that's on. Custom
  // dates left empty are no choice the next time it opens.
  useEffect(() => {
    const panel = wrap.current?.closest(".tl-popover__panel");
    const onToggle = (event: Event): void => {
      if (event.target === panel && event instanceof ToggleEvent && event.newState === "closed") {
        // A computer's field takes its text on being left, which a closing panel may not have done yet.
        const left = document.activeElement;
        if (left instanceof HTMLElement && wrap.current?.contains(left) === true) {
          flushSync(() => left.blur());
        }
        const taken = typedRef.current.commit();
        if (!taken) {
          putBack();
        }
        const { from, to } = taken ? typedRef.current.draft : datesOf(filterRef.current);
        if (from === "" && to === "") {
          setChosen(false);
        }
      }
    };
    panel?.addEventListener("toggle", onToggle);
    return () => panel?.removeEventListener("toggle", onToggle);
  }, []);

  useEffect(() => {
    drop.current = () => {
      typedRef.current.reset(NO_DATES);
      setChosen(false);
      startAgain();
    };
    if (flush !== undefined) {
      // Applying dates that can't be taken stays put, with the message; leaving drops the edit (D-398).
      flush.current = (leaving) => {
        if (ask()) {
          return true;
        }
        if (leaving) {
          putBack();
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

  // The app's own dates show their problem at once, such as a From after To.
  const problem =
    settled ?? (datesKey(typed.draft) === datesKey(value) ? datesProblem(value) : null);
  useEffect(() => {
    saying.current = problem !== null && problem.message !== null;
  });
  // A preset the column doesn't list, such as from an old address, chooses nothing, so Any time can
  // clear it (D-533).
  const mode =
    customOn && hasCustom
      ? "custom"
      : on
        ? (presets as readonly string[]).includes(preset)
          ? preset
          : undefined
        : chosen && hasCustom
          ? "custom"
          : "any";

  const choose = (next: string): void => {
    // Typing that's still pending never comes back over the new choice.
    typed.reset(NO_DATES);
    startAgain();
    if (next === "custom") {
      setChosen(true);
      if (on) {
        emptied.current = true;
        onChange(undefined);
      }
      return;
    }
    setChosen(false);
    if (isPreset(next)) {
      onChange({ preset: next });
    } else if (on) {
      onChange(undefined);
    }
  };

  const field = (end: "from" | "to"): ReactNode => (
    <Field label={end === "from" ? text.dateFrom : text.dateTo}>
      <DateField
        {...dates}
        key={fresh}
        ref={end === "from" ? fromField : toField}
        max="9999-12-31"
        placeholder={text.datePlaceholder}
        text={text.dateField}
        rangeStart={typed.draft.from}
        rangeEnd={typed.draft.to}
        {...(end === "to" && typed.draft.from !== "" ? { defaultMonth: typed.draft.from } : {})}
        value={typed.draft[end]}
        aria-invalid={problem?.[end] === true ? true : undefined}
        aria-describedby={problem?.[end] === true ? messageId : undefined}
        className="tl-data-table__date-field"
        onChange={(day) => {
          const draft = { ...typed.draft, [end]: day };
          typed.change(draft);
          if (problemNow(draft) === null) {
            setSettled(null);
          }
        }}
        onBlur={() => {
          // Text that wasn't a date may have been emptied or put back, which changes no value: a date
          // that waited for it in the other field can go now (D-597).
          if (isTextBox(fromField.current)) {
            typed.again();
          }
        }}
        onKeyDown={(event) => {
          const input = event.currentTarget;
          // A text box takes the key itself first: see `onEnter`.
          if (event.key !== "Enter" || isTextBox(input)) {
            return;
          }
          if (input.form !== null) {
            // Inside an app's form, Enter would send it: there, Space opens the calendar.
            event.preventDefault();
            if (ask()) {
              close();
            }
            return;
          }
          // Enter on the field's own calendar button opens the calendar, and the page can't tell
          // that button from a part of the date: so let the browser act first, then look (D-537).
          window.setTimeout(() => {
            if (input.isConnected && !hasOpenPicker(input) && ask()) {
              close();
            }
          });
        }}
        onKeyUp={(event) => {
          if (event.key === "Enter" || event.key === "Tab" || isTextBox(event.currentTarget)) {
            return;
          }
          // The browser sends no event when a part is typed into an empty field, or when the last
          // part is cleared: look again once the typing pauses.
          if (settled?.message === "dateIncomplete") {
            setSettled(null);
          }
          typed.change({ ...typed.draft, [end]: event.currentTarget.value });
        }}
      />
    </Field>
  );

  /** Enter in a computer's text box, once the field has taken it: it says so when it closed its calendar. */
  const onEnter = (event: KeyboardEvent<HTMLDivElement>): void => {
    const input = event.target;
    const { key, ctrlKey, metaKey, altKey } = event;
    if (key !== "Enter" || ctrlKey || metaKey || altKey || event.nativeEvent.isComposing) {
      return;
    }
    if (!(input instanceof HTMLInputElement) || !isTextBox(input)) {
      return;
    }
    const closedCalendar = event.isDefaultPrevented();
    // Never an app's form around the table.
    event.preventDefault();
    // Whether its text is a date shows once React has drawn the answer.
    window.setTimeout(() => {
      if (input.isConnected && ask() && !closedCalendar) {
        close();
      }
    });
  };

  return (
    <div ref={wrap} className="tl-data-table__date-filter">
      <RadioGroup
        legend={column.label}
        legendHidden
        className="tl-data-table__presets"
        options={(["any", ...presets, ...(hasCustom ? (["custom"] as const) : [])] as const).map(
          (each) => ({ value: each, label: text.datePresets[each] }),
        )}
        {...(mode === undefined ? {} : { value: mode })}
        onChange={choose}
      />
      {mode === "custom" ? (
        <div
          role="group"
          aria-label={text.datePresets.custom}
          className="tl-data-table__dates"
          onKeyDown={onEnter}
          onClick={() => {
            // A day picked over text that wasn't a date can be the one the field already had, which
            // reports nothing, though a date may be waiting in the other field.
            if (isTextBox(fromField.current)) {
              typed.again();
            }
          }}
        >
          {field("from")}
          {field("to")}
        </div>
      ) : null}
      {hasCustom ? (
        <p
          id={messageId}
          className="tl-data-table__number-message"
          data-held={held ? "" : undefined}
          aria-live="polite"
        >
          {mode !== "custom" || problem === null || problem.message === null
            ? null
            : text[problem.message]}
        </p>
      ) : null}
    </div>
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
            <DatePanel {...props} drop={drop} close={close} />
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
  dates?: "past" | "future" | undefined;
}): FilterColumn | null {
  if (column.filter === false) {
    return null;
  }
  const type = column.type ?? "text";
  if (type === "text") {
    return { key: column.key, label: column.label, type, options: [] };
  }
  if (type === "date") {
    return { key: column.key, label: column.label, type, options: [], dates: column.dates };
  }
  if (type === "number") {
    return { key: column.key, label: column.label, type, options: [], unit: column.unit };
  }
  if (type === "options" && column.options !== undefined && column.options.length > 0) {
    return { key: column.key, label: column.label, type, options: column.options };
  }
  return null;
}
