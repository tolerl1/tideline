import type { ComponentPropsWithRef, ReactNode } from "react";
import { withClass } from "../class-name.js";
import { hasContent } from "../has-content.js";

/** Which way a figure moved. */
export type StatTrendDirection = "up" | "down" | "flat";

/** Whether a figure's move is good, bad or neither. */
export type StatTrendTone = "positive" | "negative" | "neutral";

/** How a figure changed. Direction and tone are separate, because up isn't always good. */
export interface StatTrend {
  /** Which way it moved. Sets the arrow and the word screen readers hear. */
  direction: StatTrendDirection;
  /** How much, such as "12%". Leave out plus and minus signs: the direction says that. */
  value: ReactNode;
  /**
   * Sets the color: `neutral` unless set. Color is never the only signal, so the tile's label or
   * note must make clear whether the change is good or bad.
   */
  tone?: StatTrendTone | undefined;
  /**
   * The word screen readers hear before the value: "Up", "Down" or "Flat" unless set. Use it to
   * translate the word.
   */
  directionLabel?: string | undefined;
}

/** Props for `StatTile`. Every native `<div>` prop except `children` is accepted too. */
export interface StatTileProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** What the figure is, such as "Tasks done". */
  label: ReactNode;
  /** The figure, such as "128" or "7.4 GB". Without one, the tile shows `emptyText`. */
  value?: ReactNode;
  /** How the figure changed: a direction, a short value and a tone. Shown only with a `value`. */
  trend?: StatTrend | undefined;
  /** A short line under the figure, such as "Since Monday". */
  note?: ReactNode;
  /** What to show when there's no value. */
  emptyText?: string | undefined;
}

const DIRECTION_LABELS: Record<StatTrendDirection, string> = {
  up: "Up",
  down: "Down",
  flat: "Flat",
};

/** The trend's line: an arrow to look at, a word to hear, and the value. */
function Trend({ direction, value, tone = "neutral", directionLabel }: StatTrend): ReactNode {
  const word = hasContent(directionLabel) ? directionLabel : DIRECTION_LABELS[direction];
  return (
    <dd className="tl-stat__trend" data-tone={tone}>
      <span className="tl-stat__arrow" data-direction={direction} aria-hidden="true" />
      <span className="tl-stat__change">
        <span className="tl-visually-hidden">{word} </span>
        {value}
      </span>
    </dd>
  );
}

/**
 * One key figure: a label, a large value, and an optional trend and note. Put it in a `StatRow`.
 *
 * @param props - See `StatTileProps`.
 * @returns The tile.
 */
export function StatTile({
  label,
  value,
  trend,
  note,
  emptyText = "No data yet",
  className,
  ...rest
}: StatTileProps): ReactNode {
  const hasValue = hasContent(value);
  return (
    <div {...rest} className={withClass("tl-stat", className)}>
      <dt className="tl-stat__label">{label}</dt>
      {hasValue ? (
        <dd className="tl-stat__value">{value}</dd>
      ) : (
        <dd className="tl-stat__empty">{emptyText}</dd>
      )}
      {hasValue && trend !== undefined && hasContent(trend.value) ? <Trend {...trend} /> : null}
      {hasContent(note) ? <dd className="tl-stat__note">{note}</dd> : null}
    </div>
  );
}
