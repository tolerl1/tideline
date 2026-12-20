// The DataTable's pager: Rows per page, and Previous · 1–10 of 60 · Next (D-230). The app's server
// does the paging: this only shows where people are and asks for another page (D-219).
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Button } from "../button/Button.js";
import { Icon } from "../icon/Icon.js";
import { Menu } from "../menu/Menu.js";

/** The pager's words, in English unless the app passes its own (D-318). */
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
}

/** The pager's English words (D-318). */
export const FOOTER_TEXT: DataTableFooterText = {
  pages: "Pages",
  rowsPerPage: "Rows per page",
  previous: "Previous",
  next: "Next",
  previousPage: "Previous page",
  nextPage: "Next page",
  range: (from, to, total) => `${from}–${to} of ${total}`,
};

/** Props for `Pager`. */
interface PagerProps {
  /** The page shown, from 1, no further than the last. */
  page: number;
  /** The rows on a page. */
  size: number;
  /** The sizes offered. */
  sizes: readonly number[];
  /** The matching rows on the server. */
  total: number;
  text: DataTableFooterText;
  /** Asks for another page. */
  onPage: (page: number) => void;
  /** Asks for another page size. */
  onSize: (size: number) => void;
}

/** Which paging button had focus last, for when it turns off. */
type Side = "previous" | "next";

/**
 * Rows per page, the range and Previous and Next.
 *
 * @param props - See `PagerProps`.
 * @returns The pager.
 */
export function Pager({ page, size, sizes, total, text, onPage, onSize }: PagerProps): ReactNode {
  const previousRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const sizeRef = useRef<HTMLButtonElement | null>(null);
  /** Kept while focus is on Previous or Next, even after it turns off and the page takes focus. */
  const focused = useRef<Side | null>(null);
  const first = page <= 1;
  const last = page * size >= total;
  const from = total === 0 ? 0 : (page - 1) * size + 1;
  const to = Math.min(page * size, total);

  // A button that turns off while focused drops focus to the page: move it on instead (D-331).
  useLayoutEffect(() => {
    const side = focused.current;
    const lost =
      (side === "previous" && first) || (side === "next" && last) ? focused.current : null;
    if (lost === null) {
      return;
    }
    const active = document.activeElement;
    const button = lost === "previous" ? previousRef.current : nextRef.current;
    if (active !== button && active !== document.body && active !== null) {
      return;
    }
    const other = lost === "previous" ? nextRef.current : previousRef.current;
    const target = other !== null && !other.disabled ? other : sizeRef.current;
    focused.current = target === other ? (lost === "previous" ? "next" : "previous") : null;
    target?.focus();
  }, [first, last]);

  const track = (side: Side) => ({
    onFocus: () => {
      focused.current = side;
    },
    // Turning off blurs with nowhere to go; only a move to something else ends the watch.
    onBlur: (event: { relatedTarget: EventTarget | null }) => {
      if (event.relatedTarget !== null) {
        focused.current = null;
      }
    },
  });

  return (
    <div role="group" aria-label={text.pages} className="tl-data-table__footer">
      <div className="tl-data-table__page-size">
        <span aria-hidden="true">{text.rowsPerPage}</span>
        <Menu
          label={text.rowsPerPage}
          items={[
            {
              type: "radio",
              label: text.rowsPerPage,
              value: String(size),
              options: sizes.map((option) => ({ value: String(option), label: String(option) })),
              onValueChange: (value) => onSize(Number(value)),
            },
          ]}
          renderTrigger={({ ref, ...props }) => (
            <Button
              {...props}
              ref={(element) => {
                ref.current = element;
                sizeRef.current = element;
              }}
              variant="outline"
              size="sm"
              iconEnd={<Icon name="chevron-down" />}
              aria-label={`${text.rowsPerPage}, ${size}`}
            >
              {size}
            </Button>
          )}
        />
      </div>
      <div className="tl-data-table__paging">
        <Button
          {...track("previous")}
          ref={previousRef}
          variant="ghost"
          size="sm"
          iconStart={<Icon name="chevron-left" className="tl-data-table__chevron" />}
          aria-label={text.previousPage}
          disabled={first}
          onClick={() => onPage(page - 1)}
        >
          {text.previous}
        </Button>
        <span className="tl-data-table__range" aria-live="polite" aria-atomic="true">
          {text.range(from, to, total)}
        </span>
        <Button
          {...track("next")}
          ref={nextRef}
          variant="ghost"
          size="sm"
          iconEnd={<Icon name="chevron-right" className="tl-data-table__chevron" />}
          aria-label={text.nextPage}
          disabled={last}
          onClick={() => onPage(page + 1)}
        >
          {text.next}
        </Button>
      </div>
    </div>
  );
}
