import {
  useEffect,
  useId,
  useRef,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { moveFocus, useLastInput } from "../focus.js";
import { withClass } from "../class-name.js";

/** One tab and its panel. */
export interface TabItem {
  /** What `onChange` reports when it's chosen. Unique within the row. */
  value: string;
  /** What the tab shows: text, or text with an icon or badge. */
  label: ReactNode;
  /** What shows below the row while this tab is chosen. Rendered from the start, but hidden. */
  panel: ReactNode;
  /** Shows the tab but stops it being chosen. */
  disabled?: boolean | undefined;
}

/** Props for `Tabs`. Every native `<div>` prop is accepted too. */
export interface TabsProps extends Omit<ComponentPropsWithRef<"div">, "onChange" | "children"> {
  /** What the tabs are for, such as "Project". Read by screen readers, not shown. */
  label: string;
  /** The tabs and their panels, in order. */
  items: TabItem[];
  /** The chosen tab's value. */
  value: string;
  /** Called with a tab's value when someone chooses a different one. */
  onChange: (value: string) => void;
}

/** How much of the neighboring tab stays in view beside the chosen one, in pixels. */
const PEEK = 24;

/**
 * Scrolls the row sideways, and nothing else, until a tab is in view with part of its neighbor.
 *
 * @param row - The scrolling row.
 * @param tab - The tab to show.
 */
function reveal(row: Element, tab: Element): void {
  const view = row.getBoundingClientRect();
  const box = tab.getBoundingClientRect();
  const peek = Math.max(0, Math.min(PEEK, (view.width - box.width) / 2));
  if (box.left < view.left + peek) {
    row.scrollLeft -= view.left + peek - box.left;
  } else if (box.right > view.right - peek) {
    row.scrollLeft += box.right - (view.right - peek);
  }
}

/**
 * Which tab a key moves to.
 *
 * @param key - The pressed key.
 * @param enabled - The enabled tabs' indexes, in order.
 * @param from - The focused tab's index.
 * @param rightToLeft - Whether the row reads right to left.
 * @returns The tab's index, or `undefined` when the key isn't for the tabs.
 */
function targetOf(
  key: string,
  enabled: number[],
  from: number,
  rightToLeft: boolean,
): number | undefined {
  const position = enabled.indexOf(from);
  switch (key) {
    case "Home":
      return enabled[0];
    case "End":
      return enabled.at(-1);
    case "ArrowLeft":
    case "ArrowRight": {
      const step = (key === "ArrowRight") === rightToLeft ? -1 : 1;
      return enabled[(position + step + enabled.length) % enabled.length];
    }
    default:
      return undefined;
  }
}

/**
 * A row of tabs that switches between panels on one page. The arrow keys move along the row and
 * switch the panel as they go.
 *
 * @param props - See `TabsProps`.
 * @returns The row and its panels.
 */
export function Tabs({ label, items, value, onChange, className, ...rest }: TabsProps): ReactNode {
  const base = useId();
  const rowRef = useRef<HTMLDivElement>(null);
  const chosen = items.findIndex((item) => item.value === value);
  const enabled = items.flatMap((item, index) => (item.disabled === true ? [] : [index]));
  // The row's one Tab stop: the chosen tab, or the first one that can take focus.
  const stop = enabled.includes(chosen) ? chosen : enabled[0];

  useEffect(() => {
    const row = rowRef.current;
    const tab = row?.children[chosen];
    if (row === null || tab === undefined) {
      return undefined;
    }
    // Also runs when the row first gets a size, such as when a hidden section opens.
    const observer = new ResizeObserver(() => {
      reveal(row, tab);
    });
    reveal(row, tab);
    observer.observe(row);
    return () => {
      observer.disconnect();
    };
  }, [chosen]);

  const choose = (index: number): void => {
    const item = items[index];
    if (item !== undefined && index !== chosen) {
      onChange(item.value);
    }
  };

  useLastInput();

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, from: number): void => {
    if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) {
      return;
    }
    const rightToLeft = getComputedStyle(event.currentTarget).direction === "rtl";
    const target = targetOf(event.key, enabled, from, rightToLeft);
    const tab = target === undefined ? undefined : rowRef.current?.children[target];
    if (target === undefined || !(tab instanceof HTMLElement)) {
      return;
    }
    event.preventDefault();
    moveFocus(tab);
    choose(target);
  };

  return (
    <div {...rest} className={withClass("tl-tabs", className)}>
      <div ref={rowRef} className="tl-tabs__row" role="tablist" aria-label={label}>
        {items.map((item, index) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            className="tl-tabs__tab"
            id={`${base}-tab-${index}`}
            aria-controls={`${base}-panel-${index}`}
            aria-selected={index === chosen}
            tabIndex={index === stop ? 0 : -1}
            disabled={item.disabled}
            onClick={() => {
              choose(index);
            }}
            onKeyDown={(event) => {
              onKeyDown(event, index);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item, index) => (
        <div
          key={item.value}
          role="tabpanel"
          className="tl-tabs__panel"
          id={`${base}-panel-${index}`}
          aria-labelledby={`${base}-tab-${index}`}
          tabIndex={0}
          hidden={index !== chosen}
        >
          {item.panel}
        </div>
      ))}
    </div>
  );
}
