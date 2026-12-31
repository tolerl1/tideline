import type { ComponentPropsWithRef, ReactNode } from "react";
import { withClass } from "../class-name.js";

/** Props for `PickerChip`. Every native `<button>` prop is accepted too. */
export interface PickerChipProps extends ComponentPropsWithRef<"button"> {
  /** The chip's label: the current choice, such as "This week". */
  children: ReactNode;
  /** Whether what it opens is open now. Sets `aria-expanded`. */
  expanded?: boolean | undefined;
  /** What it opens, for screen readers: a `dialog`, such as a `PickerSheet`, unless set. */
  "aria-haspopup"?: "menu" | "listbox" | "dialog" | "grid" | "tree" | undefined;
}

/**
 * A pill that shows a choice's value, with a ▾ marker, and opens whatever the app connects, usually a
 * `PickerSheet`. Open that from `onClick`, and pass `expanded` while it's open.
 *
 * @param props - See `PickerChipProps`.
 * @returns The chip.
 */
export function PickerChip({
  expanded = false,
  "aria-haspopup": popup = "dialog",
  type = "button",
  className,
  children,
  ...rest
}: PickerChipProps): ReactNode {
  return (
    <button
      {...rest}
      type={type}
      aria-haspopup={popup}
      aria-expanded={expanded}
      className={withClass("tl-picker-chip", className)}
    >
      {children}
      <span className="tl-picker-chip__marker" aria-hidden="true">
        ▾
      </span>
    </button>
  );
}
