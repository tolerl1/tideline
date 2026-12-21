import {
  Children,
  Fragment,
  isValidElement,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { withClass } from "../class-name.js";
import { hasContent } from "../has-content.js";
import { Icon, type IconName } from "../icon/Icon.js";
import { useFieldControl } from "./Field.js";
import { InputContext } from "./InputButton.js";

/** Props for `Input`. Every native `<input>` prop is accepted too. */
export interface InputProps extends ComponentPropsWithRef<"input"> {
  /** The kind of text it takes: `text` unless set (`email`, `number`, `search` and so on). */
  type?: string;
  /** A decorative icon inside the field's start, such as `search`. Screen readers skip it. */
  icon?: IconName;
  /**
   * A button inside the field's end: an `InputButton`, such as a search field's filter button. Put two
   * in one fragment, `<>…</>`, so the text stops before both.
   */
  end?: ReactNode;
}

/**
 * A single-line text field. Put it in a `Field`, or name it with `aria-label`.
 *
 * @param props - See `InputProps`.
 * @returns The input, in a wrapper that holds its icon and button when it has them.
 */
export function Input({
  type = "text",
  icon,
  end,
  className,
  id,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  "aria-required": required,
  ...rest
}: InputProps): ReactNode {
  const wired = useFieldControl({
    id,
    "aria-describedby": describedBy,
    "aria-invalid": invalid,
    "aria-required": required,
  });
  const input = (
    <input
      {...rest}
      {...wired}
      type={type}
      className={withClass("tl-control tl-input", className)}
    />
  );
  const hasEnd = end !== undefined && end !== null && end !== false;
  // How many buttons the end holds, such as a clear and a filter button in a fragment (D-394). An
  // attribute, not a `:has()` rule: WebKit doesn't look again when a second button arrives.
  const ends = Children.toArray(
    isValidElement<{ children?: ReactNode }>(end) && end.type === Fragment
      ? end.props.children
      : end,
  ).filter(hasContent).length;
  // An `end` with nothing in it keeps the wrapper but takes no room: without the wrapper, React would
  // draw the field afresh as a button comes and goes, and it would lose focus (D-434).
  if (icon === undefined && !hasEnd) {
    return input;
  }
  return (
    <span
      className="tl-input-group"
      data-icon={icon === undefined ? undefined : ""}
      data-end={ends > 0 ? "" : undefined}
      data-ends={ends > 1 ? ends : undefined}
    >
      {icon === undefined ? null : <Icon name={icon} className="tl-input__icon" />}
      {input}
      {ends > 0 ? (
        <InputContext value={{ disabled: rest.disabled === true }}>
          <span className="tl-input__end">{end}</span>
        </InputContext>
      ) : null}
    </span>
  );
}
