// Resolves the tokens in a real browser for every palette and mode, the way apps will see them.
import "../tokens.css";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CONTRAST_PAIRS, CORE_COLOR_TOKENS, DERIVED_COLOR_TOKENS } from "../../test/token-names.js";
import {
  contrast,
  distance,
  resolveToken as resolve,
  toHex as hex,
  VISIONS,
} from "../../test/color.js";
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

const CHART_COLORS = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"];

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

  it("gives charts their colors, on the page and in a section of its own", () => {
    const own = {
      light: ["#128d8f", "#905ac7", "#7b253b"],
      dark: ["#6ccdd4", "#b992e2", "#a75a6c"],
    }[theme];
    const section = document.createElement("div");
    section.dataset["palette"] = palette;
    section.dataset["theme"] = theme;
    document.body.append(section);
    try {
      select(palette, theme);
      const shown = (within: Element): string[] =>
        CHART_COLORS.map((token) => hex(resolve(token, within)));
      expect(shown(root)).toEqual([hex(resolve("foreground")), hex(resolve("accent")), ...own]);
      const expected = shown(root);
      select("olympic-coast", theme === "light" ? "dark" : "light");
      expect(shown(section)).toEqual(expected);
    } finally {
      section.remove();
    }
  });

  it("keeps the chart colors apart, with red-green color blindness too", () => {
    select(palette, theme);
    const close = VISIONS.flatMap((vision) =>
      CHART_COLORS.flatMap((a, index) =>
        CHART_COLORS.slice(index + 1).map((b) => ({
          pair: `${a} and ${b}, ${vision}`,
          apart: distance(resolve(a), resolve(b), vision),
          minimum: vision === "full color" ? 15 : 8,
        })),
      ),
    ).filter(({ apart, minimum }) => apart < minimum);
    expect(close).toEqual([]);
  });

  // In full color only: with color blindness, wine and positive are 6.7 apart in light mode (D-498).
  it("keeps the chart colors apart from the status colors", () => {
    select(palette, theme);
    const close = CHART_COLORS.flatMap((chart) =>
      ["positive", "warning", "danger"].map((status) => ({
        pair: `${chart} and ${status}`,
        apart: distance(resolve(chart), resolve(status), "full color"),
      })),
    ).filter(({ apart }) => apart < 10);
    expect(close).toEqual([]);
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

describe("the pop-ups' outline (D-599)", () => {
  const MIX = "color-mix(in oklab, var(--border), var(--input) 45%)";
  /** What the outline should be on an element, from the border and input colors there. */
  const wanted = (theme: Theme, within: HTMLElement): string => {
    within.style.setProperty("--wanted", theme === "dark" ? MIX : "var(--border)");
    const color = hex(resolve("wanted", within));
    within.style.removeProperty("--wanted");
    return color;
  };
  let section: HTMLElement;

  beforeEach(() => {
    section = document.createElement("div");
    document.body.append(section);
  });
  afterEach(() => {
    section.remove();
    root.removeAttribute("style");
  });

  it.each(combinations)(
    "is --border in light mode and the mix in dark: %s %s",
    (palette, theme) => {
      select(palette, theme);
      expect(hex(resolve("popover-border"))).toBe(wanted(theme, root));
      expect(hex(resolve("popover-border")) === hex(resolve("border"))).toBe(theme === "light");
    },
  );

  it.each(PALETTES)("is at least 2.2:1 on both surfaces in dark mode: %s", (palette) => {
    select(palette, "dark");
    for (const surface of ["card", "background"]) {
      expect(contrast(resolve("popover-border"), resolve(surface))).toBeGreaterThanOrEqual(2.2);
    }
  });

  it.each(THEMES)("follows an app's own --border and --input in %s mode", (theme) => {
    select("olympic-coast", theme);
    const before = hex(resolve("popover-border"));
    root.style.setProperty("--border", "#806040");
    const bordered = hex(resolve("popover-border"));
    expect(bordered).toBe(wanted(theme, root));
    expect(bordered).not.toBe(before);
    root.style.setProperty("--input", "#d0a070");
    expect(hex(resolve("popover-border"))).toBe(wanted(theme, root));
    expect(hex(resolve("popover-border")) === bordered).toBe(theme === "light");
  });

  it.each(THEMES)("follows them in a %s section of a page in the other mode", (theme) => {
    select("olympic-coast", theme === "dark" ? "light" : "dark");
    section.dataset["palette"] = "puget-sound";
    section.dataset["theme"] = theme;
    const page = hex(resolve("popover-border"));
    section.style.setProperty("--border", "#806040");
    section.style.setProperty("--input", "#d0a070");
    expect(hex(resolve("popover-border", section))).toBe(wanted(theme, section));
    expect(hex(resolve("popover-border"))).toBe(page);
  });

  it.each(THEMES)("gives way to an app's own --popover-border in %s mode", (theme) => {
    const own = document.createElement("style");
    // Before tideline's own styles, where only a stronger selector wins.
    own.textContent = ":root { --popover-border: #ff00ff; }";
    document.head.prepend(own);
    try {
      select("puget-sound", theme);
      expect(hex(resolve("popover-border"))).toBe("#ff00ff");
    } finally {
      own.remove();
    }
  });
});
