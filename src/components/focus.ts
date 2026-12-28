// How tideline moves focus: with a ring for people using a keyboard, and none after a tap or click
// (D-451). Safari would show one after a tap too: it doesn't focus a tapped button, and it treats focus
// that the browser gives back by itself as the keyboard's.
import { useEffect } from "react";

/** What was used last, once something has been. */
let lastInput: "pointer" | "key" | undefined;
let watching = false;

/** Keys that do nothing alone: held for a click or another window's shortcut. */
const MODIFIERS = new Set(["Alt", "Control", "Meta", "Shift"]);

/** Starts remembering, once per page. Only effects call it, so importing tideline needs no page (D-454). */
function watch(): void {
  if (watching) {
    return;
  }
  watching = true;
  document.addEventListener(
    "pointerdown",
    () => {
      lastInput = "pointer";
    },
    { capture: true, passive: true },
  );
  document.addEventListener(
    "keydown",
    ({ key }) => {
      if (!MODIFIERS.has(key)) {
        lastInput = "key";
      }
    },
    { capture: true },
  );
}

/** Remembers whether a pointer or a key was used last: for every component that uses `moveFocus`. */
export function useLastInput(): void {
  useEffect(watch, []);
}

/** Whether a pointer was used last. Before any input, a screen that can't hover is likely being touched. */
export function pointerLast(): boolean {
  return lastInput === undefined
    ? window.matchMedia("(hover: none)").matches
    : lastInput === "pointer";
}

/** Fields people type in: browsers always show their focus, so tideline does too. */
const TYPED =
  'textarea, [contenteditable], input:not([type="button"], [type="checkbox"], [type="color"], [type="file"], [type="image"], [type="radio"], [type="range"], [type="reset"], [type="submit"])';

/**
 * Moves focus to an element: every component does it through here, never with `.focus()` (a test checks).
 * After a tap or click it asks for no ring; after a key the browser decides. A browser that doesn't know
 * the option (Safari before 18.4) ignores it.
 *
 * @param element - Where to; nothing happens without one.
 * @param options - `preventScroll`, as for `focus()`.
 */
export function moveFocus(
  element: HTMLElement | null | undefined,
  options: { preventScroll?: boolean } = {},
): void {
  if (element === null || element === undefined) {
    return;
  }
  const quiet = pointerLast() && !element.matches(TYPED);
  element.focus(quiet ? { ...options, focusVisible: false } : options);
}

/**
 * Takes the ring off a control the browser itself has just focused, if a tap or click led there.
 *
 * @param element - The focused control.
 */
export function quietFocus(element: HTMLElement): void {
  if (pointerLast() && !element.matches(TYPED) && element.matches(":focus-visible")) {
    // On an element that already has focus, `focus()` changes nothing.
    element.blur();
    moveFocus(element, { preventScroll: true });
  }
}
