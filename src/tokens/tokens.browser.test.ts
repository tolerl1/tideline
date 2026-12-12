// Resolves the tokens in a real browser for every palette and mode, the way apps will see them.
import "../tokens.css";
import { afterEach, describe, expect, it } from "vitest";
import { CONTRAST_PAIRS, CORE_COLOR_TOKENS, DERIVED_COLOR_TOKENS } from "../../test/token-names.js";
import { PALETTES, THEMES, type Palette, type Theme } from "./palettes.js";

const root = document.documentElement;
const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });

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

/**
 * The sRGB value a token resolves to on an element, read back through a canvas so that every
 * color syntax (hex, color-mix, oklab) ends up as 8-bit RGB.
 */
function resolve(token: string, within: Element = document.body): [number, number, number] {
  const probe = document.createElement("span");
  probe.style.color = `var(--${token})`;
  within.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  if (canvas === null) {
    throw new Error("no 2D canvas");
  }
  canvas.clearRect(0, 0, 1, 1);
  canvas.fillStyle = color;
  canvas.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = canvas.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

/** A token's raw declared value on the root element. */
function declared(token: string): string {
  return getComputedStyle(root).getPropertyValue(`--${token}`).trim();
}

function hex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/** WCAG 2 relative luminance of an sRGB color. */
function luminance(rgb: [number, number, number]): number {
  const [r = 0, g = 0, b = 0] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio between two sRGB colors. */
function contrast(a: [number, number, number], b: [number, number, number]): number {
  const [hi = 0, lo = 0] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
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
