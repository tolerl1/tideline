// Resolves the tokens in a real browser for every palette and mode, the way apps will see them.
import "../tokens.css";
import { afterEach, describe, expect, it } from "vitest";
import { CONTRAST_PAIRS, CORE_COLOR_TOKENS, DERIVED_COLOR_TOKENS } from "../../test/token-names.js";
import { contrast, resolveToken as resolve, toHex as hex } from "../../test/color.js";
import { PALETTES, THEMES, type Palette, type Theme } from "./palettes.js";

const root = document.documentElement;

/** Sets (or, with undefined, removes) the palette and mode on the root element. */
function select(palette: Palette | undefined, theme: Theme | undefined): void {
  if (palette === undefined) {
    root.removeAttribute("data-palette");
  } else {
    root.setAttribute("data-palette", palette);
  }
  if (theme === undefined) {
    root.removeAttribute("data-theme");
  } else {
    root.setAttribute("data-theme", theme);
  }
}

/** A token's raw declared value on the root element. */
function declared(token: string): string {
  return getComputedStyle(root).getPropertyValue(`--${token}`).trim();
}

const combinations = PALETTES.flatMap((palette) =>
  THEMES.map((theme) => [palette, theme] as const),
);

afterEach(() => {
  select(undefined, undefined);
});

describe.each(combinations)("%s in %s mode", (palette, theme) => {
  it("resolves every core and derived color token", () => {
    select(palette, theme);
    const missing = [...CORE_COLOR_TOKENS, ...DERIVED_COLOR_TOKENS].filter(
      (token) => declared(token) === "",
    );
    expect(missing).toEqual([]);
  });

  it("meets AA contrast for every allowed pair", () => {
    select(palette, theme);
    const failures = CONTRAST_PAIRS.map(([fg, bg, minimum]) => ({
      pair: `${fg} on ${bg}`,
      ratio: Number(contrast(resolve(fg), resolve(bg)).toFixed(2)),
      minimum,
    })).filter(({ ratio, minimum }) => ratio < minimum);
    expect(failures).toEqual([]);
  });
});

describe("selecting a palette and mode", () => {
  // Two telling values per palette and mode: the card and the accent text.
  const expected: Record<Palette, Record<Theme, { card: string; accentText: string }>> = {
    "olympic-coast": {
      light: { card: "#fbfcfd", accentText: "#2a5276" },
      dark: { card: "#16222d", accentText: "#759ac0" },
    },
    "puget-sound": {
      light: { card: "#ffffff", accentText: "#1f4f7a" },
      dark: { card: "#14202e", accentText: "#6897c5" },
    },
  };

  it.each(combinations)("gives %s %s its own values", (palette, theme) => {
    select(palette, theme);
    expect(hex(resolve("card"))).toBe(expected[palette][theme].card);
    expect(hex(resolve("accent-text"))).toBe(expected[palette][theme].accentText);
    expect(getComputedStyle(root).colorScheme).toBe(theme);
  });

  it("falls back to Olympic Coast light with no attributes", () => {
    select(undefined, undefined);
    expect(hex(resolve("card"))).toBe(expected["olympic-coast"].light.card);
    expect(getComputedStyle(root).colorScheme).toBe("light");
  });

  it("uses Olympic Coast dark with only data-theme=dark", () => {
    select(undefined, "dark");
    expect(hex(resolve("card"))).toBe(expected["olympic-coast"].dark.card);
    expect(hex(resolve("accent-text"))).toBe(expected["olympic-coast"].dark.accentText);
  });

  it("lets a subtree pick its own palette, with derived roles following it", () => {
    select("olympic-coast", "light");
    const scoped = document.createElement("div");
    scoped.setAttribute("data-palette", "puget-sound");
    scoped.setAttribute("data-theme", "dark");
    document.body.append(scoped);
    expect(hex(resolve("card", scoped))).toBe(expected["puget-sound"].dark.card);
    expect(hex(resolve("popover", scoped))).toBe(expected["puget-sound"].dark.card);
    expect(hex(resolve("popover"))).toBe(expected["olympic-coast"].light.card);
    scoped.remove();
  });
});
