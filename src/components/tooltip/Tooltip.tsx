import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  type ComponentPropsWithRef,
  type ReactElement,
  type ReactNode,
} from "react";
import { withClass } from "../class-name.js";

/** The side of its element a tooltip sits on. `start` is the left in left-to-right text. */
export type TooltipPlacement = "top" | "bottom" | "start" | "end";

/** Props for `Tooltip`. Every native `<span>` prop is accepted too. */
export interface TooltipProps extends Omit<ComponentPropsWithRef<"span">, "children"> {
  /**
   * The tooltip's plain text, kept short. The same text as the element's `aria-label` isn't read
   * out twice; any other text becomes the element's description. A name from `aria-labelledby`
   * isn't compared, so don't repeat it. Empty text shows no tooltip.
   */
  text: string;
  /**
   * The side it opens on. Where it doesn't fit, it takes the opposite side, and `start` and `end`
   * then try above and below.
   */
  placement?: TooltipPlacement;
  /**
   * The one element it's for, such as a `Button`. It must pass `aria-describedby` on to its native
   * element, and an icon-only one still needs its own `aria-label`.
   */
  children: ReactElement<{ "aria-label"?: string; "aria-describedby"?: string }>;
}

/** How long the pointer rests on the element before the tooltip shows, in milliseconds. */
const HOVER_DELAY = 500;
/** Moving focus can scroll the element into view just after the tooltip shows, in milliseconds. */
const FOCUS_SCROLL = 100;
/** The space to the element and to the screen's edge, in px, as in tooltip.css. */
const GAP = 4;
const EDGE = 8;

/** Keeps a length of `size` between two edges `inset` px inside the screen. */
function clamp(at: number, size: number, screen: number, inset: number): number {
  return Math.max(inset, Math.min(at, screen - inset - size));
}

/**
 * Places an open tooltip beside its element, for browsers without anchor positioning.
 *
 * @param anchor - The box around the element.
 * @param tip - The open tooltip.
 */
function placeBeside(anchor: Element, tip: HTMLElement): void {
  const box = anchor.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = tip;
  const { clientWidth, clientHeight } = document.documentElement;
  const x = clamp(box.left + (box.width - width) / 2, width, clientWidth, EDGE);
  const y = clamp(box.top + (box.height - height) / 2, height, clientHeight, EDGE);
  const above = { left: x, top: box.top - GAP - height };
  const below = { left: x, top: box.bottom + GAP };
  const left = { left: box.left - GAP - width, top: y };
  const right = { left: box.right + GAP, top: y };
  const [start, end] = getComputedStyle(anchor).direction === "rtl" ? [right, left] : [left, right];
  const orders: Record<string, (typeof above)[]> = {
    bottom: [below, above],
    start: [start, end, above, below],
    end: [end, start, above, below],
  };
  const order = orders[tip.dataset["placement"] ?? ""] ?? [above, below];
  const spot =
    order.find(
      (side) =>
        side.left >= GAP &&
        side.left + width <= clientWidth - GAP &&
        side.top >= GAP &&
        side.top + height <= clientHeight - GAP,
    ) ?? above;
  tip.style.left = `${spot.left}px`;
  tip.style.top = `${clamp(spot.top, height, clientHeight, GAP)}px`;
}

/**
 * Shows and hides a tooltip as the pointer, focus and keys ask for it.
 *
 * @param anchor - The box around the element, which the tooltip is inside of too.
 * @param tip - The tooltip.
 * @returns What stops it.
 */
