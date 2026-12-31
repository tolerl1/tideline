import type { ComponentPropsWithRef, ReactNode } from "react";
import { hasContent } from "../has-content.js";
import { withClass } from "../class-name.js";

/** A status color for a row's trailing text. */
export type ListRowTone = "positive" | "warning" | "danger" | "info";

/** Props for `ListRow`. Every native `<li>` prop is accepted too. */
export interface ListRowProps extends Omit<ComponentPropsWithRef<"li">, "title"> {
  /** What the row is, such as a file or a task. May hold a link to the item. */
  title: ReactNode;
  /** Quiet detail after the title, such as a folder or a date. */
  meta?: ReactNode;
  /** A short value at the row's end, such as a size or a count. It never wraps. */
  trailing?: ReactNode;
  /**
   * Colors the trailing text by status. Status text belongs on cards, and color is never the
   * only signal: the text itself must say what the status means.
   */
  trailingTone?: ListRowTone | undefined;
  /** Content below the row's top line, such as a `Meter`. */
  children?: ReactNode;
}

/**
 * One row of a `List`: a title and optional detail at the start, an optional value at the end.
 *
 * @param props - See `ListRowProps`.
 * @returns The row.
 */
export function ListRow({
  title,
  meta,
  trailing,
  trailingTone,
  className,
  children,
  ...rest
}: ListRowProps): ReactNode {
  return (
    <li {...rest} className={withClass("tl-list-row", className)}>
      <div className="tl-list-row__line">
        <span className="tl-list-row__main">
          <span className="tl-list-row__title">{title}</span>
          {!hasContent(meta) ? null : (
            <>
              {" "}
              <span className="tl-list-row__meta">{meta}</span>
            </>
          )}
        </span>
        {!hasContent(trailing) ? null : (
          <span className="tl-list-row__trailing" data-tone={trailingTone}>
            {trailing}
          </span>
        )}
      </div>
      {children}
    </li>
  );
}
