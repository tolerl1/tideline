import type { ComponentPropsWithRef, ReactNode } from "react";
import { withClass } from "../class-name.js";

/** Props for `Badge`. Every native `<span>` prop is accepted too. */
export interface BadgeProps extends ComponentPropsWithRef<"span"> {
  /** The badge's short text, such as a type or a count. */
  children: ReactNode;
}

/**
 * A small static label, such as an item's type. Not interactive.
 *
 * @param props - See `BadgeProps`.
 * @returns The badge.
 */
export function Badge({ className, children, ...rest }: BadgeProps): ReactNode {
  return (
    <span {...rest} className={withClass("tl-badge", className)}>
      {children}
    </span>
  );
}
