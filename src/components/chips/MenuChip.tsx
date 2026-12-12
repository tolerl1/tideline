import type { ComponentPropsWithRef, ReactNode } from "react";
import { withClass } from "../field/Field.js";

/** Props for `MenuChip`. Every native `<button>` prop is accepted too. */
export interface MenuChipProps extends ComponentPropsWithRef<"button"> {
  /** The chip's label: usually the current choice, such as "This week". */
  children: ReactNode;
  /** Whether the menu or sheet it opens is open now. Sets `aria-expanded`. */
  expanded?: boolean;
  /** What it opens: a `menu` unless set (`listbox`, `dialog` and so on). */
  "aria-haspopup"?: "menu" | "listbox" | "dialog" | "grid" | "tree";
}

/**
 * A pill that opens a menu or sheet, with a ▾ marker. It only triggers: open your own menu from
 * `onClick`, and pass `expanded` while it's open.
 *
 * @param props - See `MenuChipProps`.
 * @returns The chip.
 */
export function MenuChip({
  expanded = false,
  "aria-haspopup": popup = "menu",
  type = "button",
  className,
  children,
  ...rest
}: MenuChipProps): ReactNode {
  return (
    <button
      {...rest}
      type={type}
      aria-haspopup={popup}
      aria-expanded={expanded}
      className={withClass("tl-menu-chip", className)}
    >
      {children}
      <span className="tl-menu-chip__marker" aria-hidden="true">
        ▾
      </span>
    </button>
  );
}
