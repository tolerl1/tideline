import type { ComponentPropsWithRef, ReactNode } from "react";
import { useFieldControl, withClass } from "./Field.js";

/** Props for `Select`. Every native `<select>` prop is accepted too. */
export interface SelectProps extends ComponentPropsWithRef<"select"> {
  /** The `<option>` elements (and `<optgroup>`s) to choose from. */
  children: ReactNode;
  /** Marks the value as wrong. Inside a Field, an `error` does this for you. */
  "aria-invalid"?: boolean | "true" | "false";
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
  children,
  ...rest
}: SelectProps): ReactNode {
  const wired = useFieldControl({ id, "aria-describedby": describedBy, "aria-invalid": invalid });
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
