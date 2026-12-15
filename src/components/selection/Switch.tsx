import type { ComponentPropsWithRef, ReactNode } from "react";
import { withClass } from "../class-name.js";
import { SelectionRow, useSelectionText } from "./SelectionRow.js";

/** Props for `Switch`. Every native `<input>` prop is accepted too, except `type` and `role`. */
export interface SwitchProps extends Omit<
  ComponentPropsWithRef<"input">,
  "type" | "role" | "children"
> {
  /** The setting it turns on or off. It names the switch; without it, set `aria-label`. */
  label?: ReactNode;
  /** Help text under the label. */
  hint?: ReactNode;
}

/**
 * Turns a setting on or off at once, with no Save button. The label starts the row and the switch
 * ends it. In a form that's submitted, use `Checkbox`.
 *
 * @param props - See `SwitchProps`.
 * @returns The switch.
 */
export function Switch({
  label,
  hint,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ...rest
}: SwitchProps): ReactNode {
  const { attributes, text } = useSelectionText({
    label,
    hint,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
  });
  return (
    <SelectionRow text={text} end>
      <input
        {...rest}
        {...attributes}
        type="checkbox"
        role="switch"
        className={withClass("tl-switch", className)}
      />
    </SelectionRow>
  );
}
