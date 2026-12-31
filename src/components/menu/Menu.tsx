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
import { hasContent } from "../has-content.js";
import { moveFocus, useLastInput } from "../focus.js";
import { Button } from "../button/Button.js";
import { withClass } from "../class-name.js";
import { Icon } from "../icon/Icon.js";

/** One action in a menu. */
export interface MenuItem {
  /** Leave it out: an entry with no `type` is an action. */
  type?: "action" | undefined;
  /** What the action does, such as "Rename". Typing its first letters moves to it. */
  label: string;
  /** Called once when it's chosen, after the menu closes and focus is back on the button. */
  onSelect: () => void;
  /** An icon before the label. Decorative: the label names the action. */
  icon?: ReactNode;
  /** `danger` is for actions that can't be undone, such as Delete. */
  tone?: "danger" | undefined;
  /** Shows the action but stops it being chosen. */
  disabled?: boolean | undefined;
}

/** A setting that's on or off, such as whether a column shows. Choosing it leaves the menu open. */
export interface MenuCheckboxItem {
  type: "checkbox";
  /** What it turns on, such as "Region". Typing its first letters moves to it. */
  label: string;
  /** Whether it's on now. */
  checked: boolean;
  /**
   * Called with the new value when it's chosen. A click or Space leaves the menu open; Enter closes
   * it first, and gives focus back to the button.
   */
  onCheckedChange: (checked: boolean) => void;
  /** Shows the setting but stops it being changed. */
  disabled?: boolean | undefined;
}

/** A heading over related actions and checkbox items, such as "Show columns". */
export interface MenuGroup {
  type: "group";
  /** The heading, which also names the group for screen readers. */
  label: string;
  /** The group's entries, in order. A group with none isn't drawn. */
  items: (MenuItem | MenuCheckboxItem)[];
}

/** One choice in a `MenuRadioGroup`. */
export interface MenuRadioOption {
  /** What `onValueChange` gets. */
  value: string;
  /** The choice's text, such as "Compact". Typing its first letters moves to it. */
  label: string;
  /** Shows the choice but stops it being chosen. */
  disabled?: boolean | undefined;
}

/** A heading over choices of which exactly one is on, such as "Row density". */
export interface MenuRadioGroup {
  type: "radio";
  /** The heading, which also names the choices for screen readers. */
  label: string;
  /** The chosen option's value. If no option has it, none is shown as chosen. */
  value: string;
  /** The choices, in order. A set with none isn't drawn. */
  options: MenuRadioOption[];
  /**
   * Called with another option's value when it's chosen, after the menu closes and focus is back on
   * the button. Choosing the current option only closes the menu.
   */
  onValueChange: (value: string) => void;
}

/** One entry in a menu's `items`. */
export type MenuEntry = MenuItem | MenuCheckboxItem | MenuGroup | MenuRadioGroup | "separator";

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
  /**
   * The entries, in order: actions, checkbox items, groups and radio sets. `"separator"` draws a line
   * between two of them.
   */
  // Spelled out, not `MenuEntry[]`, so the props table shows what an entry can be.
  items: (MenuItem | MenuCheckboxItem | MenuGroup | MenuRadioGroup | "separator")[];
  /**
   * Draws your own button instead, such as an icon-only one. Spread the props it gets onto the
   * button, and name the button if it has no text.
   */
  renderTrigger?: ((props: MenuTriggerProps) => ReactNode) | undefined;
  /** Stops the menu being opened. A menu with no actions is disabled too. */
  disabled?: boolean | undefined;
}

/** How long typed letters count as one word, in milliseconds. */
const TYPING_PAUSE = 500;

/** A drawn entry: a single item, a group or radio set that has items, or a line between them. */
type Row =
  | { key: string; item: MenuItem | MenuCheckboxItem }
  | { key: string; item: MenuGroup | MenuRadioGroup }
  | { key: string; item: "separator" };

/** Whether an entry holds nothing to choose, so it isn't drawn. */
function isEmpty(entry: Exclude<MenuEntry, "separator">): boolean {
  return (
    (entry.type === "group" && entry.items.length === 0) ||
    (entry.type === "radio" && entry.options.length === 0)
  );
}

/**
 * The rows to draw: each entry with a key that follows it when others come and go, and the
 * separators that stand between two entries. Empty groups and radio sets are left out.
 *
 * @param items - The caller's entries.
 * @returns The rows, in order.
 */
function rowsOf(items: MenuEntry[]): Row[] {
  const seen = new Map<string, number>();
  const rows: Row[] = [];
  let separate = false;
  for (const item of items) {
    if (item === "separator") {
      separate = rows.length > 0;
      continue;
    }
    if (isEmpty(item)) {
      continue;
    }
    const name = `${item.type ?? "action"}-${item.label}`;
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    const key = `${count}-${name}`;
    if (separate) {
      rows.push({ key: `before-${key}`, item: "separator" });
      separate = false;
    }
    rows.push({ key, item });
  }
  return rows;
}

