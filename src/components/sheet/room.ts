// How much of an open sheet its title and buttons may cover (D-604 to D-611). They stick to its edges while
// the rest scrolls between them; in a window too short for that they let go, the title first.

import { pointerLast } from "../focus.js";

/** The least room for what scrolls, in rem: a field with its label. */
const LEAST = 6;

/** The fill kept between a title that sticks and what scrolls under it, in rem: `--space-3` (D-611). */
const GAP = 0.75;

/** The sheet's title, with a drawer's × beside it. */
const HEAD = ":scope > :is(.tl-sheet__header, .tl-sheet__title)";
const FOOT = ":scope > .tl-sheet__actions";
/** What scrolls between them. */
const CONTENT = ":scope > :is(.tl-sheet__description, .tl-sheet__body)";

const rem = (): number => Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

const heightOf = (part: Element | null): number =>
  part === null ? 0 : part.getBoundingClientRect().height;

/** The height of the buttons, with the fill above them that keeps them off the content. */
function footHeight(foot: Element | null): number {
  if (foot === null) {
    return 0;
  }
  const above = Number.parseFloat(getComputedStyle(foot, "::before").height);
  return heightOf(foot) + (Number.isNaN(above) ? 0 : above);
}

/**
 * Draws the fill under the title as tall as the sheet is scrolled, up to the whole gap: it covers nothing at
 * the top, where a description sits closer than that, and comes in with the scroll, not at once.
 */
function drawGap(sheet: HTMLElement): void {
  // Safari pulls a sheet past its top, which reads as less than 0.
  const gap = `${Math.max(0, Math.min(sheet.scrollTop, GAP * rem()))}px`;
  if (sheet.style.getPropertyValue("--tl-sheet-title-gap") !== gap) {
    sheet.style.setProperty("--tl-sheet-title-gap", gap);
  }
}

/** Decides what sticks, and tells the CSS how much of the sheet that covers. */
function measure(sheet: HTMLElement): void {
  const least = LEAST * rem();
  const height = sheet.clientHeight;
  const head = heightOf(sheet.querySelector(HEAD)) + GAP * rem();
  const foot = footHeight(sheet.querySelector(FOOT));
  const footSticks = height - foot >= least;
  const headSticks = footSticks && height - foot - head >= least;
  sheet.toggleAttribute("data-loose-title", !headSticks);
  sheet.toggleAttribute("data-loose-actions", !footSticks);
  sheet.style.setProperty("--tl-sheet-title-room", `${headSticks ? head : 0}px`);
  sheet.style.setProperty("--tl-sheet-actions-room", `${footSticks ? foot : 0}px`);
  drawGap(sheet);
}

/** Scrolls a focused control in the content clear of the title and buttons, if it isn't. */
function showFocused(sheet: HTMLElement): void {
  const focused = document.activeElement;
  if (
    focused === null ||
    // A calendar or menu open over the sheet scrolls by itself.
    focused.closest("[popover]") !== null ||
    ![...sheet.querySelectorAll(CONTENT)].some((part) => part.contains(focused))
  ) {
    return;
  }
  // A text area taller than the room stays where the browser put its cursor.
  const style = getComputedStyle(sheet);
  const room =
    sheet.clientHeight -
    Number.parseFloat(style.scrollPaddingTop) -
    Number.parseFloat(style.scrollPaddingBottom);
  if (heightOf(focused) <= room) {
    focused.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
}

/** Starts a sheet that has just opened at its top, or at the field an app starts focus in. */
export function startAtTop(sheet: HTMLElement): void {
  // Chromium brings back how far a sheet was scrolled when it last closed.
  sheet.scrollTop = 0;
  measure(sheet);
  showFocused(sheet);
  drawGap(sheet);
}

/**
 * Keeps an open sheet's title and buttons in view while there's room for them, whatever changes size: the
 * window, the text, or buttons that wrap.
 *
 * @param sheet - The open sheet.
 * @returns What stops it.
 */
export function keepRoom(sheet: HTMLElement): () => void {
  let height = sheet.clientHeight;
  const observer = new ResizeObserver(() => {
    measure(sheet);
    // A phone's keyboard can shorten the window after a tap on a field.
    if (sheet.clientHeight < height) {
      showFocused(sheet);
    }
    height = sheet.clientHeight;
  });
  // Browsers scroll to the cursor in a text area, and WebKit in any field, which can leave the rest of it
  // covered. Not after a press: what moves under a finger loses its click.
  const onFocus = (): void => {
    if (!pointerLast()) {
      showFocused(sheet);
    }
  };
  const onScroll = (): void => drawGap(sheet);
  sheet.addEventListener("focusin", onFocus);
  sheet.addEventListener("scroll", onScroll, { passive: true });
  for (const part of [sheet, ...sheet.querySelectorAll(`${HEAD}, ${FOOT}`)]) {
    observer.observe(part, { box: "border-box" });
  }
  return () => {
    observer.disconnect();
    sheet.removeEventListener("focusin", onFocus);
    sheet.removeEventListener("scroll", onScroll);
  };
}
