import type { ComponentPropsWithRef, ReactNode } from "react";
import { withClass } from "../field/Field.js";
import { ChoiceChip } from "./ChoiceChip.js";
import type { ChipOption } from "./options.js";

/** Props for `ChoiceChipGroup`. Every native `<fieldset>` prop is accepted too. */
export interface ChoiceChipGroupProps extends Omit<
  ComponentPropsWithRef<"fieldset">,
  "onChange" | "children"
> {
  /** What the group chooses, such as "Category". Read by screen readers, not shown. */
  legend: ReactNode;
  /** The choices, in order. */
  options: readonly ChipOption[];
  /** The chosen option's value, or nothing before a first choice. */
  value?: string | undefined;
  /** Called with an option's value when someone chooses a different one. */
  onChange: (value: string) => void;
}

/**
 * A grid of choice chips where one is chosen. Pressing the chosen one again keeps it chosen.
 *
 * @param props - See `ChoiceChipGroupProps`.
 * @returns The group.
 */
export function ChoiceChipGroup({
  legend,
  options,
  value,
  onChange,
  className,
  ...rest
}: ChoiceChipGroupProps): ReactNode {
  return (
    <fieldset {...rest} className={withClass("tl-choice-group", className)}>
      <legend className="tl-chips__legend">{legend}</legend>
      {options.map((option) => (
        <ChoiceChip
          key={option.value}
          pressed={option.value === value}
          disabled={option.disabled}
          onPressedChange={() => {
            if (option.value !== value) {
              onChange(option.value);
            }
          }}
        >
          {option.label}
        </ChoiceChip>
      ))}
    </fieldset>
  );
}
