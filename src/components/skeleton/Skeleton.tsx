import type { ComponentPropsWithRef, CSSProperties, ReactNode } from "react";
import { withClass } from "../class-name.js";
import { mergeDefaults } from "../merge-defaults.js";

/** Props for `Skeleton`. Every native `<span>` prop is accepted too. */
export interface SkeletonProps extends Omit<ComponentPropsWithRef<"span">, "children"> {
  /** What it stands in for: lines of text, a picture or panel, or something round. */
  shape?: "text" | "block" | "circle" | undefined;
  /** How many lines of text, at least 1. The last of several is shorter. */
  lines?: number | undefined;
  /** Its width, as any CSS length. Text and blocks fill the space unless set; circles are 40px. */
  width?: string | undefined;
  /** Its height, as any CSS length. Blocks are 96px unless set; text takes it from its lines. */
  height?: string | undefined;
}

/**
 * A soft shape that stands in for content while it loads. Screen readers skip it: put it in a
 * `Loading`, which says what's loading.
 *
 * @param props - See `SkeletonProps`.
 * @returns The shape.
 */
export function Skeleton({
  shape = "text",
  lines = 1,
  width,
  height,
  style,
  className,
  ...rest
}: SkeletonProps): ReactNode {
  const size: CSSProperties = {};
  // A circle with one size given is that wide and that tall.
  const inlineSize = width ?? (shape === "circle" ? height : undefined);
  const blockSize = height ?? (shape === "circle" ? width : undefined);
  if (inlineSize !== undefined) {
    size.inlineSize = inlineSize;
  }
  if (blockSize !== undefined) {
    size.blockSize = blockSize;
  }
  const count = Number.isFinite(lines) ? Math.max(1, Math.floor(lines)) : 1;
  return (
    <span
      {...rest}
      aria-hidden="true"
      data-shape={shape}
      className={withClass("tl-skeleton", className)}
      style={mergeDefaults(size, style)}
    >
      {shape === "text"
        ? Array.from({ length: count }, (_, line) => (
            <span key={line} className="tl-skeleton__line" />
          ))
        : null}
    </span>
  );
}