/** Every item that can take focus, in order: actions, checkbox items and radio options. */
const ITEM_ROLES = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';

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
  useLastInput();
  const rows = rowsOf(items);
  const off = disabled || rows.length === 0;

  const itemsIn = (): HTMLElement[] => [
    ...(menuRef.current?.querySelectorAll<HTMLElement>(ITEM_ROLES) ?? []),
  ];

  const close = (): void => {
    // Focus first: a browser that gives it back by itself as the menu hides may add a ring (D-451).
    moveFocus(triggerRef.current);
    menuRef.current?.hidePopover();
  };

  // The focused action can go away while the menu is open, which would strand the keyboard.
  useEffect(() => {
    if (open && (off || document.activeElement === document.body)) {
      moveFocus(triggerRef.current);
      menuRef.current?.hidePopover();
    }
  }, [open, off, items]);

  const onToggle = (event: ToggleEvent<HTMLDivElement>): void => {
    const opened = event.newState === "open";
    setOpen(opened);
    if (opened) {
      typed.current = { text: "", at: 0 };
      moveFocus(itemsIn().at(openAtEnd.current ? -1 : 0));
      openAtEnd.current = false;
    } else if (
      document.activeElement === document.body ||
      event.currentTarget.contains(document.activeElement)
    ) {
      // Some browsers don't focus a clicked button, so they can't give focus back to it. Inside
      // another popover, Escape can leave focus on the hidden item.
      moveFocus(triggerRef.current);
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
        const labels = all.map((item) => item.querySelector(".tl-menu__label")?.textContent ?? "");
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
      moveFocus(all[target]);
    }
  };

  /** An action or a checkbox item. */
  const itemOf = (item: MenuItem | MenuCheckboxItem, key: string): ReactNode => {
    const blocked = item.disabled === true ? true : undefined;
    if (item.type !== "checkbox") {
      return (
        <button
          key={key}
          type="button"
          role="menuitem"
          className="tl-menu__item"
          data-tone={item.tone}
          aria-disabled={blocked}
          tabIndex={-1}
          onClick={() => {
            if (blocked !== true) {
              close();
              item.onSelect();
            }
          }}
        >
          {!hasContent(item.icon) ? null : (
            <span className="tl-menu__icon" aria-hidden="true">
              {item.icon}
            </span>
          )}
          <span className="tl-menu__label">{item.label}</span>
        </button>
      );
    }
    return (
      <button
        key={key}
        type="button"
        role="menuitemcheckbox"
        aria-checked={item.checked}
        className="tl-menu__item"
        aria-disabled={blocked}
        tabIndex={-1}
        onKeyDown={(event) => {
          // Enter changes it and closes the menu (D-266); its click, which stays open, never fires.
          if (event.key !== "Enter" || event.ctrlKey || event.altKey || event.metaKey) {
            return;
          }
          event.preventDefault();
          if (blocked !== true && !event.repeat) {
            close();
            item.onCheckedChange(!item.checked);
          }
        }}
        onClick={(event) => {
          if (blocked !== true) {
            // Some browsers don't focus a clicked button; keep the keyboard's place on it.
            moveFocus(event.currentTarget);
            item.onCheckedChange(!item.checked);
          }
        }}
      >
        <span className="tl-menu__box" aria-hidden="true">
          {item.checked ? <Icon name="check" /> : null}
        </span>
        <span className="tl-menu__label">{item.label}</span>
      </button>
    );
  };

  /** One choice in a radio set. */
  const optionOf = (set: MenuRadioGroup, option: MenuRadioOption, key: string): ReactNode => {
    const chosen = option.value === set.value;
    const blocked = option.disabled === true ? true : undefined;
    return (
      <button
        key={key}
        type="button"
        role="menuitemradio"
        aria-checked={chosen}
        className="tl-menu__item"
        aria-disabled={blocked}
        tabIndex={-1}
        onClick={() => {
          if (blocked !== true) {
            close();
            if (!chosen) {
              set.onValueChange(option.value);
            }
          }
        }}
      >
        <span className="tl-menu__label">{option.label}</span>
        <span className="tl-menu__mark" aria-hidden="true">
          {chosen ? <Icon name="check" /> : null}
        </span>
      </button>
    );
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
        {rows.map(({ key, item }, index) => {
          if (item === "separator") {
            return <div key={key} role="separator" className="tl-menu__separator" />;
          }
          if (item.type === "group" || item.type === "radio") {
            const headingId = `${id}-heading-${index}`;
            return (
              <div key={key} role="group" aria-labelledby={headingId} className="tl-menu__group">
                <div id={headingId} className="tl-menu__heading" aria-hidden="true">
                  {item.label}
                </div>
                {item.type === "group"
                  ? item.items.map((entry, at) => itemOf(entry, `${at}-${entry.label}`))
                  : item.options.map((option, at) =>
                      optionOf(item, option, `${at}-${option.value}`),
                    )}
              </div>
            );
          }
          return itemOf(item, key);
        })}
      </div>
    </div>
  );
}
