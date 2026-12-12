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

  it("maps fonts, type sizes, radius and shadows to the tideline tokens", () => {
    const names = [
      "--font-sans",
      "--font-mono",
      "--text-xs",
      "--text-base",
      "--text-3xl",
      "--radius-sm",
      "--radius-2xl",
      "--shadow-sm",
      "--shadow-lg",
    ];
    expect(names.filter((name) => entries.get(name) !== `var(${name})`)).toEqual([]);
  });

  it("uses the 4px spacing unit and literal breakpoints", () => {
    expect(entries.get("--spacing")).toBe("0.25rem");
    expect(entries.get("--breakpoint-sm")).toBe("601px");
    expect(entries.get("--breakpoint-md")).toBe("761px");
    expect(entries.get("--breakpoint-lg")).toBe("1001px");
  });

  it("refers only to tokens that exist", () => {
    const referenced = [...entries.values()].flatMap((value) =>
      [...value.matchAll(/var\((--[\w-]+)\)/g)].map(([, name = ""]) => name),
    );
    expect(referenced.length).toBeGreaterThan(0);
    expect(referenced.filter((name) => !declaredTokens.has(name))).toEqual([]);
  });
});
