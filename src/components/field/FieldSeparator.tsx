import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { withClass } from "../class-name.js";
import { hasContent } from "../has-content.js";

/** Props for `FieldSeparator`. The attributes that every element takes are accepted too. */
export interface FieldSeparatorProps extends ComponentPropsWithoutRef<"div"> {
  /** A word or two in the middle of the line, such as "or". */
  children?: ReactNode;
}

/**
 * A line between parts of a form, with optional text in the middle.
 *
 * @param props - See `FieldSeparatorProps`.
 * @returns The separator.
 */
export function FieldSeparator({ className, children, ...rest }: FieldSeparatorProps): ReactNode {
  if (!hasContent(children)) {
    return <hr {...rest} className={withClass("tl-field-separator", className)} />;
  }
  // Not role="separator": screen readers can skip the text inside one (D-198).
  return (
    <div {...rest} className={withClass("tl-field-separator--text", className)}>
      <span className="tl-field-separator__text">{children}</span>
    </div>
  );
}
