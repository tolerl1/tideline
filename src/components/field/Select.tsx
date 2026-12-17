import type { ComponentPropsWithRef, ReactNode } from "react";
import { withClass } from "../class-name.js";
import { useFieldControl } from "./Field.js";

/** Props for `Select`. Every native `<select>` prop is accepted too. */
export interface SelectProps extends ComponentPropsWithRef<"select"> {
  /** The `<option>` elements (and `<optgroup>`s) to choose from. */
  children: ReactNode;
}

/**
 * A native drop-down, with one arrow drawn the same in every browser. Put it in a `Field`, or
 * name it with `aria-label`.
 *
 * @param props - See `SelectProps`.
 * @returns The select.
 */
export function Select({
  className,
  id,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  "aria-required": required,
  children,
  ...rest
}: SelectProps): ReactNode {
  const wired = useFieldControl({
    id,
    "aria-describedby": describedBy,
    "aria-invalid": invalid,
    "aria-required": required,
  });
  return (
    <span className="tl-select">
      <select
        {...rest}
        {...wired}
        className={withClass("tl-control tl-select__control", className)}
      >
        {children}
      </select>
    </span>
  );
}
