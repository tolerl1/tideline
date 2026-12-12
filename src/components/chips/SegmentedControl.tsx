import type { ComponentPropsWithRef, ReactNode } from "react";
import { withClass } from "../field/Field.js";
import type { ChipOption } from "./options.js";

/** Props for `SegmentedControl`. Every native `<fieldset>` prop is accepted too. */
export interface SegmentedControlProps extends Omit<
  ComponentPropsWithRef<"fieldset">,
  "onChange" | "children"
> {
  /** What the control switches, such as "Sort by". Read by screen readers, not shown. */
  legend: ReactNode;
  /** The options, in order: two to four short ones. */
  options: readonly ChipOption[];
  /** The chosen option's value. */
  value?: string | undefined;
  /** Called with an option's value when someone chooses a different one. */
  onChange: (value: string) => void;
}

/**
 * A row of joined options where one is chosen, such as a sort order or a view. Pressing the
 * chosen one again keeps it chosen.
 *
 * @param props - See `SegmentedControlProps`.
 * @returns The control.
 */
export function SegmentedControl({
  legend,
  options,
  value,
  onChange,
  className,
  ...rest
}: SegmentedControlProps): ReactNode {
  return (
    <fieldset {...rest} className={withClass("tl-segmented", className)}>
      <legend className="tl-chips__legend">{legend}</legend>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="tl-segmented__option"
          aria-pressed={option.value === value}
          disabled={option.disabled}
          onClick={() => {
            if (option.value !== value) {
              onChange(option.value);
            }
          }}
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  );
}
