import { useState, type ReactNode } from "react";
import { hasContent } from "../has-content.js";
import { Button } from "../button/Button.js";
import { ChoiceChipGroup } from "../chips/ChoiceChipGroup.js";
import type { ChipOption } from "../chips/options.js";
import { withClass } from "../class-name.js";
import { Sheet, type SheetProps } from "./Sheet.js";

/** Props for `PickerSheet`. Every `Sheet` prop is accepted too, except `actions`. */
export interface PickerSheetProps extends Omit<SheetProps, "actions" | "placement" | "closeLabel"> {
  /** What the chips choose, such as "Folder". Read by screen readers, not shown. */
  legend: ReactNode;
  /** The choices, in order. */
  options: ChipOption[];
  /** The current choice, marked each time the sheet opens; nothing before a first choice. */
  value?: string | undefined;
  /**
   * Called with the marked choice when Apply is pressed, even if it didn't change. Set `open`
   * to false here: the sheet doesn't close itself.
   */
  onApply: (value: string) => void;
  /** The Apply button's label: "Apply" unless set. */
  applyLabel?: ReactNode;
  /** The Cancel button's label: "Cancel" unless set. Cancel calls `onClose`. */
  cancelLabel?: ReactNode;
  /** More content between the chips and the buttons, such as a checkbox. */
  children?: ReactNode;
}

/**
 * A sheet with a grid of choice chips. Pressing a chip only marks it; Apply reports the marked
 * choice and Cancel discards it. Open it from a `PickerChip`.
 *
 * @param props - See `PickerSheetProps`.
 * @returns The picker sheet.
 */
export function PickerSheet({
  open,
  onClose,
  legend,
  options,
  value,
  onApply,
  applyLabel = "Apply",
  cancelLabel = "Cancel",
  className,
  children,
  ...rest
}: PickerSheetProps): ReactNode {
  const [marked, setMarked] = useState(value);
  const [wasOpen, setWasOpen] = useState(open);
  // Each time the sheet opens, start again from the current choice.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setMarked(value);
    }
  }
  return (
    <Sheet
      {...rest}
      open={open}
      onClose={onClose}
      className={withClass("tl-sheet--picker", className)}
      actions={
        <>
          <Button variant="outline" size="lg" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            variant="accent"
            size="lg"
            disabled={marked === undefined}
            onClick={() => {
              if (marked !== undefined) {
                onApply(marked);
              }
            }}
          >
            {applyLabel}
          </Button>
        </>
      }
    >
      <ChoiceChipGroup
        legend={legend}
        options={options}
        {...(marked === undefined ? {} : { value: marked })}
        onChange={setMarked}
      />
      {hasContent(children) ? <div className="tl-picker__extra">{children}</div> : null}
    </Sheet>
  );
}
