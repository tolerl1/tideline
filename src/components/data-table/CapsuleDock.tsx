// The capsule pager's dock: it sticks 12px above the foot of whatever scrolls around the table, or above a
// `BottomNav` or a safe area, such as a home indicator's, that covers that foot (D-390, D-455, D-485).
import { useLayoutEffect, useRef, type ReactNode } from "react";
import {
  addFloating,
  floatingChanged,
  floatingOf,
  onFloating,
  onScreenMoves,
} from "../floating.js";

/** Further up the screen than any safe area at its foot reaches, in pixels. */
const FAR = 200;

/** The box a sticky element inside this one sticks to, or `null` for the window. */
function scrollBoxOf(element: HTMLElement): HTMLElement | null {
  for (let box = element.parentElement; box !== null; box = box.parentElement) {
    if (box === document.body || box === document.documentElement) {
      return null;
    }
    if (!/^(visible|clip)$/.test(getComputedStyle(box).overflowY)) {
      return box;
    }
  }
  return null;
}

/** Where the foot of what scrolls is: inside the box's border, and above a scroll bar along it. */
function footOf(box: HTMLElement): number {
  return box.getBoundingClientRect().top + box.clientTop + box.clientHeight;
}

/**
 * How much of the foot the capsule sticks to is in the safe area at the screen's foot, in CSS, since only
 * CSS knows how tall that area is.
 */
function safeArea(box: HTMLElement | null): string {
  const all = "env(safe-area-inset-bottom, 0px)";
  if (box === null) {
    return all;
  }
  // How far the box ends above the screen's foot.
  const above = Math.min(FAR, Math.max(0, document.documentElement.clientHeight - footOf(box)));
  return `max(0px, ${all} - ${above}px)`;
}

/** How much of the foot the capsule sticks to is behind a navigation bar, in pixels. */
function coveredBy(bar: HTMLElement, box: HTMLElement | null): number {
  const { top, height } = bar.getBoundingClientRect();
  if (height === 0) {
    // Hidden, as on a wide screen.
    return 0;
  }
  if (box === null) {
    // The bar is at the window's own foot.
    return height;
  }
  return Math.max(0, footOf(box) - top);
}

/**
 * Holds the capsule in place, clear of a navigation bar and the safe area.
 *
 * @param props - The capsule.
 * @returns The dock.
 */
export function CapsuleDock({ children }: { children: ReactNode }): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  // Before the first paint, so the capsule never shows behind the bar.
  useLayoutEffect(() => {
    const dock = ref.current;
    const capsule = dock?.firstElementChild;
    if (dock === null || !(capsule instanceof HTMLElement)) {
      return undefined;
    }
    let lift = "";
    const watched = new Set<HTMLElement>();
    const watch = (element: HTMLElement): void => {
      if (!watched.has(element)) {
        watched.add(element);
        // Its padding too: a phone's safe area is in the bar's.
        sizes.observe(element, { box: "border-box" });
      }
    };
    const measure = (): void => {
      const bars = floatingOf("bar");
      const box = scrollBoxOf(dock);
      const covered = Math.max(0, ...bars.map((bar) => coveredBy(bar, box)));
      // The larger one: a bar's height has the safe area in it.
      const next = `max(${covered}px, ${safeArea(box)})`;
      if (next !== lift) {
        lift = next;
        dock.style.setProperty("--tl-capsule-lift", lift);
        floatingChanged();
      }
      // The bar's size can change by itself, with its labels or the screen's width.
      bars.forEach(watch);
      // A page that grows or shrinks moves a box on it.
      if (box !== null) {
        watch(document.body);
      }
    };
    const sizes = new ResizeObserver(measure);
    measure();
    const stops = [onFloating(measure), onScreenMoves(measure), addFloating("capsule", capsule)];
    return () => {
      sizes.disconnect();
      for (const stop of stops) {
        stop();
      }
    };
  }, []);
  return (
    <div ref={ref} className="tl-data-table__dock">
      {children}
    </div>
  );
}
