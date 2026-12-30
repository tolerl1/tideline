import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { hasContent } from "../has-content.js";
import { moveFocus } from "../focus.js";
import { Button } from "../button/Button.js";
import { Icon } from "../icon/Icon.js";
import { Menu, type MenuItem } from "../menu/Menu.js";
import { Tooltip } from "../tooltip/Tooltip.js";

/** One of the bar's actions, bound to the selected rows. */
export interface BarAction {
  label: string;
  icon: ReactNode;
  tone: "danger" | undefined;
  run: () => void;
}

interface SelectionBarProps {
  /** Names the bar. */
  label: string;
  /** "N selected", or `null` while no row is. */
  count: string | null;
  /** The quiet words in the count's place while no row is selected, or `null` for none (D-518). */
  hint: string | null;
  /** Whether a thin line starts the bar: after search (D-515). */
  divided: boolean;
  actions: BarAction[];
  /** Whether the actions do nothing for now: during a reload, and in No results (D-357, D-359). */
  off: boolean;
  /** The ⋯ button's name, and its menu's: the actions that don't fit (D-517). */
  moreLabel: string;
  clearLabel: string;
  onClear: () => void;
}

/** Keys that move between the bar's buttons, as in any toolbar. */
const MOVES = new Set(["ArrowLeft", "ArrowRight", "Home", "End"]);

/** The bar's buttons, in order: the actions on the line, ⋯ and ✕. */
const BUTTONS = ".tl-data-table__bar-button";
/** The ⋯ button and the ✕, by name; an action goes by its place. */
const MORE = "more";
const CLEAR = "clear";

/** Moves focus between the bar's buttons with the arrow keys, Home and End. */
function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
  if (!MOVES.has(event.key) || event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }
  const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>(BUTTONS)];
  const from = buttons.findIndex((button) => button === document.activeElement);
  if (from === -1) {
    return;
  }
  event.preventDefault();
  // Left and Right follow the screen: flipped in right-to-left text.
  const forward =
    (event.key === "ArrowRight") === (getComputedStyle(event.currentTarget).direction !== "rtl");
  const to =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? buttons.length - 1
        : (from + (forward ? 1 : -1) + buttons.length) % buttons.length;
  moveFocus(buttons[to]);
}

/** An action as the ⋯ menu lists it. */
function menuItem(action: BarAction, off: boolean): MenuItem {
  const item: MenuItem = {
    label: action.label,
    onSelect: () => {
      if (!off) {
        action.run();
      }
    },
  };
  if (hasContent(action.icon)) {
    item.icon = action.icon;
  }
  if (action.tone !== undefined) {
    item.tone = action.tone;
  }
  return item;
}

/** A length in px from a computed style, or 0 for `auto`, `normal` and the like. */
function px(value: string): number {
  const number = Number.parseFloat(value);
  return Number.isFinite(number) ? number : 0;
}

/** What the bar's line has room for. */
interface Fit {
  /** How many actions stay on the line; the rest are in the ⋯ menu. */
  shown: number;
  /** The least width the bar asks for when not even ⋯ and ✕ fit beside a full search, in px. */
  least: number;
}

/**
 * Says how many actions fit on the strip's line beside search at its full width (D-517).
 *
 * @param bar - The bar, in its place after search.
 * @param sizer - An unseen copy of the bar with every action, ⋯ and ✕.
 * @returns The actions that fit, and the room the bar needs when none does.
 */
function measure(bar: HTMLElement, sizer: HTMLElement): Fit {
  const slot = bar.parentElement;
  const tools = slot?.parentElement;
  if (slot === null || tools === null || tools === undefined) {
    return { shown: 0, least: 0 };
  }
  const gap = px(getComputedStyle(tools).columnGap);
  // Search keeps its full width until nothing else can give way (D-524).
  const search = slot.previousElementSibling;
  const style = search === null ? null : getComputedStyle(search);
  const room =
    tools.clientWidth -
    (style === null ? 0 : Math.min(px(style.flexBasis), tools.clientWidth) + gap);
  const widths = [...sizer.querySelectorAll<HTMLElement>("[data-sizer]")].map(
    (button) => button.getBoundingClientRect().width,
  );
  const more = sizer.querySelector<HTMLElement>("[data-sizer-more]");
  const moreWidth = more === null ? 0 : more.getBoundingClientRect().width;
  const between = px(getComputedStyle(sizer).columnGap);
  // Everything on one line, with no ⋯.
  let needed = sizer.getBoundingClientRect().width - moreWidth - between;
  let shown = widths.length;
  // Half a pixel of give: widths are fractions, and their sum can be a hair over.
  while (shown > 0 && needed > room + 0.5) {
    // The first to go brings ⋯ with it.
    needed += shown === widths.length ? moreWidth + between : 0;
    shown -= 1;
    needed -= (widths[shown] ?? 0) + between;
  }
  if (needed <= room + 0.5 || style === null) {
    return { shown, least: 0 };
  }
  // Search narrows to its least width; after that the count ends in "…".
  const most = tools.clientWidth - px(style.minInlineSize) - gap;
  return { shown, least: Math.max(0, Math.min(needed, most)) };
}

