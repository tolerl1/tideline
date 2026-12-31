// The words of the DataTable's filters and its No results state (D-343).
import type { ReactNode } from "react";
import type { DateFieldProps, DateFieldText } from "../calendar/DateField.js";
import { deviceToday, isDay, shortDate, shortDay } from "../calendar/days.js";
import { mergeDefaults } from "../merge-defaults.js";
import type { DataTableColumnDates, DataTableColumnType } from "./DataTable.js";
import type { DataTableDatePreset } from "./Filter.js";

/** The date choices an app has always named (D-351). */
type FirstDateChoices = "any" | "last7" | "last14" | "month";

/** How Custom dates' From and To read, show and count days (D-595). */
export interface DataTableDateOptions extends Pick<DateFieldProps, "today" | "weekStartsOn"> {
  /**
   * The language and order of dates, such as `"en-GB"`, for what people type, what From and To show, and
   * the month names and day order in the filter's summary. `"en-US"` unless set.
   */
  locale?: string | undefined;
}

/** The filter panels' and search's words, in English unless the app passes its own (D-343). */
export interface DataTableFilterText {
  /** The search field's clear button (D-391). */
  clearSearch: string;
  /** A filter button's and panel's name, such as "Filter Region". */
  filter: (label: string) => string;
  /** The text filter's field name, such as "Trail contains". */
  contains: (label: string) => string;
  /** The text filter's placeholder. */
  containsPlaceholder: string;
  /** A checklist's summary with more than one ticked, such as "3 selected". */
  selected: (count: number) => string;
  /** The search field over a long checklist, such as "Search region". */
  searchOptions: (label: string) => string;
  /** What a checklist says when its search matches no choice. */
  noMatches: string;
  /** The button that turns a column's filter off. */
  clearFilter: string;
  /**
   * A date filter's choices: `any` is no filter (D-351). The names added since (`last30`, `next7`,
   * `next30` and `custom`, D-526) may be left out: each falls back to English (D-532).
   */
  datePresets: Record<FirstDateChoices, string> &
    Partial<Record<Exclude<DataTableDatePreset, FirstDateChoices>, string | undefined>>;
  /** The label of Custom dates' first field (D-530). */
  dateFrom?: string | undefined;
  /** The label of Custom dates' second field. */
  dateTo?: string | undefined;
  /**
   * What an empty From or To says on a computer, and on an iPhone or iPad, whose date field is blank
   * while empty (D-541). Other devices show their own field, and not these words.
   */
  datePlaceholder?: string | undefined;
  /**
   * Any of the words of From's and To's `DateField` on a computer: its calendar's, its button's and its
   * messages (D-596).
   */
  dateField?: Partial<DateFieldText> | undefined;
  /** Custom dates' summary with both ends, such as "Dec 28 to Jan 31, 2027". Each is `YYYY-MM-DD`. */
  datesBetween?: ((from: string, to: string) => string) | undefined;
  /** Custom dates' summary with only a first day, such as "From Dec 28". */
  datesFrom?: ((from: string) => string) | undefined;
  /** Custom dates' summary with only a last day, such as "Until Jan 31, 2027". */
  datesUntil?: ((to: string) => string) | undefined;
  /** What Custom dates says when From is later than To. */
  fromAfterTo?: string | undefined;
  /** What Custom dates says on Apply when a device's own date field has a part missing (D-531). */
  dateIncomplete?: string | undefined;
  /** A number range's first field name, such as "Minimum distance". */
  min: (label: string) => string;
  /** A number range's second field name, such as "Maximum distance". */
  max: (label: string) => string;
  /** The first field's placeholder. */
  minPlaceholder: string;
  /** The second field's placeholder. */
  maxPlaceholder: string;
  /** The word between the two fields. */
  rangeTo: string;
  /** A range's summary with both ends, such as "2–8 mi". */
  between: (min: number, max: number, unit?: string) => string;
  /** A range's summary with only a minimum, such as "at least 5 mi". */
  atLeast: (min: number, unit?: string) => string;
  /** A range's summary with only a maximum, such as "up to 8 mi". */
  upTo: (max: number, unit?: string) => string;
  /** What a range field says when its text isn't a number. */
  notANumber: string;
  /** What a range says when its minimum is above its maximum. */
  minAboveMax: string;
  /** The phone's filter button and its sheet's title, with no filter on (D-393). */
  filterAndSort: string;
  /** The phone's filter button's name with filters on, such as "Filter and sort, 2 filters on". */
  filtersOn: (count: number) => string;
  /** The phone's button and sheet title when the table has no filters, only sort (D-393). */
  sortOnly: string;
  /** The phone's filter button and its sheet's title when sorting is off (D-620). */
  filterOnly?: string | undefined;
  /** The phone's filter button's name with filters on and sorting off, such as "Filter, 2 filters on". */
  filterOnlyOn?: ((count: number) => string) | undefined;
  /** A chip's text, such as "Region: North" (D-395). */
  chip: (label: string, summary: string) => string;
  /** A chip's name, such as "Remove Region: North". */
  removeChip: (chip: string) => string;
  /** The name of the group of chips. */
  chipsLabel: string;
  /** The sheet's Sort row and page (D-238). */
  sortBy: string;
  /** What the Sort row says with no sort (D-399). */
  noSort: string;
  /**
   * A sort's summary, such as "Last report, newest first". `dates` is a date column's setting, for
   * "soonest first" (D-527).
   */
  sortSummary: (
    label: string,
    ascending: boolean,
    type: DataTableColumnType,
    dates?: DataTableColumnDates,
  ) => string;
  /** The Sort page's order choices. */
  ascending: string;
  descending: string;
  /** The name of the Sort page's order choices. */
  order: string;
  /** What a filter's row says while it's off. */
  anyValue: string;
  /** The sheet's buttons (D-397). */
  back: string;
  clear: string;
  clearAll: string;
  cancel: string;
  apply: string;
}

