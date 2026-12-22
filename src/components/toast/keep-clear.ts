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
    /** The fingers that came down on the toast, until they lift and their click has had time to land. */
    const fingers = new Set<number>();
    let clickDue = false;
    let pressTimer = 0;
    let touchTimer = 0;

    const check = (): void => {
      if (mouse || pressed || clickDue || fingers.size > 0) {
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
    // A press that slides off the toast is still a press on it. Only the main button's: a right-click's
    // menu can take its release.
    const onDown = ({ pointerType, button }: PointerEvent): void => {
      pressed = pointerType !== "touch" && button === 0;
    };
    const onUp = (): void => {
      if (pressed) {
        pressed = false;
        // Once the press's click has landed.
        window.clearTimeout(pressTimer);
        pressTimer = window.setTimeout(check, 0);
      }
    };
    // Touch events, since a finger that scrolls the page from here sends no more pointer events.
    const onLift = ({ changedTouches }: TouchEvent): void => {
      for (const { identifier } of changedTouches) {
        fingers.delete(identifier);
      }
      if (fingers.size === 0) {
        clickDue = true;
        window.clearTimeout(touchTimer);
        touchTimer = window.setTimeout(() => {
          clickDue = false;
          check();
        }, AFTER_TOUCH);
      }
    };
    const onTouch = ({ target, changedTouches, touches }: TouchEvent): void => {
      window.clearTimeout(touchTimer);
      clickDue = false;
      // A lift it never heard mustn't hold the toast for good.
      const down = new Set([...touches].map(({ identifier }) => identifier));
      for (const finger of fingers) {
        if (!down.has(finger)) {
          fingers.delete(finger);
        }
      }
      for (const { identifier } of changedTouches) {
        fingers.add(identifier);
      }
      // On what was touched, which hears its finger lift even once it's off the page. The same listener
      // on the same element is only added once.
      if (target instanceof HTMLElement || target instanceof SVGElement) {
        const part: GlobalEventHandlers = target;
        part.addEventListener("touchend", onLift, { signal });
        part.addEventListener("touchcancel", onLift, { signal });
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
      window.clearTimeout(pressTimer);
      window.clearTimeout(touchTimer);
      quiet();
      screen?.();
      sizes.disconnect();
    };
  }, [ref, open]);
}
