// The DataTable's pager: Rows per page, and Previous · 1–10 of 60 · Next (D-230); on phones a slim
// row, 1–10 of 60 then ‹ › (D-389), or a floating capsule, ‹ 2 of 6 › (D-390). The app's server
// does the paging: this only shows where people are and asks for another page (D-219).
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { moveFocus } from "../focus.js";
import { Button } from "../button/Button.js";
import { Icon } from "../icon/Icon.js";
import { Menu } from "../menu/Menu.js";
import { Tooltip } from "../tooltip/Tooltip.js";
import { CapsuleDock } from "./CapsuleDock.js";
import type { DataTableFooterText } from "./footer-text.js";

/** How the pager looks: the wide pager, or a phone's row or capsule. */
export type PagerLook = "wide" | "row" | "capsule";

/** Props for `Pager`. */
interface PagerProps {
  look: PagerLook;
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
  /** Takes focus when both paging buttons turn off on a phone, which has no Rows per page. */
  onStranded: () => void;
}

/** Which paging button had focus last, for when it turns off. */
type Side = "previous" | "next";

/**
 * Rows per page, the range and Previous and Next.
 *
 * @param props - See `PagerProps`.
 * @returns The pager.
 */
export function Pager({
  look,
  page,
  size,
  sizes,
  total,
  text,
  onPage,
  onSize,
  onStranded,
}: PagerProps): ReactNode {
  const previousRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const sizeRef = useRef<HTMLButtonElement | null>(null);
  /** Kept while focus is on Previous or Next, even after it turns off and the page takes focus. */
  const focused = useRef<Side | null>(null);
  const first = page <= 1;
  const last = page * size >= total;
  const from = total === 0 ? 0 : (page - 1) * size + 1;
  const to = Math.min(page * size, total);
  const pages = Math.max(1, Math.ceil(total / size));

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
    // On phones there's no Rows per page: the rows take focus (D-389).
    const target = other !== null && !other.disabled ? other : sizeRef.current;
    focused.current = target === other ? (lost === "previous" ? "next" : "previous") : null;
    if (target === null) {
      onStranded();
    } else {
      moveFocus(target);
    }
  }, [first, last, onStranded]);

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

  if (look !== "wide") {
    // Previous and Next as round 44px icon buttons, each named and with a tooltip (D-389).
    const arrow = (side: Side): ReactNode => {
      const name = side === "previous" ? text.previousPage : text.nextPage;
      return (
        <Tooltip text={name}>
          <Button
            {...track(side)}
            ref={side === "previous" ? previousRef : nextRef}
            variant="ghost"
            iconOnly
            aria-label={name}
            disabled={side === "previous" ? first : last}
            onClick={() => onPage(side === "previous" ? page - 1 : page + 1)}
          >
            <Icon
              name={side === "previous" ? "chevron-left" : "chevron-right"}
              className="tl-data-table__chevron"
            />
          </Button>
        </Tooltip>
      );
    };
    const where = (
      <span className="tl-data-table__range" aria-live="polite" aria-atomic="true">
        {look === "row" ? text.range(from, to, total) : text.pageOf(page, pages)}
      </span>
    );
    const group =
      look === "row" ? (
        <div role="group" aria-label={text.pages} className="tl-data-table__footer" data-look="row">
          {where}
          <div className="tl-data-table__paging">
            {arrow("previous")}
            {arrow("next")}
          </div>
        </div>
      ) : (
        <div
          role="group"
          aria-label={text.pages}
          className="tl-data-table__capsule"
          data-look="capsule"
        >
          {arrow("previous")}
          {where}
          {arrow("next")}
        </div>
      );
    // The capsule floats in a dock below the rows, which keeps its place at the end (D-390).
    return look === "row" ? group : <CapsuleDock>{group}</CapsuleDock>;
  }

  return (
    <div role="group" aria-label={text.pages} className="tl-data-table__footer" data-look="wide">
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
