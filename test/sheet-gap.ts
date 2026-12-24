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
