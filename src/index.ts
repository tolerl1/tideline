/**
 * tideline's package entry: palette names, theme helpers and (as they land) components.
 * Tokens ship as CSS (`@tolerl1/tideline/tokens.css`); the no-flash boot script ships as
 * `@tolerl1/tideline/theme-boot.js`.
 */

export { DEFAULT_PALETTE, PALETTES, THEMES } from "./tokens/palettes.js";
export type { Palette, Theme } from "./tokens/palettes.js";
export {
  DEFAULT_STORAGE_KEY,
  DEFAULT_THEME,
  THEME_MODES,
  applyTheme,
  getTheme,
  readTheme,
  resolveMode,
  setTheme,
  startTheme,
  subscribeTheme,
} from "./theme/theme.js";
export type { StartThemeOptions, ThemeChoice, ThemeMode, ThemeStorage } from "./theme/theme.js";
export { useTheme } from "./theme/react.js";
export { Button } from "./components/button/Button.js";
export type { ButtonProps, ButtonSize, ButtonVariant } from "./components/button/Button.js";

/** The data attribute that selects a palette on the root element. */
export const PALETTE_ATTRIBUTE = "data-palette";

/** The data attribute that selects light or dark mode on the root element. */
export const THEME_ATTRIBUTE = "data-theme";
