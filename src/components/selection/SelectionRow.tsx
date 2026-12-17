import { useId, type ReactNode } from "react";
import { withClass } from "../class-name.js";
import { hasContent } from "../has-content.js";
import { RequiredMark } from "../required-mark.js";

/** The text beside a checkbox, radio or switch, and the names its input already has. */
interface SelectionText {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  /** Shows an asterisk after the label. */
  required?: boolean;
  "aria-label"?: string | undefined;
  "aria-labelledby"?: string | undefined;
  "aria-describedby"?: string | undefined;
}

/** What `useSelectionText` gives a control: attributes for its input, and the text to show. */
interface SelectionParts {
  attributes: {
    "aria-label": string | undefined;
    "aria-labelledby": string | undefined;
    "aria-describedby": string | undefined;
  };
  invalid: boolean;
  text: ReactNode;
}

/**
 * Links a control's label, hint and error to its input. All three sit inside the same `<label>`
 * so that pressing any of them works the control; `aria-labelledby` keeps the hint and error out
 * of its name.
 *
 * @param text - The label, hint, error and required mark, plus the input's own naming attributes.
 * @returns The input's attributes, whether there's an error, and the text to render.
 */
export function useSelectionText({
  label,
  hint,
  error,
  required = false,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
}: SelectionText): SelectionParts {
  const base = useId();
  const labelId = `${base}-label`;
  const hintId = `${base}-hint`;
  const errorId = `${base}-error`;
  const hasLabel = hasContent(label);
  const hasHint = hasContent(hint);
  const hasError = hasContent(error);
  const describedBy = [hasHint ? hintId : "", hasError ? errorId : "", ariaDescribedBy ?? ""]
    .filter(Boolean)
    .join(" ");
  return {
    attributes: {
      "aria-label": ariaLabel,
      "aria-labelledby":
        ariaLabelledBy ?? (hasLabel && ariaLabel === undefined ? labelId : undefined),
      "aria-describedby": describedBy || undefined,
    },
    invalid: hasError,
    text:
      hasLabel || hasHint || hasError ? (
        <span className="tl-selection__text">
          {hasLabel ? (
            <span id={labelId}>
              {label}
              {required ? <RequiredMark /> : null}
            </span>
          ) : null}
          {hasHint ? (
            <span className="tl-selection__hint" id={hintId}>
              {hint}
            </span>
          ) : null}
          {hasError ? (
            <span className="tl-selection__error" id={errorId}>
              {error}
            </span>
          ) : null}
        </span>
      ) : null,
  };
}

/**
 * The row a checkbox, radio or switch sits in. It's a `<label>`, so all of it is the tap area.
 *
 * @param props.text - The text from `useSelectionText`; nothing for a control used alone.
 * @param props.end - Puts the control after its text, at the end of the row.
 * @param props.children - The input.
 * @returns The row.
 */
export function SelectionRow({
  text,
  end = false,
  children,
}: {
  text: ReactNode;
  end?: boolean;
  children: ReactNode;
}): ReactNode {
  const kind = end ? "tl-selection--end" : undefined;
  return (
    <label className={withClass("tl-selection", text === null ? "tl-selection--alone" : kind)}>
      {end ? text : null}
      {children}
      {end ? null : text}
    </label>
  );
}