function run(anchor: HTMLElement, tip: HTMLElement): () => void {
  const stop = new AbortController();
  const { signal } = stop;
  const anchored = CSS.supports("anchor-scope: --tl-tooltip");
  let hovered = false;
  let focused = false;
  let timer = 0;
  let shownAt = 0;
  // Text fields count as keyboard focus even when tapped, so remember what was used last. Before
  // any input, a screen that can't hover is most likely being touched.
  let pointerLast = window.matchMedia("(hover: none)").matches;

  const isOpen = (): boolean => tip.matches(":popover-open");
  const isBlocked = (): boolean =>
    anchor.querySelector(':scope > :is(:disabled, [aria-expanded="true"])') !== null;

  const show = (again = true): void => {
    if (isOpen() || isBlocked()) {
      return;
    }
    try {
      tip.showPopover();
    } catch (error) {
      // A popover that's closing gives focus back before it has finished, and until then the
      // browser refuses to open another: try once more when it's done, if still wanted.
      if (!again || !(error instanceof DOMException && error.name === "InvalidStateError")) {
        throw error;
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (hovered || focused) {
          show(false);
        }
      });
      return;
    }
    shownAt = performance.now();
    if (!anchored) {
      placeBeside(anchor, tip);
    }
  };
  /** Hides it until the next hover or focus. */
  const dismiss = (): void => {
    window.clearTimeout(timer);
    hovered = false;
    focused = false;
    tip.hidePopover();
  };
  const hideIfUnused = (): void => {
    if (!hovered && !focused) {
      dismiss();
    }
  };
  const onPress = (event: Event): void => {
    if (!(event.target instanceof Node && tip.contains(event.target))) {
      dismiss();
    }
  };

  const onEnter = (event: PointerEvent): void => {
    if (event.pointerType !== "touch") {
      hovered = true;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => show(), HOVER_DELAY);
    }
  };
  const onLeave = (): void => {
    hovered = false;
    window.clearTimeout(timer);
    hideIfUnused();
  };
  const onFocus = ({ target }: FocusEvent): void => {
    if (!pointerLast && target instanceof Element && target.matches(":focus-visible")) {
      focused = true;
      show();
    }
  };
  const onBlur = (): void => {
    focused = false;
    hideIfUnused();
  };
  const onAnyPointer = (): void => {
    pointerLast = true;
  };
  const onAnyKey = (event: KeyboardEvent): void => {
    pointerLast = false;
    if (event.key === "Escape" && !event.isComposing && isOpen()) {
      // This press is for the tooltip only, not the sheet or menu it may be in.
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    }
  };
  const onScroll = (): void => {
    if (isOpen() && performance.now() - shownAt < FOCUS_SCROLL) {
      placeBeside(anchor, tip);
    } else if (isOpen()) {
      dismiss();
    }
  };

  anchor.addEventListener("pointerenter", onEnter, { signal });
  anchor.addEventListener("pointerleave", onLeave, { signal });
  anchor.addEventListener("pointerdown", onPress, { signal });
  anchor.addEventListener("click", onPress, { signal });
  anchor.addEventListener("focusin", onFocus, { signal });
  anchor.addEventListener("focusout", onBlur, { signal });
  document.addEventListener("pointerdown", onAnyPointer, { signal, capture: true });
  document.addEventListener("keydown", onAnyKey, { signal, capture: true });
  if (!anchored) {
    // Captured, so it hears boxes that scroll inside the page too.
    document.addEventListener("scroll", onScroll, { signal, capture: true });
    window.addEventListener("resize", dismiss, { signal });
  }

  // The element can be disabled, or open its menu, while the tooltip shows.
  const changes = new MutationObserver(() => {
    if (isBlocked()) {
      dismiss();
    } else if (focused) {
      // A closing menu gives focus back just before it says it's closed.
      show();
    }
  });
  changes.observe(anchor, { subtree: true, attributeFilter: ["disabled", "aria-expanded"] });

  return () => {
    stop.abort();
    changes.disconnect();
    window.clearTimeout(timer);
  };
}

/**
 * A short text label beside an element, shown while the pointer rests on it or it has keyboard
 * focus. It never shows on touch, so it only repeats or adds to what's already there.
 *
 * @param props - See `TooltipProps`.
 * @returns The element and its tooltip.
 */
export function Tooltip({
  text,
  placement = "top",
  className,
  children,
  ...rest
}: TooltipProps): ReactNode {
  const id = useId();
  const tipRef = useRef<HTMLSpanElement>(null);
  const shown = text.trim() !== "";
  const repeats = children.props["aria-label"]?.trim() === text.trim();

  useEffect(() => {
    const tip = tipRef.current;
    const anchor = tip?.parentElement;
    return shown && tip && anchor ? run(anchor, tip) : undefined;
  }, [shown]);

  const description = [children.props["aria-describedby"], shown && !repeats ? id : undefined]
    .filter(Boolean)
    .join(" ");

  return (
    <span {...rest} className={withClass("tl-tooltip", className)}>
      {description === "" ? children : cloneElement(children, { "aria-describedby": description })}
      {shown ? (
        <span
          ref={tipRef}
          id={id}
          popover="manual"
          role="tooltip"
          aria-hidden={repeats ? true : undefined}
          className="tl-tooltip__text"
          data-placement={placement}
        >
          {text}
        </span>
      ) : null}
    </span>
  );
}
