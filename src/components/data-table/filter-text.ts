// The words of the DataTable's filters and its No results state (D-343).
import type { ReactNode } from "react";

/** The filter panels' words, in English unless the app passes its own (D-343). */
export interface DataTableFilterText {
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
}

/** The filters' English words (D-343). */
export const FILTER_TEXT: DataTableFilterText = {
  filter: (label) => `Filter ${label}`,
  contains: (label) => `${label} contains`,
  containsPlaceholder: "Contains…",
  selected: (count) => `${count} selected`,
  searchOptions: (label) => `Search ${label.toLowerCase()}`,
  noMatches: "No matches",
  clearFilter: "Clear filter",
};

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
