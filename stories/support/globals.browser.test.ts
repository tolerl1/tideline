// The catalog toolbar's palette and mode reach the preview's root element.
import "../../src/tokens.css";
import { afterEach, describe, expect, it } from "vitest";
import { PALETTES, THEMES } from "../../src/index.js";
import { applyGlobals, globalTypes, initialGlobals, toChoice } from "./globals.js";

const root = document.documentElement;

afterEach(() => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
});

describe("the catalog toolbar", () => {
  it("offers every palette and mode, starting at the default palette in light", () => {
    expect(globalTypes.palette.toolbar.items.map((item) => item.value)).toEqual([...PALETTES]);
    expect(globalTypes.theme.toolbar.items.map((item) => item.value)).toEqual([...THEMES]);
    expect(globalTypes.palette.toolbar.items.map((item) => item.title)).toEqual([
      "Olympic Coast",
      "Puget Sound",
    ]);
    expect(toChoice(initialGlobals)).toEqual({ palette: "olympic-coast", mode: "light" });
  });

  it.each(PALETTES.flatMap((palette) => THEMES.map((theme) => [palette, theme] as const)))(
    "sets %s in %s mode on the root element",
    (palette, theme) => {
      applyGlobals({ palette, theme });
      expect(root.dataset.palette).toBe(palette);
      expect(root.dataset.theme).toBe(theme);
    },
  );

  it("falls back to the default palette in light for unknown values", () => {
    applyGlobals({ palette: "lagoon", theme: "sepia" });
    expect(root.dataset.palette).toBe("olympic-coast");
    expect(root.dataset.theme).toBe("light");
  });
});
