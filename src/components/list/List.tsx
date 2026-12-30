import type { ComponentPropsWithRef, ReactNode } from "react";
import { withClass } from "../class-name.js";

/** Props for `List`. Every native `<ul>` prop is accepted too. */
export interface ListProps extends ComponentPropsWithRef<"ul"> {
  /** The rows: `ListRow` elements. */
  children: ReactNode;
}

/**
 * A plain list of rows, divided by thin lines. Put it on a card.
 *
 * @param props - See `ListProps`.
 * @returns The list.
 */
export function List({ className, children, ...rest }: ListProps): ReactNode {
  return (
    // Safari drops a list's role when it has no bullets, so say it.
    <ul role="list" {...rest} className={withClass("tl-list", className)}>
      {children}
    </ul>
  );
}
