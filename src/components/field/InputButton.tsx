import { createContext, use, type ComponentPropsWithRef, type ReactNode } from "react";
import { withClass } from "../class-name.js";
import { Icon, type IconName } from "../icon/Icon.js";
import { Tooltip } from "../tooltip/Tooltip.js";

/** What an `Input` tells the button in its `end`: whether the field is disabled. */
export const InputContext = createContext<{ disabled: boolean }>({ disabled: false });

/** Props for `InputButton`. Every native `<button>` prop is accepted too. */
export interface InputButtonProps extends Omit<
  ComponentPropsWithRef<"button">,
  "children" | "aria-label"
> {
  /** The icon it shows, such as `filter`. */
  icon: IconName;
  /**
   * Its whole name for screen readers, also shown as its tooltip. Put the count in words here, such as
   * "Filter and sort, 2 filters on": the badge itself is only visual.
   */
  label: string;
  /** A number for the badge on its corner, such as how many filters are on. No badge at 0 or unset. */
  count?: number | undefined;
}

/**
 * An icon button inside the end of an `Input`, such as a search field's filter button. Put it in the
 * Input's `end`. It's disabled while the Input is.
 *
 * @param props - See `InputButtonProps`.
 * @returns The button, with its tooltip.
 */
export function InputButton({
  icon,
  label,
  count,
  type = "button",
  disabled,
  className,
  ...rest
}: InputButtonProps): ReactNode {
  const field = use(InputContext);
  const on = count !== undefined && count > 0;
  return (
    <Tooltip text={label}>
      <button
        {...rest}
        type={type}
        disabled={disabled === true || field.disabled}
        aria-label={label}
        data-on={on ? "" : undefined}
        className={withClass("tl-input-button", className)}
      >
        <Icon name={icon} />
        {on ? (
          <span className="tl-input-button__count" aria-hidden="true">
            {count > 99 ? "99+" : count}
          </span>
        ) : null}
      </button>
    </Tooltip>
  );
}
