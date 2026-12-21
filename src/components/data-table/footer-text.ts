// The words of the DataTable's footers, the pager and endless scroll's end note (D-318, D-336).

/** The footers' words, in English unless the app passes its own (D-318). */
export interface DataTableFooterText {
  /** Names the pager for screen readers. */
  pages: string;
  /** The label before the page size. */
  rowsPerPage: string;
  /** The Previous button's text. */
  previous: string;
  /** The Next button's text. */
  next: string;
  /** The Previous button's name for screen readers. */
  previousPage: string;
  /** The Next button's name for screen readers. */
  nextPage: string;
  /** Which rows show, such as "1–10 of 60". */
  range: (from: number, to: number, total: number) => string;
  /** The phone's capsule: which page shows, such as "2 of 6". */
  pageOf: (page: number, pages: number) => string;
  /** Endless scroll, while more rows are on their way. */
  loadingMore: string;
  /** Endless scroll, with more to come, such as "Showing 50 of 240". */
  loaded: (shown: number, total: number) => string;
  /** Endless scroll, at the end, such as "That's everything · Showing 240 of 240". */
  everything: (shown: number, total: number) => string;
  /** Endless scroll, when more rows couldn't load. */
  loadMoreFailed: string;
  /** The button that asks for them again. */
  tryAgain: string;
}

/** The footers' English words (D-318, D-336). */
export const FOOTER_TEXT: DataTableFooterText = {
  pages: "Pages",
  rowsPerPage: "Rows per page",
  previous: "Previous",
  next: "Next",
  previousPage: "Previous page",
  nextPage: "Next page",
  range: (from, to, total) => `${from}–${to} of ${total}`,
  pageOf: (page, pages) => `${page} of ${pages}`,
  loadingMore: "Loading more…",
  loaded: (shown, total) => `Showing ${shown} of ${total}`,
  everything: (shown, total) => `That's everything · Showing ${shown} of ${total}`,
  loadMoreFailed: "Couldn't load more rows.",
  tryAgain: "Try again",
};
