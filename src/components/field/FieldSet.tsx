import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import { withClass } from "../class-name.js";
import { hasContent } from "../has-content.js";
import { RequiredMark } from "../required-mark.js";

/** How big a FieldSet's legend is. */
export type LegendSize = "section" | "label";

/** Props for `FieldSet`. Every native `<fieldset>` prop is accepted too, such as `disabled`, which
 * turns off every control inside. */
export interface FieldSetProps extends ComponentPropsWithRef<"fieldset"> {
  /** What the fields have in common, such as "Address". Names the group. */
  legend: ReactNode;
  /** `section` is a heading for part of a form; `label` is small, for a list of checkboxes. */
  legendSize?: LegendSize | undefined;
  /** Help text under the legend. Stays visible with an error. */
  hint?: ReactNode;
  /**
   * One error message for the whole group, below its controls. It marks no control invalid; an empty
   * or whitespace-only string counts as no error.
   */
  error?: ReactNode;
  /**
   * Marks the group as required, such as a list where at least one box must be ticked: an asterisk
   * after the legend, and `requiredText` for screen readers. It doesn't check anything; show a
   * missing answer with `error`.
   */
  required?: boolean | undefined;
  /** The word screen readers hear after the legend of a required group. Set it to translate it. */
  requiredText?: string | undefined;
  /** The fields, checkboxes or other form parts, spaced apart. */
  children: ReactNode;
}

/**
 * A group of related fields under a legend, such as an address or a list of checkboxes.
 *
 * @param props - See `FieldSetProps`.
 * @returns The group.
 */
export function FieldSet({
  legend,
  legendSize = "section",
  hint,
  error,
  required = false,
  requiredText = "required",
  className,
  children,
  "aria-describedby": ariaDescribedBy,
  ...rest
}: FieldSetProps): ReactNode {
  const base = useId();
  const hintId = `${base}-hint`;
  const errorId = `${base}-error`;
  const hasHint = hasContent(hint);
  const hasError = hasContent(error);
  const describedBy = [hasHint ? hintId : "", hasError ? errorId : "", ariaDescribedBy ?? ""]
    .filter(Boolean)
    .join(" ");
  return (
    <fieldset
      {...rest}
      aria-describedby={describedBy || undefined}
      className={withClass(`tl-field-set tl-field-set--${legendSize}`, className)}
    >
      <legend className="tl-field-set__legend">
        {legend}
        {required ? <RequiredMark /> : null}
        {/* aria-required isn't valid on a plain group, so the name says it (D-195). */}
        {required && hasContent(requiredText) ? (
          <span className="tl-field-set__required">, {requiredText}</span>
        ) : null}
      </legend>
      {hasHint ? (
        <p className="tl-field__hint tl-field-set__hint" id={hintId}>
          {hint}
        </p>
      ) : null}
      {children}
      {hasError ? (
        <p className="tl-field__error" id={errorId}>
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
