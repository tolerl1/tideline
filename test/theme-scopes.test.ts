// Component CSS must follow the nearest data-theme, not the page's (D-050). The only rules that
// may read data-theme are the scope blocks that set component custom properties, dark after light.
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { stripComments } from "./css.js";

const src = join(import.meta.dirname, "..", "src");
const LIGHT = ':where(:root, [data-theme="light"])';
const DARK = ':where([data-theme="dark"])';

/** The problems with how a stylesheet reads data-theme; empty when it follows the pattern. */
export function themeScopeProblems(css: string): string[] {
  const problems: string[] = [];
  let seenLight = false;
  for (const [, rawSelector = "", body = ""] of stripComments(css).matchAll(
    /([^{}]+)\{([^{}]*)\}/g,
  )) {
    const selector = rawSelector.replaceAll(/\s+/g, " ").trim();
    if (!selector.includes("data-theme")) {
      continue;
    }
    if (selector !== LIGHT && selector !== DARK) {
      problems.push(`reads data-theme outside a scope block: ${selector}`);
      continue;
    }
    if (selector === LIGHT) {
      seenLight = true;
    } else if (!seenLight) {
      problems.push("the dark scope block comes before the light one");
    }
    const properties = body
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => part.slice(0, part.indexOf(":")).trim());
    for (const property of properties.filter((name) => !name.startsWith("--tl-"))) {
      problems.push(`a scope block sets ${property}; it may set only --tl-* properties`);
    }
  }
  return problems;
}

describe("the theme-scope guard", () => {
  it("allows scope blocks that set component properties, dark after light", () => {
    const css = `${LIGHT} { --tl-x: var(--muted); }\n${DARK} { --tl-x: var(--card); }`;
    expect(themeScopeProblems(css)).toEqual([]);
  });

  it("flags page-level mode selectors, wrong order and other properties", () => {
    expect(themeScopeProblems('[data-theme="dark"] .tl-x:hover { color: var(--card); }')).toEqual([
      'reads data-theme outside a scope block: [data-theme="dark"] .tl-x:hover',
    ]);
    expect(themeScopeProblems(`${DARK} { --tl-x: 1; }\n${LIGHT} { --tl-x: 2; }`)).toEqual([
      "the dark scope block comes before the light one",
    ]);
    expect(themeScopeProblems(`${LIGHT} { color: var(--card); }`)).toEqual([
      "a scope block sets color; it may set only --tl-* properties",
    ]);
  });
});

describe("component stylesheets", () => {
  const files = globSync("components/**/*.css", { cwd: src });

  it("exist", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)("%s reads data-theme only through scope blocks", (file) => {
    expect(themeScopeProblems(readFileSync(join(src, file), "utf8"))).toEqual([]);
  });
});
