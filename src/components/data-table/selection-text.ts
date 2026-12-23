// The words of the DataTable's selection: its checkboxes, its bar and what it announces (D-358).

/** The selection's words, in English unless the app passes its own. */
export interface DataTableSelectionText {
  /** A row's checkbox name, from the row's first column text, such as "Select Cedar Hollow". */
  selectRow: (name: string) => string;
  /** The heading's checkbox name with the pager. */
  selectPage: string;
  /** The heading's checkbox name with endless scroll. */
  selectLoaded: string;
  /** The heading's checkbox name with no footer. */
  selectAll: string;
  /** Names the bar for screen readers. */
  bar: string;
  /** The bar's count, and what's announced after a change, such as "3 selected" (D-233). */
  selected: (count: number) => string;
  /** What's announced when the selection empties, and the strip's words with no search (D-518). */
  noneSelected: string;
  /** The name and tooltip of the bar's ✕, which empties the selection. */
  clear: string;
  /** The bar's ⋯ button and its menu: the actions that don't fit on the line (D-517). */
  more: string;
  /** On phones: the button that starts select mode (D-240). */
  start: string;
  /** On phones: the bar's ✕, which ends select mode and empties the selection (D-406). */
  stop: string;
  /** On phones: the bar's menu of `selectionActions`, and its ⋯ button's name. */
  actions: string;
  /** On phones: the bar's words while nothing is selected. */
  selectAllShort: string;
}

/** The selection's English words. */
export const SELECTION_TEXT: DataTableSelectionText = {
  selectRow: (name) => `Select ${name}`.trim(),
  selectPage: "Select all on this page",
  selectLoaded: "Select all loaded rows",
  selectAll: "Select all rows",
  bar: "Selected rows",
  selected: (count) => `${count} selected`,
  noneSelected: "No rows selected",
  clear: "Clear selection",
  more: "More actions",
  start: "Select",
  stop: "Stop selecting",
  actions: "Actions",
  selectAllShort: "Select all",
};
