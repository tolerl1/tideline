import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import { withClass } from "../class-name.js";
import { hasContent } from "../has-content.js";
import { RequiredMark } from "../required-mark.js";
import { SelectionRow, useSelectionText } from "./SelectionRow.js";

/** One option in a RadioGroup. */
export interface RadioOption {
  /** What `onChange` reports, and the form submits, when it's chosen. Unique within the group. */
  value: string;
  /** The text beside the option. */
  label: ReactNode;
  /** Help text under the label. */
  hint?: ReactNode;
  /** Shows the option but stops it being chosen. */
  disabled?: boolean | undefined;
}

/** Props for `RadioGroup`. Every native `<fieldset>` prop is accepted too. */
export interface RadioGroupProps extends Omit<
  ComponentPropsWithRef<"fieldset">,
  "onChange" | "children"
> {
  /** What the group chooses, such as "Reminders". Shown above the options; names the group. */
  legend: ReactNode;
  /**
   * Hides the legend on screen, for a group inside a `FieldSet` whose legend already says it. Screen
   * readers still hear it. The asterisk from `required` hides too, so set `required` on the FieldSet.
   */
  legendHidden?: boolean | undefined;
  /** The options, in order. */
  options: RadioOption[];
  /** The chosen option's value, or nothing before a first choice. */
  value?: string | undefined;
  /** Called with an option's value when someone chooses it. */
  onChange: (value: string) => void;
  /** The name the choice is submitted under in a form. Unique per group; made up if left out. */
  name?: string | undefined;
  /** Help text below the options. */
  hint?: ReactNode;
  /**
   * An error message below the hint. Setting it marks the group invalid; an empty or
   * whitespace-only string counts as no error.
   */
  error?: ReactNode;
  /**
   * Marks the group as required: an asterisk after the legend, and `aria-required` on the group.
   * For a group that starts with no option chosen. It doesn't turn on the browser's own
   * validation; show a missing choice with `error`.
   */
  required?: boolean | undefined;
}

/** One option's radio and text. */
function Radio({
  option,
  name,
  checked,
  onChoose,
}: {
  option: RadioOption;
  name: string;
  checked: boolean;
  onChoose: (value: string) => void;
}): ReactNode {
  const { attributes, text } = useSelectionText({ label: option.label, hint: option.hint });
  return (
    <SelectionRow text={text}>
      <input
        {...attributes}
        type="radio"
        className="tl-radio"
        name={name}
        value={option.value}
        checked={checked}
        disabled={option.disabled}
        onChange={() => {
          onChoose(option.value);
        }}
      />
    </SelectionRow>
  );
}

/**
 * A short list of options where one is chosen, all visible at once. The arrow keys move the
 * choice.
 *
 * @param props - See `RadioGroupProps`.
 * @returns The group.
 */
export function RadioGroup({
  legend,
  legendHidden = false,
  options,
  value,
  onChange,
  name,
  hint,
  error,
  required = false,
  className,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
  ...rest
}: RadioGroupProps): ReactNode {
  const base = useId();
  const legendId = `${base}-legend`;
  const hintId = `${base}-hint`;
  const errorId = `${base}-error`;
  const hasHint = hasContent(hint);
  const hasError = hasContent(error);
  const describedBy = [hasHint ? hintId : "", hasError ? errorId : "", ariaDescribedBy ?? ""]
    .filter(Boolean)
    .join(" ");
  return (
    <fieldset
      aria-labelledby={legendId}
      {...rest}
      role="radiogroup"
      aria-describedby={describedBy || undefined}
      aria-invalid={ariaInvalid ?? (hasError ? true : undefined)}
      aria-required={ariaRequired ?? (required ? true : undefined)}
      className={withClass("tl-radio-group", className)}
    >
      <legend
        className={legendHidden ? "tl-visually-hidden" : "tl-radio-group__legend"}
        id={legendId}
      >
        {legend}
        {required ? <RequiredMark /> : null}
      </legend>
      {options.map((option) => (
        <Radio
          key={option.value}
          option={option}
          name={name ?? `${base}-radio`}
          checked={option.value === value}
          onChoose={onChange}
        />
      ))}
      {hasHint ? (
        <p className="tl-selection__hint" id={hintId}>
          {hint}
        </p>
      ) : null}
      {hasError ? (
        <p className="tl-selection__error" id={errorId}>
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
