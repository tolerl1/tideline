import type { ComponentPropsWithRef, CSSProperties, ReactNode } from "react";
import { withClass } from "../class-name.js";

/** Props for `FieldGroup`. Every native `<div>` prop is accepted too. */
export interface FieldGroupProps extends ComponentPropsWithRef<"div"> {
  /**
   * Puts the fields side by side, in these proportions: `[2, 1, 1]` makes the first twice as wide as
   * the others. They stack when the group is narrower than 25rem (400px). Leave it out to always stack.
   */
  columns?: readonly number[] | undefined;
  /** The fields, or other groups. */
  children: ReactNode;
}

/** Grid columns in these proportions. One that isn't above zero counts as 1. */
function tracks(columns: readonly number[]): string {
  const shares = columns.map((share) => (Number.isFinite(share) && share > 0 ? share : 1));
  // Shares that add up to less than 1 would leave part of the row empty, so make the smallest 1.
  const smallest = Math.min(...shares);
  return shares.map((share) => `minmax(0, ${share / smallest}fr)`).join(" ");
}

/**
 * Spaces fields evenly in a stack, or lets short ones share a row while there's room.
 *
 * @param props - See `FieldGroupProps`.
 * @returns The group.
 */
export function FieldGroup({ columns, className, children, ...rest }: FieldGroupProps): ReactNode {
  if (columns === undefined || columns.length === 0) {
    return (
      <div {...rest} className={withClass("tl-field-group", className)}>
        {children}
      </div>
    );
  }
  const style: CSSProperties & Record<"--tl-field-columns", string> = {
    "--tl-field-columns": tracks(columns),
  };
  // An element can't measure itself in a container query, so the row sits inside its container.
  return (
    <div {...rest} className={withClass("tl-field-group--row", className)}>
      <div className="tl-field-group" style={style}>
        {children}
      </div>
    </div>
  );
}
