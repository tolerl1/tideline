import {
  createContext,
  useContext,
  useId,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";

/** What a Field tells the control inside it. */
interface FieldContextValue {
  id: string;
  describedBy: string | undefined;
  invalid: boolean;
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
  /** One control: `Input`, `Textarea` or `Select`. */
  children: ReactNode;
}

/**
 * A labeled form field. It names its control with the label, links the hint and error to it, and
 * marks it invalid when there's an error.
 *
 * @param props - See `FieldProps`.
 * @returns The field.
 */
export function Field({ label, hint, error, className, children, ...rest }: FieldProps): ReactNode {
  const base = useId();
  const id = `${base}-control`;
  const hintId = `${base}-hint`;
  const errorId = `${base}-error`;
  const hasHint = isPresent(hint);
  const hasError = isPresent(error);
  const describedBy =
    [hasHint ? hintId : null, hasError ? errorId : null]
      .filter((part) => part !== null)
      .join(" ") || undefined;
  return (
    <div {...rest} className={className === undefined ? "tl-field" : `tl-field ${className}`}>
      <label className="tl-field__label" htmlFor={id}>
        {label}
      </label>
      <FieldContext value={{ id, describedBy, invalid: hasError }}>{children}</FieldContext>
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
    </div>
  );
}

/**
 * Whether a hint or error has something to show. Empty and whitespace-only strings count as
 * nothing, so form code can clear an error with `""`.
 */
function isPresent(node: ReactNode): boolean {
  if (typeof node === "string") {
    return node.trim() !== "";
  }
  return node !== undefined && node !== null && node !== false;
}

/** The accessibility attributes a control takes from its props and its Field. */
interface ControlAttributes {
  id?: string | undefined;
  "aria-describedby"?: string | undefined;
  "aria-invalid"?: boolean | "true" | "false" | "grammar" | "spelling" | undefined;
}

/**
 * Merges a control's own attributes with its Field's: inside a Field, the Field's id wins (the
 * label points at it), descriptions are joined, and an error marks the control invalid.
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
  };
}

/** Joins a component's class with the caller's. */
export function withClass(base: string, className: string | undefined): string {
  return className === undefined ? base : `${base} ${className}`;
}
