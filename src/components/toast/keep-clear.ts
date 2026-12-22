// Keeps a toast clear of the data table's capsule pager (D-456, D-458, D-459).
import { useLayoutEffect, type RefObject } from "react";
import { floatingOf, onFloating, onScreenMoves } from "../floating.js";

/** The least room between the two, in pixels. */
const GAP = 8;

/** After a finger lifts, its click comes a little later: the toast must still be under it. */
const AFTER_TOUCH = 300;

/** An element's place on the screen. */
interface Place {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/** Where the bar is, without its opening animation, which moves it for a moment. */
function placeOf(bar: HTMLElement, strip: Element): Place {
  const { top, left } = strip.getBoundingClientRect();
  return {
    top: top + bar.offsetTop,
    bottom: top + bar.offsetTop + bar.offsetHeight,
    left: left + bar.offsetLeft,
    right: left + bar.offsetLeft + bar.offsetWidth,
  };
}

/**
 * How far up the bar must go to be clear of every capsule.
 *
 * @param bar - Where the bar is.
 * @param capsules - Where the capsules are.
 * @returns The distance in pixels; 0 when it's clear, or when there's no room above.
 */
export function riseOf(bar: Place, capsules: readonly Place[]): number {
  let rise = 0;
  // From the lowest up, so clearing one never puts it back on another.
  for (const capsule of capsules.toSorted((one, other) => other.bottom - one.bottom)) {
    const touches =
      bar.top - rise < capsule.bottom + GAP &&
      bar.bottom - rise > capsule.top - GAP &&
      bar.left < capsule.right + GAP &&
      bar.right > capsule.left - GAP;
    if (touches) {
      rise = bar.bottom - (capsule.top - GAP);
    }
  }
  return bar.top - rise < GAP ? 0 : rise;
}

/**
 * Moves an open toast up when a capsule would touch it: only up, at once, and never while a finger or the
 * mouse is on it. It's back in its usual place the next time it opens, since its bar is new.
 *
 * @param ref - The toast's bar; none while it's closed.
 * @param open - Whether it's showing. Another message in the open toast changes nothing here: a finger may
 * still be on it.
 */
export function useKeepClear(ref: RefObject<HTMLElement | null>, open: boolean): void {
  useLayoutEffect(() => {
    const bar = ref.current;
    const strip = bar?.parentElement;
    if (bar === null || strip === null || strip === undefined) {
      return undefined;
    }
    const stop = new AbortController();
    const { signal } = stop;
    let mouse = bar.matches(":hover") && window.matchMedia("(hover: hover)").matches;
    let pressed = false;
    let touched = false;
    let later = 0;

    const check = (): void => {
      if (mouse || pressed || touched) {
        return;
      }
      const capsules = floatingOf("capsule")
        .map((capsule) => capsule.getBoundingClientRect())
        .filter(({ height, top, bottom }) => height > 0 && bottom > 0 && top < window.innerHeight);
      const rise = capsules.length === 0 ? 0 : riseOf(placeOf(bar, strip), capsules);
      if (rise > 0) {
        const now = Number.parseFloat(bar.style.marginBlockEnd) || 0;
        bar.style.marginBlockEnd = `${now + rise}px`;
      }
    };

    const onEnter = ({ pointerType }: PointerEvent): void => {
      mouse ||= pointerType !== "touch";
    };
    const onLeave = (): void => {
      mouse = false;
      check();
    };
    // A press that slides off the toast is still a press on it.
    const onDown = ({ pointerType }: PointerEvent): void => {
      pressed = pointerType !== "touch";
    };
    const onUp = (): void => {
      if (pressed) {
        pressed = false;
        // Once the press's click has landed.
        later = window.setTimeout(check, 0);
      }
    };
    // Touch events, since a finger that scrolls the page from here sends no more pointer events.
    const onTouch = ({ target }: TouchEvent): void => {
      touched = true;
      window.clearTimeout(later);
      const onLift = ({ targetTouches }: TouchEvent): void => {
        if (targetTouches.length === 0) {
          later = window.setTimeout(() => {
            touched = false;
            check();
          }, AFTER_TOUCH);
        }
      };
      // On what was touched, which still hears it once it's off the page.
      for (const name of ["touchend", "touchcancel"] as const) {
        (target instanceof HTMLElement ? target : bar).addEventListener(name, onLift, { signal });
      }
    };
    bar.addEventListener("pointerenter", onEnter, { signal });
    bar.addEventListener("pointerleave", onLeave, { signal });
    bar.addEventListener("pointerdown", onDown, { signal });
    window.addEventListener("pointerup", onUp, { signal });
    window.addEventListener("pointercancel", onUp, { signal });
    bar.addEventListener("touchstart", onTouch, { signal, passive: true });

    // Without a capsule on the page, it listens for one, and for nothing else.
    let screen: (() => void) | undefined;
    const sizes = new ResizeObserver(check);
    const watch = (): void => {
      const any = floatingOf("capsule").length > 0;
      if (any && screen === undefined) {
        screen = onScreenMoves(check);
        // The page growing or shrinking moves a capsule at rest; the bar's own size changes its top.
        sizes.observe(document.body);
        sizes.observe(bar, { box: "border-box" });
      } else if (!any) {
        screen?.();
        screen = undefined;
        sizes.disconnect();
      }
      check();
    };
    const quiet = onFloating(watch);
    watch();
    return () => {
      stop.abort();
      window.clearTimeout(later);
      quiet();
      screen?.();
      sizes.disconnect();
    };
  }, [ref, open]);
}
