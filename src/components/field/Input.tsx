import type { ComponentPropsWithRef, ReactNode } from "react";
import { withClass } from "../class-name.js";
import { useFieldControl } from "./Field.js";

/** Props for `Input`. Every native `<input>` prop is accepted too. */
export interface InputProps extends ComponentPropsWithRef<"input"> {
  /** The kind of text it takes: `text` unless set (`email`, `number`, `search` and so on). */
  type?: string;
}

/**
 * A single-line text field. Put it in a `Field`, or name it with `aria-label`.
 *
 * @param props - See `InputProps`.
 * @returns The input.
 */
export function Input({
  type = "text",
  className,
  id,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  "aria-required": required,
  ...rest
}: InputProps): ReactNode {
  const wired = useFieldControl({
    id,
    "aria-describedby": describedBy,
    "aria-invalid": invalid,
    "aria-required": required,
  });
  return (
    <input
      {...rest}
      {...wired}
      type={type}
      className={withClass("tl-control tl-input", className)}
    />
  );
}
