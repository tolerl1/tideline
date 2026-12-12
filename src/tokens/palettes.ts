/** The palettes tideline ships, as `data-palette` values. Each has a file in `palettes/`. */
export const PALETTES = ["olympic-coast", "puget-sound"] as const;

/** A palette name. */
export type Palette = (typeof PALETTES)[number];

/** The palette used when no `data-palette` is set. */
export const DEFAULT_PALETTE: Palette = "olympic-coast";

/** The modes, as `data-theme` values. Without `data-theme`, the CSS is light. */
export const THEMES = ["light", "dark"] as const;

/** A mode. */
export type Theme = (typeof THEMES)[number];
