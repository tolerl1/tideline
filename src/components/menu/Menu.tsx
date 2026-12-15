import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  type ToggleEvent,
} from "react";
import { Button } from "../button/Button.js";
import { withClass } from "../class-name.js";

/** One action in a menu. */
export interface MenuItem {
  /** What the action does, such as "Rename". Typing its first letters moves to it. */
  label: string;
  /** Called once when it's chosen, after the menu closes and focus is back on the button. */
  onSelect: () => void;
  /** An icon before the label. Decorative: the label names the action. */
  icon?: ReactNode;
  /** `danger` is for actions that can't be undone, such as Delete. */
  tone?: "danger";
  /** Shows the action but stops it being chosen. */
  disabled?: boolean;
}

/** What `renderTrigger` gets. Spread all of it onto one `Button` or `<button>`. */
export interface MenuTriggerProps {
  ref: RefObject<HTMLButtonElement | null>;
  popoverTarget: string;
  disabled: boolean;
  "aria-haspopup": "menu";
  "aria-expanded": boolean;
  "aria-controls": string;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

/** Props for `Menu`. Every native `<div>` prop is accepted too. */
export interface MenuProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The button's text, and the menu's name for screen readers, such as "File actions". */
  label: string;
  /** The actions, in order. `"separator"` draws a line between two of them. */
  items: (MenuItem | "separator")[];
  /**
   * Draws your own button instead, such as an icon-only one. Spread the props it gets onto the
   * button, and name the button if it has no text.
   */
  renderTrigger?: (props: MenuTriggerProps) => ReactNode;
  /** Stops the menu being opened. A menu with no actions is disabled too. */
  disabled?: boolean;
}

/** How long typed letters count as one word, in milliseconds. */
const TYPING_PAUSE = 500;

/**
 * The rows to draw: each action with a key that follows it when others come and go, and the
 * separators that stand between two actions.
 *
 * @param items - The caller's items.
 * @returns The rows, in order.
 */
function rowsOf(items: MenuProps["items"]): { key: string; item: MenuItem | "separator" }[] {
  const seen = new Map<string, number>();
  const rows: { key: string; item: MenuItem | "separator" }[] = [];
  let separate = false;
  for (const item of items) {
    if (item === "separator") {
      separate = rows.length > 0;
      continue;
    }
    const count = seen.get(item.label) ?? 0;
    seen.set(item.label, count + 1);
    const key = `${count}-${item.label}`;
    if (separate) {
      rows.push({ key: `before-${key}`, item: "separator" });
      separate = false;
    }
    rows.push({ key, item });
  }
  return rows;
}

/**
 * Which item typed letters move to. One letter, or the same one again, looks from the next item
 * on, so repeating it steps through the matches; a longer word may stay on the current item.
 *
 * @param labels - The items' labels, in order.
 * @param typed - The letters typed so far, in lower case.
 * @param from - The focused item's index, or -1.
 * @returns The item's index, or `undefined` when none matches.
 */
function matchOf(labels: string[], typed: string, from: number): number | undefined {
  const first = typed.charAt(0);
  const repeated = typed === first.repeat(typed.length);
  const word = repeated ? first : typed;
  const start = Math.max(0, repeated ? from + 1 : from);
  return labels
    .map((_, step) => (start + step) % labels.length)
    .find((index) => labels[index]?.toLocaleLowerCase().startsWith(word));
}

/**
 * A button that opens a short list of actions. The browser keeps the menu above the page and
 * closes it on Escape or a press outside it.
 *
 * @param props - See `MenuProps`.
 * @returns The button and its menu.
 */
