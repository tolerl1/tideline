import type { ComponentPropsWithRef, MouseEvent, ReactNode } from "react";
import { withClass } from "../class-name.js";

/** Props for `ChoiceChip`. Every native `<button>` prop is accepted too. */
export interface ChoiceChipProps extends Omit<ComponentPropsWithRef<"button">, "aria-pressed"> {
  /** The chip's label. Long labels wrap onto more lines. */
  children: ReactNode;
  /** Whether it's chosen now. Sets `aria-pressed` and the ink look. */
  pressed?: boolean | undefined;
  /** Called with the new state when someone presses it. */
  onPressedChange?: ((pressed: boolean) => void) | undefined;
}

/**
 * A choice that can be on or off. Use it alone as a toggle, or let `ChoiceChipGroup` lay out a
 * set where one is chosen.
 *
 * @param props - See `ChoiceChipProps`.
 * @returns The chip.
 */
export function ChoiceChip({
  pressed = false,
  onPressedChange,
  onClick,
  type = "button",
  className,
  children,
  ...rest
}: ChoiceChipProps): ReactNode {
  const press = (event: MouseEvent<HTMLButtonElement>): void => {
    onClick?.(event);
    if (!event.defaultPrevented) {
      onPressedChange?.(!pressed);
    }
  };
  return (
    <button
      {...rest}
      type={type}
      aria-pressed={pressed}
      onClick={press}
      className={withClass("tl-choice-chip", className)}
    >
      {children}
    </button>
  );
}
