import type { ComponentPropsWithRef, ReactNode } from "react";
import { withClass } from "../class-name.js";

// Drawn for a 1.8 stroke on a 24-unit grid, inside a margin of about 3 units.
const SHAPES = {
  home: <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  settings: (
    <>
      <circle cx="15" cy="8" r="2.5" />
      <circle cx="9" cy="16" r="2.5" />
      <path d="M4 8h8.5M17.5 8H20M4 16h2.5M11.5 16H20" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="19" cy="12" r="1.6" />
    </>
  ),
  add: <path d="M12 5v14M5 12h14" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  "chevron-up": <path d="m6 15 6-6 6 6" />,
  "chevron-down": <path d="m6 9 6 6 6-6" />,
  "chevron-left": <path d="m15 6-6 6 6 6" />,
  "chevron-right": <path d="m9 6 6 6-6 6" />,
  "arrow-up": <path d="M12 19V5M6 11l6-6 6 6" />,
  "arrow-down": <path d="M12 5v14M6 13l6 6 6-6" />,
  sort: <path d="M8 19V5M4.5 8.5 8 5l3.5 3.5M16 5v14m-3.5-3.5L16 19l3.5-3.5" />,
  filter: <path d="M4 5h16l-6 7.5V18l-4 2v-7.5z" />,
  width: <path d="M3.5 12h17M7 8.5 3.5 12 7 15.5M17 8.5l3.5 3.5-3.5 3.5" />,
  calendar: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M8.5 3v4M15.5 3v4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  folder: (
    <path d="M3.5 17.5v-11A1.5 1.5 0 0 1 5 5h4.5l2 2.5H19A1.5 1.5 0 0 1 20.5 9v8.5A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z" />
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20a7.5 6 0 0 1 15 0" />
    </>
  ),
  bell: <path d="M6 15.5V10a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5h4" />,
  chart: <path d="M4 20h16M7 16v-4M12 16V5M17 16V9" />,
  edit: <path d="m4.5 19.5 1-4.5L16 4.5l3.5 3.5L9 18.5zM13.5 7l3.5 3.5" />,
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5.5 15A1.5 1.5 0 0 1 4 13.5v-8A1.5 1.5 0 0 1 5.5 4h8A1.5 1.5 0 0 1 15 5.5" />
    </>
  ),
  trash: (
    <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.7 11.6a1.5 1.5 0 0 0 1.5 1.4h6.6a1.5 1.5 0 0 0 1.5-1.4L17.5 7M10 11v5M14 11v5" />
  ),
  list: <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />,
  alert: <path d="M12 4 3 19.5h18zM12 10v4.5M12 17h.01" />,
} satisfies Record<string, ReactNode>;

/** The name of an icon in the set. */
export type IconName = keyof typeof SHAPES;

/** Every icon's name, for Storybook and tests. */
export const ICON_NAMES = Object.keys(SHAPES).filter((name): name is IconName => name in SHAPES);

/** Props for `Icon`. Every native `<svg>` prop is accepted too. */
export interface IconProps extends Omit<
  ComponentPropsWithRef<"svg">,
  "children" | "viewBox" | "aria-hidden"
> {
  /** Which icon to draw. */
  name: IconName;
}

/**
 * A line icon in the current text color. It's decorative, so screen readers skip it: the text or
 * the control beside it carries the name.
 *
 * @param props - See `IconProps`.
 * @returns The icon.
 */
export function Icon({ name, className, ...rest }: IconProps): ReactNode {
  return (
    <svg
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...rest}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={withClass("tl-icon", className)}
    >
      {SHAPES[name]}
    </svg>
  );
}
