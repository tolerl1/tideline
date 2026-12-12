import type { ComponentPropsWithRef, ReactNode } from "react";
import { useFieldControl, withClass } from "./Field.js";

/** Props for `Textarea`. Every native `<textarea>` prop is accepted too. */
export interface TextareaProps extends ComponentPropsWithRef<"textarea"> {
  /** Visible lines of text before it scrolls. People can drag it taller. */
  rows?: number;
  /** Marks the value as wrong. Inside a Field, an `error` does this for you. */
  "aria-invalid"?: boolean | "true" | "false";
}

/**
 * A multi-line text field. Put it in a `Field`, or name it with `aria-label`.
 *
 * @param props - See `TextareaProps`.
 * @returns The textarea.
 */
export function Textarea({
  rows = 3,
  className,
  id,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  ...rest
}: TextareaProps): ReactNode {
  const wired = useFieldControl({ id, "aria-describedby": describedBy, "aria-invalid": invalid });
  return (
    <textarea
      {...rest}
      {...wired}
      rows={rows}
      className={withClass("tl-control tl-textarea", className)}
    />
  );
}
