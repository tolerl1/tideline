// The words of the DataTable's stacked layout: its group headings and its details sheet (D-376,
// D-377).

/** The stacked layout's words, in English unless the app passes its own. */
export interface DataTableStackedText {
  /** A date group's heading for today. */
  today: string;
  /** A date group's heading for yesterday. */
  yesterday: string;
  /** Any other day's heading, such as "Monday, Dec 14", with the year when it isn't this year. */
  day: (date: Date, thisYear: boolean) => string;
  /** The heading of rows with no value, or a date that can't be read. */
  other: string;
  /** The details sheet's button that opens the row, when it opens (D-373). */
  open: string;
  /** The details sheet's button that closes it. */
  close: string;
}

/** The stacked layout's English words. */
export const STACKED_TEXT: DataTableStackedText = {
  today: "Today",
  yesterday: "Yesterday",
  day: (date, thisYear) =>
    date.toLocaleDateString(undefined, {
      weekday: "long",
      month: "short",
      day: "numeric",
      ...(thisYear ? {} : { year: "numeric" }),
    }),
  other: "Other",
  open: "Open",
  close: "Close",
};
