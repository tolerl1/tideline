// Measures the room above a sheet's action buttons (D-553), for browser tests.
import { findIn } from "./find.js";

/** The top of a sheet's first row of buttons. */
export function buttonsTop(dialog: Element): number {
  const buttons = [...findIn(".tl-sheet__actions", dialog).children];
  if (buttons.length === 0) {
    throw new Error("no buttons");
  }
  return Math.min(...buttons.map((button) => button.getBoundingClientRect().top));
}

/**
 * The gap between a sheet's content and its first row of buttons.
 *
 * @param dialog - The open sheet.
 * @param above - What the gap is measured from; the box before the buttons unless set.
 * @returns The gap in pixels.
 */
export function actionsGap(dialog: Element, above?: Element): number {
  const from = above ?? findIn(".tl-sheet__actions", dialog).previousElementSibling;
  if (from === null) {
    throw new Error("nothing above the buttons");
  }
  return buttonsTop(dialog) - from.getBoundingClientRect().bottom;
}

/** The gaps between the rows of a sheet's buttons, top to bottom. */
export function rowGaps(dialog: Element): number[] {
  const boxes = [...findIn(".tl-sheet__actions", dialog).children]
    .map((button) => button.getBoundingClientRect())
    .toSorted((a, b) => a.top - b.top);
  const rows: { top: number; bottom: number }[] = [];
  for (const box of boxes) {
    const row = rows.at(-1);
    if (row !== undefined && box.top < row.bottom) {
      row.bottom = Math.max(row.bottom, box.bottom);
    } else {
      rows.push({ top: box.top, bottom: box.bottom });
    }
  }
  return rows.slice(1).map((row, index) => row.top - (rows[index]?.bottom ?? NaN));
}

/**
 * Where the fill of a sheet's buttons starts: it goes on above them, over what scrolls.
 *
 * @param foot - The buttons' row.
 * @returns Its top, in the window.
 */
export function footTop(foot: Element): number {
  const above = Number.parseFloat(getComputedStyle(foot, "::before").height);
  return foot.getBoundingClientRect().top - (Number.isNaN(above) ? 0 : above);
}

/**
 * Where the fill of a sheet's title ends: it goes on below it once the sheet is scrolled (D-611).
 *
 * @param head - The title, or a drawer's title row.
 * @returns Its bottom, in the window.
 */
export function headBottom(head: Element): number {
  const below = Number.parseFloat(getComputedStyle(head, "::after").height);
  return head.getBoundingClientRect().bottom + (Number.isNaN(below) ? 0 : below);
}

/** How tall the fill under an open sheet's title is. */
export function titleGap(dialog: Element): number {
  const head = findIn(":scope > :is(.tl-sheet__header, .tl-sheet__title)", dialog);
  return Math.round(headBottom(head) - head.getBoundingClientRect().bottom);
}

const sticks = (part: Element | null): part is Element =>
  part !== null && getComputedStyle(part).position === "sticky";

/**
 * The part of an open sheet its content shows in: between the title and the buttons, where they stick, out to
 * the sheet's own edges.
 *
 * @param dialog - The open sheet.
 * @returns The area, in the window.
 */
export function contentArea(dialog: HTMLElement): DOMRect {
  const box = dialog.getBoundingClientRect();
  const left = box.left + dialog.clientLeft;
  let top = box.top + dialog.clientTop;
  let bottom = top + dialog.clientHeight;
  const head = dialog.querySelector(":scope > :is(.tl-sheet__header, .tl-sheet__title)");
  const foot = dialog.querySelector(":scope > .tl-sheet__actions");
  if (sticks(head)) {
    top = headBottom(head);
  }
  if (sticks(foot)) {
    bottom = footTop(foot);
  }
  return new DOMRect(left, top, dialog.clientWidth, bottom - top);
}