/**
 * A number as plain decimal text, never with an exponent (`1e21` is "1000000000000000000000"), so
 * a range field reads it back as a number.
 */
export function plainNumber(value: number): string {
  const text = String(value);
  return /e/i.test(text)
    ? value.toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: 100 })
    : text;
}

/** A number with its unit after a space, or alone. */
const withUnit = (text: string, unit?: string): string =>
  unit === undefined || unit === "" ? text : `${text} ${unit}`;

/** Every word, as the table reads them: the app's own, or English (D-532). */
export type FilterWords = {
  [K in keyof Omit<DataTableFilterText, "datePresets">]-?: Exclude<
    DataTableFilterText[K],
    undefined
  >;
} & {
  datePresets: Record<"any" | DataTableDatePreset, string>;
};

/**
 * Custom dates' summaries, with each day as the locale writes it, such as "Dec 28", and its year unless
 * it's this year: the year of the app's `today`, or else the device's (D-534, D-595).
 *
 * @returns The three summaries.
 */
function dateSummaries({
  locale = "en-US",
  today,
}: DataTableDateOptions): Pick<FilterWords, "datesBetween" | "datesFrom" | "datesUntil"> {
  const name = (day: string): string => {
    const now = isDay(today) ? today : deviceToday();
    return day.slice(0, 4) === now.slice(0, 4) ? shortDay(locale, day) : shortDate(locale, day);
  };
  return {
    datesBetween: (from, to) => `${name(from)} to ${name(to)}`,
    datesFrom: (from) => `From ${name(from)}`,
    datesUntil: (to) => `Until ${name(to)}`,
  };
}

/** The filters' English words (D-343). */
export const FILTER_TEXT: FilterWords = {
  clearSearch: "Clear search",
  filter: (label) => `Filter ${label}`,
  contains: (label) => `${label} contains`,
  containsPlaceholder: "Contains…",
  selected: (count) => `${count} selected`,
  searchOptions: (label) => `Search ${label.toLowerCase()}`,
  noMatches: "No matches",
  clearFilter: "Clear filter",
  datePresets: {
    any: "Any time",
    last7: "Last 7 days",
    last14: "Last 14 days",
    month: "This month",
    last30: "Last 30 days",
    next7: "Next 7 days",
    next30: "Next 30 days",
    custom: "Custom dates",
  },
  dateFrom: "From",
  dateTo: "To",
  datePlaceholder: "Choose a date",
  dateField: {},
  ...dateSummaries({}),
  fromAfterTo: "From is after To",
  dateIncomplete: "Enter a full date",
  min: (label) => `Minimum ${label.toLowerCase()}`,
  max: (label) => `Maximum ${label.toLowerCase()}`,
  minPlaceholder: "Min",
  maxPlaceholder: "Max",
  rangeTo: "to",
  between: (min, max, unit) => withUnit(`${plainNumber(min)}–${plainNumber(max)}`, unit),
  atLeast: (min, unit) => `at least ${withUnit(plainNumber(min), unit)}`,
  upTo: (max, unit) => `up to ${withUnit(plainNumber(max), unit)}`,
  notANumber: "Enter a number",
  minAboveMax: "Min is more than max",
  filterAndSort: "Filter and sort",
  filtersOn: (count) => `Filter and sort, ${count} ${count === 1 ? "filter" : "filters"} on`,
  sortOnly: "Sort",
  filterOnly: "Filter",
  filterOnlyOn: (count) => `Filter, ${count} ${count === 1 ? "filter" : "filters"} on`,
  chip: (label, summary) => `${label}: ${summary}`,
  removeChip: (chip) => `Remove ${chip}`,
  chipsLabel: "Filters on",
  sortBy: "Sort by",
  noSort: "None",
  sortSummary: (label, ascending, type, dates) => {
    const order =
      type === "date"
        ? dates === "future"
          ? ascending
            ? "soonest first"
            : "latest first"
          : ascending
            ? "oldest first"
            : "newest first"
        : type === "number"
          ? ascending
            ? "low to high"
            : "high to low"
          : ascending
            ? "A to Z"
            : "Z to A";
    return `${label}, ${order}`;
  },
  ascending: "Ascending",
  descending: "Descending",
  order: "Order",
  anyValue: "Any",
  back: "Back",
  clear: "Clear",
  clearAll: "Clear all",
  cancel: "Cancel",
  apply: "Apply",
};

/**
 * The table's words: the app's own where it passed them, English for the rest. Date choices are
 * merged name by name, so an app that names four keeps them and gets the newer ones (D-532).
 *
 * @param own - The app's words.
 * @param dates - The app's date options, for the summaries it leaves to the table.
 * @returns Every word.
 */
export function filterWordsOf(
  own: Partial<DataTableFilterText> | undefined,
  dates: DataTableDateOptions = {},
): FilterWords {
  const { datePresets, ...rest } = own ?? {};
  return {
    ...mergeDefaults(mergeDefaults(FILTER_TEXT, dateSummaries(dates)), rest),
    datePresets: mergeDefaults(FILTER_TEXT.datePresets, datePresets),
  };
}

/** What the No results state says (D-246, D-343). */
export interface DataTableNoResults {
  /** What's missing, such as "No results". Screen readers hear it when the state shows. */
  title: string;
  /** A line on what to try. */
  text?: ReactNode;
  /** The button that clears the search and every filter. */
  clearLabel: string;
}

/** No results' English words (D-343). */
export const NO_RESULTS: DataTableNoResults = {
  title: "No results",
  text: "Try a different search, or clear the filters.",
  clearLabel: "Clear filters",
};