/**
 * The strip's selection part: "N selected", the app's actions, a ⋯ menu for the ones that don't fit,
 * then ✕ (D-227, D-515, D-517). A toolbar: one Tab stop, with the arrow keys between its buttons.
 * While no row is selected it holds only the quiet words, if any.
 *
 * @param props - See `SelectionBarProps`.
 * @returns The bar.
 */
export function SelectionBar({
  label,
  count,
  hint,
  divided,
  actions,
  off,
  moreLabel,
  clearLabel,
  onClear,
}: SelectionBarProps): ReactNode {
  /** The button Tab reaches: the one used last, or the first. */
  const [stop, setStop] = useState<number | typeof MORE | typeof CLEAR>(0);
  const [fit, setFit] = useState<Fit>({ shown: actions.length, least: 0 });
  const barRef = useRef<HTMLDivElement>(null);
  const sizerRef = useRef<HTMLDivElement>(null);
  const selected = count !== null;
  const total = actions.length;
  const shown = Math.min(fit.shown, total);
  const folded = shown < total;

  useLayoutEffect(() => {
    const bar = barRef.current;
    const sizer = sizerRef.current;
    const tools = bar?.parentElement?.parentElement;
    if (!selected || bar === null || sizer === null || tools === null || tools === undefined) {
      return undefined;
    }
    const update = (): void => {
      const next = measure(bar, sizer);
      setFit((last) => (last.shown === next.shown && last.least === next.least ? last : next));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(tools);
    observer.observe(sizer);
    return () => observer.disconnect();
  }, [selected, total]);

  // Search gives way only to this much: ⋯ and ✕ are never cut off (D-524).
  const least = selected ? fit.least : 0;
  useLayoutEffect(() => {
    const slot = barRef.current?.parentElement;
    if (slot === null || slot === undefined) {
      return undefined;
    }
    slot.style.minInlineSize = least > 0 ? `${least}px` : "";
    return () => {
      slot.style.minInlineSize = "";
    };
  }, [least]);

  const tabStop =
    typeof stop === "number"
      ? stop < shown
        ? stop
        : folded
          ? MORE
          : total > 0
            ? total - 1
            : CLEAR
      : stop === MORE && !folded
        ? total > 0
          ? total - 1
          : CLEAR
        : stop;

  /** The button that had focus, so it isn't lost to the page when that button goes. */
  const focused = useRef<string | null>(null);
  const buttonOf = (key: number | string): HTMLElement | null =>
    barRef.current?.querySelector<HTMLElement>(`[data-bar-key="${key}"]:is(button)`) ?? null;

  // A selection that ends takes its buttons away without a blur: none of them has focus after it.
  useLayoutEffect(() => {
    if (!selected) {
      focused.current = null;
    }
  }, [selected]);

  // A change in what fits: an open menu closes, and focus follows its button (D-517).
  const last = useRef({ shown, folded });
  useLayoutEffect(() => {
    if (last.current.shown === shown && last.current.folded === folded) {
      return;
    }
    last.current = { shown, folded };
    const bar = barRef.current;
    const open = bar?.querySelector<HTMLElement>(".tl-menu__list:popover-open") ?? null;
    const active = document.activeElement;
    // Its button went with focus, which is on the page now, or still in the menu that's closing.
    const lost =
      focused.current !== null &&
      (active === null || active === document.body || open?.contains(active) === true);
    const next = buttonOf(MORE) ?? buttonOf(total - 1) ?? buttonOf(CLEAR);
    if (open !== null) {
      // Focus first: a browser that gives it back by itself may add a ring (D-451).
      moveFocus(next);
      open.hidePopover();
    } else if (lost) {
      moveFocus(next);
    }
    // Only a button that's still there, with focus, counts from here on: never take focus from elsewhere.
    const now = document.activeElement?.closest<HTMLElement>("[data-bar-key]");
    focused.current = bar?.contains(now ?? null) === true ? (now?.dataset["barKey"] ?? null) : null;
  }, [shown, folded, total]);

  // A reload or No results turns the actions off: an open ⋯ menu closes (D-523).
  useLayoutEffect(() => {
    const open = barRef.current?.querySelector<HTMLElement>(".tl-menu__list:popover-open");
    if (off && open !== null && open !== undefined) {
      moveFocus(buttonOf(MORE));
      open.hidePopover();
    }
  }, [off]);

  if (!selected) {
    return hint === null ? null : (
      <div className="tl-data-table__bar">
        <span className="tl-data-table__bar-hint">{hint}</span>
      </div>
    );
  }

  const button = (action: BarAction, at: number): ReactNode => (
    <Button
      key={action.label}
      variant="ghost"
      size="lg"
      className="tl-data-table__bar-button"
      data-bar-key={at}
      data-tone={action.tone}
      iconStart={action.icon}
      tabIndex={tabStop === at ? 0 : -1}
      aria-disabled={off ? true : undefined}
      onFocus={() => setStop(at)}
      onClick={() => {
        if (!off) {
          action.run();
        }
      }}
    >
      {action.label}
    </Button>
  );

  return (
    <>
      <div
        ref={barRef}
        role="toolbar"
        aria-label={label}
        className="tl-data-table__bar"
        data-divided={divided ? "" : undefined}
        onKeyDown={onKeyDown}
        onFocus={(event) => {
          const from = event.target.closest<HTMLElement>("[data-bar-key]");
          focused.current = from?.dataset["barKey"] ?? null;
        }}
        onBlur={(event) => {
          const from = event.target;
          const to = event.relatedTarget;
          if (to instanceof Node && event.currentTarget.contains(to)) {
            return;
          }
          // A button that's being taken away can blur as it goes: that's no reason to forget.
          queueMicrotask(() => {
            if (from.isConnected) {
              focused.current = null;
            }
          });
        }}
      >
        <span className="tl-data-table__bar-count">{count}</span>
        {actions.slice(0, shown).map(button)}
        {folded ? (
          <Menu
            label={moreLabel}
            className="tl-data-table__bar-more"
            data-bar-key={MORE}
            items={actions.slice(shown).map((action) => menuItem(action, off))}
            renderTrigger={({ popoverTarget, onKeyDown: onTriggerKeyDown, ...props }) => (
              <Button
                {...props}
                // Off, it opens nothing: no click, Enter, Space, Up or Down (D-523).
                popoverTarget={off ? undefined : popoverTarget}
                onKeyDown={off ? undefined : onTriggerKeyDown}
                aria-disabled={off ? true : undefined}
                variant="ghost"
                size="lg"
                iconOnly
                aria-label={moreLabel}
                className="tl-data-table__bar-button"
                data-bar-key={MORE}
                tabIndex={tabStop === MORE ? 0 : -1}
                onFocus={() => setStop(MORE)}
              >
                <Icon name="more" />
              </Button>
            )}
          />
        ) : null}
        <Tooltip text={clearLabel} className="tl-data-table__bar-tip">
          <Button
            variant="ghost"
            size="lg"
            iconOnly
            aria-label={clearLabel}
            className="tl-data-table__bar-button tl-data-table__bar-clear"
            data-bar-key={CLEAR}
            tabIndex={tabStop === CLEAR ? 0 : -1}
            onFocus={() => setStop(CLEAR)}
            onClick={onClear}
          >
            <Icon name="close" />
          </Button>
        </Tooltip>
      </div>
      {/* Every action, ⋯ and ✕, unseen, for their widths. */}
      <div className="tl-data-table__bar-sizing" aria-hidden="true" inert>
        <div
          ref={sizerRef}
          className="tl-data-table__bar-sizer"
          data-divided={divided ? "" : undefined}
        >
          <span className="tl-data-table__bar-sizer-count">{count}</span>
          {actions.map((action) => (
            <Button
              key={action.label}
              variant="ghost"
              size="lg"
              tabIndex={-1}
              iconStart={action.icon}
              data-sizer=""
            >
              {action.label}
            </Button>
          ))}
          <Button
            variant="ghost"
            size="lg"
            iconOnly
            aria-label={moreLabel}
            tabIndex={-1}
            data-sizer-more=""
          >
            <Icon name="more" />
          </Button>
          <Button variant="ghost" size="lg" iconOnly aria-label={clearLabel} tabIndex={-1}>
            <Icon name="close" />
          </Button>
        </div>
      </div>
    </>
  );
}
