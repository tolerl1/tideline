import type { ComponentPropsWithRef, ReactNode } from "react";
import { withClass } from "../class-name.js";

/** Props for `StatRow`. Every native `<dl>` prop is accepted too. */
export interface StatRowProps extends ComponentPropsWithRef<"dl"> {
  /** The tiles: `StatTile` elements. */
  children: ReactNode;
}

/**
 * A row of stat tiles that share its width equally and wrap when there's no room. Put it on the
 * page, not in a card.
 *
 * @param props - See `StatRowProps`.
 * @returns The row.
 */
export function StatRow({ className, children, ...rest }: StatRowProps): ReactNode {
  return (
    <dl {...rest} className={withClass("tl-stat-row", className)}>
      {children}
    </dl>
  );
}