export function Menu({
  label,
  items,
  renderTrigger,
  disabled = false,
  className,
  ...rest
}: MenuProps): ReactNode {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const openAtEnd = useRef(false);
  const typed = useRef({ text: "", at: 0 });
  const [open, setOpen] = useState(false);
  const rows = rowsOf(items);
  const off = disabled || rows.length === 0;

  const itemsIn = (): HTMLElement[] => [
    ...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []),
  ];

  const close = (): void => {
    menuRef.current?.hidePopover();
    triggerRef.current?.focus();
  };

  // The focused action can go away while the menu is open, which would strand the keyboard.
  useEffect(() => {
    if (open && (off || document.activeElement === document.body)) {
      menuRef.current?.hidePopover();
      triggerRef.current?.focus();
    }
  }, [open, off, items]);

  const onToggle = (event: ToggleEvent<HTMLDivElement>): void => {
    const opened = event.newState === "open";
    setOpen(opened);
    if (opened) {
      typed.current = { text: "", at: 0 };
      itemsIn()
        .at(openAtEnd.current ? -1 : 0)
        ?.focus();
      openAtEnd.current = false;
    } else if (document.activeElement === document.body) {
      // Some browsers don't focus a clicked button, so they can't give focus back to it.
      triggerRef.current?.focus();
    }
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    const arrow = event.key === "ArrowDown" || event.key === "ArrowUp";
    if (!arrow || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) {
      return;
    }
    event.preventDefault();
    if (menuRef.current?.matches(":popover-open") === false) {
      openAtEnd.current = event.key === "ArrowUp";
      menuRef.current.showPopover();
    }
  };

  const targetOf = (event: KeyboardEvent, all: HTMLElement[]): number | undefined => {
    const from = all.findIndex((item) => item === document.activeElement);
    switch (event.key) {
      case "ArrowDown":
        return (from + 1) % all.length;
      case "ArrowUp":
        return from <= 0 ? all.length - 1 : from - 1;
      case "Home":
        return 0;
      case "End":
        return all.length - 1;
      default: {
        if (event.key.length !== 1 || event.key === " ") {
          return undefined;
        }
        const { text, at } = typed.current;
        const letters =
          (event.timeStamp - at > TYPING_PAUSE ? "" : text) + event.key.toLocaleLowerCase();
        typed.current = { text: letters, at: event.timeStamp };
        const labels = rows.flatMap(({ item }) => (item === "separator" ? [] : [item.label]));
        return matchOf(labels, letters, from);
      }
    }
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.ctrlKey || event.altKey || event.metaKey) {
      return;
    }
    if (event.key === "Tab") {
      // From the button, the browser then moves on to the control before or after it.
      close();
      return;
    }
    if (event.key === "Enter" && event.repeat) {
      // Holding Enter to open the menu must not also choose its first action.
      event.preventDefault();
      return;
    }
    const all = itemsIn();
    const target = targetOf(event, all);
    if (target !== undefined) {
      event.preventDefault();
      all[target]?.focus();
    }
  };

  const triggerProps: MenuTriggerProps = {
    ref: triggerRef,
    popoverTarget: id,
    disabled: off,
    "aria-haspopup": "menu",
    "aria-expanded": open,
    "aria-controls": id,
    onKeyDown: onTriggerKeyDown,
  };

  return (
    <div {...rest} className={withClass("tl-menu", className)}>
      {renderTrigger === undefined ? (
        <Button {...triggerProps} variant="outline" iconEnd="▾">
          {label}
        </Button>
      ) : (
        renderTrigger(triggerProps)
      )}
      <div
        ref={menuRef}
        id={id}
        popover="auto"
        role="menu"
        aria-label={label}
        tabIndex={-1}
        className="tl-menu__list"
        onToggle={onToggle}
        onKeyDown={onMenuKeyDown}
      >
        {rows.map(({ key, item }) =>
          item === "separator" ? (
            <div key={key} role="separator" className="tl-menu__separator" />
          ) : (
            <button
              key={key}
              type="button"
              role="menuitem"
              className="tl-menu__item"
              data-tone={item.tone}
              aria-disabled={item.disabled === true ? true : undefined}
              tabIndex={-1}
              onClick={() => {
                if (item.disabled !== true) {
                  close();
                  item.onSelect();
                }
              }}
            >
              {item.icon === undefined ? null : (
                <span className="tl-menu__icon" aria-hidden="true">
                  {item.icon}
                </span>
              )}
              <span className="tl-menu__label">{item.label}</span>
            </button>
          ),
        )}
      </div>
    </div>
  );
}
