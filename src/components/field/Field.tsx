import {
  createContext,
  useContext,
  useId,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { withClass } from "../class-name.js";
import { hasContent } from "../has-content.js";
import { RequiredMark } from "../required-mark.js";

/** What a Field tells the control inside it. */
interface FieldContextValue {
  id: string;
  describedBy: string | undefined;
  invalid: boolean;
  required: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

/** Props for `Field`. Every native `<div>` prop is accepted too. */
export interface FieldProps extends ComponentPropsWithRef<"div"> {
  /** The visible label above the control. Required: it names the control. */
  label: ReactNode;
  /** Help text below the control, such as the expected format. Stays visible with an error. */
  hint?: ReactNode;
  /**
   * An error message below the hint. Setting it marks the control invalid; an empty or
   * whitespace-only string counts as no error.
   */
  error?: ReactNode;
  /**
   * Marks the field as required: an asterisk after the label, and `aria-required` on the control.
   * It doesn't turn on the browser's own validation; show a missing value with `error`.
   */
  required?: boolean | undefined;
  /**
   * `vertical` puts the label above the control. `horizontal` makes a settings row for a `Select` or
   * `Input`: the label, hint and error on one side and the control on the other. It stacks like a
   * vertical field when the field is narrower than 25rem (400px).
   */
  orientation?: "vertical" | "horizontal" | undefined;
  /** One control: `Input`, `Textarea` or `Select`. */
  children: ReactNode;
}

/**
 * A labeled form field. It names its control with the label, links the hint and error to it, and
 * marks it invalid when there's an error and required when it must be filled in.
 *
 * @param props - See `FieldProps`.
 * @returns The field.
 */
export function Field({
  label,
  hint,
  error,
  required = false,
  orientation = "vertical",
  className,
  children,
  ...rest
}: FieldProps): ReactNode {
  const base = useId();
  const id = `${base}-control`;
  const hintId = `${base}-hint`;
  const errorId = `${base}-error`;
  const hasHint = hasContent(hint);
  const hasError = hasContent(error);
  const describedBy =
    [hasHint ? hintId : null, hasError ? errorId : null]
      .filter((part) => part !== null)
      .join(" ") || undefined;
  const parts = (
    <>
      <label className="tl-field__label" htmlFor={id}>
        {label}
        {required ? <RequiredMark /> : null}
      </label>
      <FieldContext value={{ id, describedBy, invalid: hasError, required }}>
        {children}
      </FieldContext>
      {hasHint ? (
        <p className="tl-field__hint" id={hintId}>
          {hint}
        </p>
      ) : null}
      {hasError ? (
        <p className="tl-field__error" id={errorId}>
          {error}
        </p>
      ) : null}
    </>
  );
  if (orientation === "horizontal") {
    // An element can't measure itself in a container query, so the row sits inside its container.
    return (
      <div {...rest} className={withClass("tl-field--horizontal", className)}>
        <div className="tl-field">{parts}</div>
      </div>
    );
  }
  return (
    <div {...rest} className={withClass("tl-field", className)}>
      {parts}
    </div>
  );
}

/** The accessibility attributes a control takes from its props and its Field. */
interface ControlAttributes {
  id?: string | undefined;
  "aria-describedby"?: string | undefined;
  "aria-invalid"?: boolean | "true" | "false" | "grammar" | "spelling" | undefined;
  "aria-required"?: boolean | "true" | "false" | undefined;
}

/**
 * Merges a control's own attributes with its Field's: inside a Field, the Field's id wins (the
 * label points at it), descriptions are joined, an error marks the control invalid, and a required
 * Field marks it required.
 *
 * @param own - The control's own attributes.
 * @returns The attributes to render.
 */
export function useFieldControl(own: ControlAttributes): ControlAttributes {
  const field = useContext(FieldContext);
  if (field === null) {
    return own;
  }
  const describedBy =
    [field.describedBy, own["aria-describedby"]].filter((part) => part !== undefined).join(" ") ||
    undefined;
  return {
    id: field.id,
    "aria-describedby": describedBy,
    "aria-invalid": own["aria-invalid"] ?? (field.invalid ? true : undefined),
    "aria-required": own["aria-required"] ?? (field.required ? true : undefined),
  };
}
