import type { ComponentPropsWithRef, ReactNode } from "react";
import { hasContent } from "../has-content.js";
import { withClass } from "../class-name.js";

/** How strongly a button asks to be pressed, and what it does. */
export type ButtonVariant =
  | "primary"
  | "accent"
  | "outline"
  | "secondary"
  | "ghost"
  | "danger"
  | "link";

/** A button's height preset. On phones and touch screens every size is at least 44px. */
export type ButtonSize = "xs" | "sm" | "md" | "lg";

/** The props every button takes. Every native `<button>` prop is accepted too. */
interface ButtonBaseProps extends ComponentPropsWithRef<"button"> {
  /**
   * `primary` is the ink fill for main actions. `accent` is for the submit action of a form or
   * sheet (Save, Apply). `outline`, `secondary` and `ghost` are quieter, `danger` is for
   * destructive actions, and `link` looks like a link.
   */
  variant?: ButtonVariant | undefined;
  /** Height preset: 24, 28, 32 or 36px on desktop; at least 44px on phones. */
  size?: ButtonSize | undefined;
  /** An icon before the label. Decorative: the label names the button. */
  iconStart?: ReactNode;
  /** An icon after the label. Decorative: the label names the button. */
  iconEnd?: ReactNode;
  /**
   * Shows only an icon (pass it as `children`) in a square button. Requires `aria-label` or
   * `aria-labelledby`, since there is no visible label.
   */
  iconOnly?: boolean | undefined;
  /** `button` unless set, so a button inside a form never submits it by accident. */
  type?: "button" | "submit" | "reset" | undefined;
}

/** Props for `Button`. An icon-only button must be named with `aria-label` or `aria-labelledby`. */
export type ButtonProps = ButtonBaseProps &
  (
    | { iconOnly?: false | undefined }
    | { iconOnly: true; "aria-label": string }
    | { iconOnly: true; "aria-labelledby": string }
  );

/**
 * A button, in the variant and size the action calls for.
 *
 * @param props - See `ButtonProps`.
 * @returns The button.
 */
export function Button({
  variant = "primary",
  size = "md",
  iconStart,
  iconEnd,
  iconOnly = false,
  type = "button",
  className,
  children,
  ...rest
}: ButtonProps): ReactNode {
  return (
    <button
      {...rest}
      type={type}
      className={withClass("tl-button", className)}
      data-variant={variant}
      data-size={size}
      data-icon-only={iconOnly ? "" : undefined}
    >
      {!hasContent(iconStart) ? null : (
        <span className="tl-button__icon" data-icon="inline-start" aria-hidden="true">
          {iconStart}
        </span>
      )}
      {iconOnly ? (
        <span className="tl-button__icon" aria-hidden="true">
          {children}
        </span>
      ) : (
        children
      )}
      {!hasContent(iconEnd) ? null : (
        <span className="tl-button__icon" data-icon="inline-end" aria-hidden="true">
          {iconEnd}
        </span>
      )}
    </button>
  );
}
