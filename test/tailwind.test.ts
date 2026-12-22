// The optional Tailwind theme maps every tideline token it should, and only tokens that exist.
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readRules, stripComments } from "./css.js";
import { CORE_COLOR_TOKENS, DERIVED_COLOR_TOKENS } from "./token-names.js";

const src = join(import.meta.dirname, "..", "src");
const theme = readRules(join(src, "tailwind.css")).find((rule) =>
  rule.selectors.some((selector) => selector.startsWith("@theme")),
);
const entries = new Map(theme?.declarations ?? []);

/** The scale tokens and their values: `base.css`, and the shadows in `semantic.css`. */
const scales = new Map(
  ["base.css", "semantic.css"].flatMap((file) =>
    readRules(join(src, "tokens", file)).flatMap((rule) => rule.declarations),
  ),
);

/** The breakpoints in a file's tokens. */
const breakpointsIn = (from: ReadonlyMap<string, string>): Record<string, string> =>
  Object.fromEntries([...from].filter(([name]) => name.startsWith("--breakpoint-")));

/** Every custom property the token files declare. */
const declaredTokens = new Set(
  globSync("tokens/**/*.css", { cwd: src }).flatMap((file) =>
    [...stripComments(readFileSync(join(src, file), "utf8")).matchAll(/(--[\w-]+)\s*:/g)].map(
      ([, name = ""]) => name,
    ),
  ),
);

describe("tailwind.css", () => {
  it("is an inline reference theme, so Tailwind emits no copies of the variables", () => {
    expect(theme?.selectors).toEqual(["@theme inline reference"]);
  });

  it("maps every color token to a --color-* entry", () => {
    const tokens = [...CORE_COLOR_TOKENS, ...DERIVED_COLOR_TOKENS].filter(
      (token) => token !== "shadow-color",
    );
    const unmapped = tokens.filter(
      (token) => entries.get(`--color-${token}`) !== `var(--${token})`,
    );
    expect(unmapped).toEqual([]);
  });

  it("maps every font, type size, radius and shadow token under its own name", () => {
    const names = [...scales.keys()].filter((name) => /^--(font|text|radius|shadow)-/.test(name));
    for (const kind of ["font", "text", "radius", "shadow"]) {
      expect(names.some((name) => name.startsWith(`--${kind}-`))).toBe(true);
    }
    // Tailwind has its own rounded-full, and --shadow-color is a color, not a shadow.
    const unmapped = names.filter(
      (name) =>
        !["--radius-full", "--shadow-color"].includes(name) && entries.get(name) !== `var(${name})`,
    );
    expect(unmapped).toEqual([]);
  });

  it("repeats the 4px spacing unit and the breakpoints, which can't be variables", () => {
    expect(entries.get("--spacing")).toBe(scales.get("--space-1"));
    expect(Object.keys(breakpointsIn(scales)).length).toBeGreaterThan(0);
    expect(breakpointsIn(entries)).toEqual(breakpointsIn(scales));
  });

  it("refers only to tokens that exist", () => {
    const referenced = [...entries.values()].flatMap((value) =>
      [...value.matchAll(/var\((--[\w-]+)\)/g)].map(([, name = ""]) => name),
    );
    expect(referenced.length).toBeGreaterThan(0);
    expect(referenced.filter((name) => !declaredTokens.has(name))).toEqual([]);
  });
});
