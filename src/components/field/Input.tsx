import type { ComponentPropsWithRef, ReactNode } from "react";
import { useFieldControl, withClass } from "./Field.js";

/** Props for `Input`. Every native `<input>` prop is accepted too. */
export interface InputProps extends ComponentPropsWithRef<"input"> {
  /** The kind of text it takes: `text` unless set (`email`, `number`, `search` and so on). */
  type?: string;
  /** Marks the value as wrong. Inside a Field, an `error` does this for you. */
  "aria-invalid"?: boolean | "true" | "false";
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
  ...rest
}: InputProps): ReactNode {
  const wired = useFieldControl({ id, "aria-describedby": describedBy, "aria-invalid": invalid });
  return (
    <input
      {...rest}
      {...wired}
      type={type}
      className={withClass("tl-control tl-input", className)}
    />
  );
}
