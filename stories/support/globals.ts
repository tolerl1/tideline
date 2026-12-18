// Storybook's palette and mode toolbar, and how its values reach the page.
import {
  DEFAULT_PALETTE,
  PALETTES,
  THEMES,
  applyTheme,
  type Theme,
  type ThemeChoice,
} from "../../src/index.js";

/** "puget-sound" → "Puget Sound". */
function titleCase(name: string): string {
  return name
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** The toolbar menus. Palettes come from PALETTES, so a new palette appears with no change here. */
export const globalTypes = {
  palette: {
    description: "tideline palette",
    toolbar: {
      title: "Palette",
      icon: "paintbrush" as const,
      items: PALETTES.map((value) => ({ value, title: titleCase(value) })),
      dynamicTitle: true,
    },
  },
  theme: {
    description: "Light or dark mode",
    toolbar: {
      title: "Mode",
      icon: "mirror" as const,
      items: THEMES.map((value) => ({ value, title: titleCase(value) })),
      dynamicTitle: true,
    },
  },
};

/** The mode Storybook opens in. Apps still default to light; only the catalog starts dark. */
export const DEFAULT_MODE: Theme = "dark";

/** The toolbar's starting values. */
export const initialGlobals = { palette: DEFAULT_PALETTE, theme: DEFAULT_MODE };

/**
 * The theme choice for a set of toolbar values. Unknown or missing values fall back to the
 * default palette in the default mode.
 *
 * @param globals - Storybook's globals.
 * @returns The choice.
 */
export function toChoice(globals: Record<string, unknown>): ThemeChoice {
  return {
    palette: PALETTES.find((known) => known === globals["palette"]) ?? DEFAULT_PALETTE,
    mode: THEMES.find((known) => known === globals["theme"]) ?? DEFAULT_MODE,
  };
}

/**
 * Shows the toolbar's palette and mode on the preview's root element.
 *
 * @param globals - Storybook's globals.
 * @param root - The element to set the attributes on.
 */
export function applyGlobals(
  globals: Record<string, unknown>,
  root: HTMLElement = document.documentElement,
): void {
  applyTheme(toChoice(globals), root);
}
