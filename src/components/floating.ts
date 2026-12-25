// What floats at the foot of the screen, so each part can keep clear of the others: `BottomNav`, the data
// table's capsule pager and `Toast` (D-455, D-456). They only tell each other that something came, went or
// moved; each reads places for itself. Nothing here touches the page on import (D-454).

/** A navigation bar, which covers what's behind it, or a capsule pager, which a toast keeps clear of. */
export type Floating = "bar" | "capsule";

const shown: Record<Floating, Set<HTMLElement>> = { bar: new Set(), capsule: new Set() };
const listeners = new Set<() => void>();

/** Says that something here came, went or moved by itself. */
export function floatingChanged(): void {
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Adds an element while it's on the page.
 *
 * @param kind - What it is.
 * @param element - The element.
 * @returns What takes it away again.
 */
export function addFloating(kind: Floating, element: HTMLElement): () => void {
  shown[kind].add(element);
  floatingChanged();
  return () => {
    shown[kind].delete(element);
    floatingChanged();
  };
}

/**
 * The elements on the page now. One may be hidden, with no size.
 *
 * @param kind - Which ones.
 * @returns The elements.
 */
export function floatingOf(kind: Floating): HTMLElement[] {
  return [...shown[kind]];
}

/**
 * Listens for changes.
 *
 * @param listener - Called on each.
 * @returns What stops it.
 */
export function onFloating(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Calls back when places on the screen may have changed: a scroll, in any box, or a new window size.
 *
 * @param moved - Called on each, with its event.
 * @returns What stops it.
 */
export function onScreenMoves(moved: (event: Event) => void): () => void {
  const stop = new AbortController();
  // Captured, so it hears boxes that scroll inside the page too.
  document.addEventListener("scroll", moved, {
    capture: true,
    passive: true,
    signal: stop.signal,
  });
  window.addEventListener("resize", moved, { signal: stop.signal });
  return () => stop.abort();
}
