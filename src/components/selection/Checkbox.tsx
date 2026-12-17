import {
  useCallback,
  useLayoutEffect,
  useRef,
  type ChangeEvent,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { withClass } from "../class-name.js";
import { setRef } from "../set-ref.js";
import { SelectionRow, useSelectionText } from "./SelectionRow.js";

/** Props for `Checkbox`. Every native `<input>` prop is accepted too, except `type`;
 * `required` works differently. */
export interface CheckboxProps extends Omit<ComponentPropsWithRef<"input">, "type" | "children"> {
  /** The text beside the box. It names the checkbox; without it, set `aria-label`. */
  label?: ReactNode;
  /** Help text under the label. */
  hint?: ReactNode;
  /**
   * An error message under the hint. Setting it marks the checkbox invalid; an empty or
   * whitespace-only string counts as no error.
   */
  error?: ReactNode;
  /**
   * Marks the checkbox as required, such as agreeing to terms: an asterisk after the label, and
   * `aria-required` on the box. Unlike the native attribute, it doesn't turn on the browser's own
   * validation; show a missing tick with `error`.
   */
  required?: boolean | undefined;
  /**
   * Where the box goes: `start`, before its text, or `end`, at the far end of the row like a `Switch`,
   * for a list of settings. It stays there on narrow screens.
   */
  controlPosition?: "start" | "end";
  /**
   * Shows a dash instead of a tick, for a checkbox that stands for a set where only some are
   * chosen. It's only a look: `checked` still holds the value.
   */
  indeterminate?: boolean;
}

/**
 * A box that's ticked or not, such as agreeing to something or choosing items from a list. For a
 * setting that applies at once, use `Switch`.
 *
 * @param props - See `CheckboxProps`.
 * @returns The checkbox.
 */
export function Checkbox({
  label,
  hint,
  error,
  required = false,
  controlPosition = "start",
  indeterminate = false,
  className,
  ref,
  onChange,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
  ...rest
}: CheckboxProps): ReactNode {
  const { attributes, invalid, text } = useSelectionText({
    label,
    hint,
    error,
    required,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
  });
  const input = useRef<HTMLInputElement | null>(null);
  const setInput = useCallback(
    (element: HTMLInputElement | null) => {
      input.current = element;
      setRef(ref, element);
    },
    [ref],
  );

  // HTML has no attribute for the mixed state, only this property.
  useLayoutEffect(() => {
    if (input.current !== null) {
      input.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <SelectionRow text={text} end={controlPosition === "end"}>
      <input
        {...rest}
        {...attributes}
        ref={setInput}
        type="checkbox"
        aria-invalid={ariaInvalid ?? (invalid ? true : undefined)}
        aria-required={ariaRequired ?? (required ? true : undefined)}
        className={withClass("tl-checkbox", className)}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          // The browser clears the mixed state on every press; it's the app's to clear.
          event.currentTarget.indeterminate = indeterminate;
          onChange?.(event);
        }}
      />
    </SelectionRow>
  );
}
