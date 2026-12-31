import type { ComponentPropsWithRef, CSSProperties, ReactNode } from "react";
import { withClass } from "../class-name.js";

/** The props every meter takes. Every native `<div>` prop is accepted too. */
interface MeterBaseProps extends Omit<
  ComponentPropsWithRef<"div">,
  "role" | "children" | "aria-valuemin" | "aria-valuemax" | "aria-valuenow" | "aria-valuetext"
> {
  /** The amount, such as 7 tasks done. Above `max`, the meter shows it's over its limit. */
  value: number;
  /** The limit or target, such as 10 tasks: 100 unless set. Must be above 0. */
  max?: number | undefined;
  /**
   * What a screen reader says for the value, with its unit and limit, such as "7 of 10 tasks
   * done" or "12 GB of 10 GB used". Over the limit, it carries the real amount.
   */
  valueText: string;
  /**
   * The meter's name, such as "Storage". Required unless `aria-labelledby` points at visible
   * text that names it.
   */
  label?: string | undefined;
}

/** Props for `Meter`. Name it with `label` or `aria-labelledby`. */
export type MeterProps = MeterBaseProps &
  (
    | { label: string; "aria-labelledby"?: undefined }
    | { label?: undefined; "aria-labelledby": string }
  );

/**
 * A bar that shows an amount within a known limit, such as storage used or steps toward a goal.
 * Over the limit the bar is full and turns to the warning color.
 *
 * @param props - See `MeterProps`.
 * @returns The meter.
 */
export function Meter({
  value,
  max = 100,
  valueText,
  label,
  className,
  style,
  ...rest
}: MeterProps): ReactNode {
  // No limit (0 or below) is an empty bar, not one that's over.
  const limit = Math.max(0, max);
  const over = limit > 0 && value > limit;
  const now = Math.min(limit, Math.max(0, value));
  const fill = limit > 0 ? (now / limit) * 100 : 0;
  return (
    <div
      {...rest}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={limit}
      aria-valuenow={now}
      aria-valuetext={valueText}
      data-over={over ? "" : undefined}
      className={withClass("tl-meter", className)}
      style={{ ...style, "--tl-meter-fill": `${fill}%` } as CSSProperties}
    >
      <div className="tl-meter__fill" />
    </div>
  );
}
