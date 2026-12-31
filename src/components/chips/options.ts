import type { ReactNode } from "react";

/** One option in a ChoiceChipGroup or SegmentedControl. */
export interface ChipOption {
  /** What `onChange` reports when it's chosen. Unique within the group. */
  value: string;
  /** What the option shows: text, or text with an icon or badge. */
  label: ReactNode;
  /** Shows the option but stops it being chosen. */
  disabled?: boolean | undefined;
}
