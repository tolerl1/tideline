// Finds a part of the page for a browser test, which must be there: a check of a missing part would
// otherwise read the page around it, and pass without proving anything.
import { expect } from "vitest";

/**
 * The first element a selector finds.
 *
 * @param selector - A CSS selector.
 * @param within - Where to look; the whole page unless set.
 * @returns The element. Throws when there's none.
 */
export function findIn(selector: string, within: ParentNode = document): HTMLElement {
  const element = within.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`no ${selector}`);
  }
  return element;
}

/**
 * Waits until focus is inside a part that's opening, such as a menu. The browser shows it first and
 * says so a moment later, and only then does focus move in: a key pressed between the two goes to the
 * button.
 *
 * @param part - Finds the part; `null` while it isn't there.
 */
export async function focusInside(part: () => Element | null): Promise<void> {
  await expect.poll(() => part()?.contains(document.activeElement) ?? false).toBe(true);
}
