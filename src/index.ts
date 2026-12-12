/**
 * tideline's package entry. Components and theme helpers are exported from here as they land;
 * tokens ship as CSS (`@tolerl1/tideline/tokens.css`).
 */

export { DEFAULT_PALETTE, PALETTES, THEMES } from "./tokens/palettes.js";
export type { Palette, Theme } from "./tokens/palettes.js";

/** The data attribute that selects a palette on the root element. */
export const PALETTE_ATTRIBUTE = "data-palette";

/** The data attribute that selects light or dark mode on the root element. */
export const THEME_ATTRIBUTE = "data-theme";
