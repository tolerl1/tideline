// Finds a part of the page for a browser test, which must be there: a check of a missing part would
// otherwise read the page around it, and pass without proving anything.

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
