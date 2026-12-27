// Token names shared by the Node and browser token tests.

/** The color tokens every palette file must set, in light and in dark. */
export const CORE_COLOR_TOKENS = [
  "background",
  "foreground",
  "card",
  "secondary",
  "muted-foreground",
  "border",
  "input",
  "accent",
  "accent-soft",
  "accent-text",
  "on-accent",
  "positive",
  "warning",
  "danger",
  "info",
  "info-text",
  "chart-3",
  "chart-4",
  "chart-5",
  "shadow-color",
] as const;

/** The color roles semantic.css derives from the core colors. */
export const DERIVED_COLOR_TOKENS = [
  "card-foreground",
  "popover",
  "popover-foreground",
  "popover-border",
  "primary",
  "primary-foreground",
  "secondary-foreground",
  "muted",
  "ring",
  "pressed",
  "positive-soft",
  "warning-soft",
  "danger-soft",
  "info-soft",
  "chart-1",
  "chart-2",
  "overlay",
] as const;

/**
 * The foreground/background pairs the color rules allow, with the contrast each must reach:
 * 4.5:1 for text, 3:1 for UI parts such as the focus ring and input borders.
 * docs/guidelines/color.md lists the same pairs; test/guidelines.test.ts keeps them in step.
 */
export const CONTRAST_PAIRS: ReadonlyArray<readonly [string, string, number]> = [
  // Body text on every surface, including the soft tints.
  ...["background", "card", "secondary", "accent-soft"].map(
    (bg) => ["foreground", bg, 4.5] as const,
  ),
  ...["positive-soft", "warning-soft", "danger-soft", "info-soft"].map(
    (bg) => ["foreground", bg, 4.5] as const,
  ),
  // Secondary text on the main surfaces, and on a data table's ticked phone row (D-360).
  ...["background", "card", "secondary", "accent-soft"].map(
    (bg) => ["muted-foreground", bg, 4.5] as const,
  ),
  // Accent-colored text; --accent itself is never text.
  ...["background", "card", "secondary", "accent-soft"].map(
    (bg) => ["accent-text", bg, 4.5] as const,
  ),
  // Text on filled buttons.
  ["on-accent", "accent", 4.5],
  ["primary-foreground", "primary", 4.5],
  // Status text appears on cards. Error text in --danger may also sit on the page and on its own
  // soft tint (D-046, D-053).
  ...["positive", "warning", "danger", "info-text"].map((fg) => [fg, "card", 4.5] as const),
  ["danger", "background", 4.5],
  ["danger", "danger-soft", 4.5],
  // UI parts: the focus ring and input borders against the surfaces they sit on.
  ...["background", "card"].map((bg) => ["ring", bg, 3] as const),
  ...["background", "card"].map((bg) => ["input", bg, 3] as const),
  // A meter's ink fill on its track (D-067). The over-limit --warning fill only meets --card.
  ["foreground", "border", 3],
  // The data table's loading bar on the surfaces it can sit on (D-244).
  ...["background", "card"].map((bg) => ["accent", bg, 3] as const),
  // An app's chart series on the surfaces a chart can sit on (D-494).
  ...[1, 2, 3, 4, 5].flatMap((series) =>
    ["background", "card"].map((bg) => [`chart-${series}`, bg, 3] as const),
  ),
];
