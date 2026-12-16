// Hover looks stay on after a tap on a touch screen, so component CSS may only use `:hover` where
// the device can hover (D-140). Whatever reacts to hover must also show a press.
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { stripComments } from "./css.js";

const src = join(import.meta.dirname, "..", "src");

/** Every selector in a stylesheet, with the at-rules around it. */
function selectorsOf(css: string): { selector: string; within: string[] }[] {
  const found: { selector: string; within: string[] }[] = [];
  const open: string[] = [];
  let text = "";
  for (const character of stripComments(css)) {
    if (character === "{") {
      const prelude = (text.split(";").at(-1) ?? "").replaceAll(/\s+/g, " ").trim();
      if (!prelude.startsWith("@")) {
        found.push({ selector: prelude, within: [...open] });
      }
      open.push(prelude);
      text = "";
    } else if (character === "}") {
      open.pop();
      text = "";
    } else {
      text += character;
    }
  }
  return found;
}

/** A media query that only matches where the device can hover, alone or with other conditions. */
const HOVERS = /^@media (\([\w-]+: [\w-]+\) and )*\(hover: hover\)$/;

/** The problems with how a stylesheet uses `:hover`; empty when it follows the rule. */
function hoverProblems(css: string): string[] {
  const rules = selectorsOf(css);
  const problems = rules
    .filter(({ selector }) => selector.includes(":hover"))
    .filter(({ within }) => !within.some((rule) => HOVERS.test(rule)))
    .map(({ selector }) => `hovers on touch screens: ${selector}`);
  const classesWith = (state: string): string[] =>
    rules
      .filter(({ selector }) => selector.includes(state))
      .flatMap(({ selector }) => selector.match(/\.tl-[\w-]+/g) ?? []);
  const pressed = new Set(classesWith(":active"));
  const missing = new Set(classesWith(":hover").filter((name) => !pressed.has(name)));
  return [...problems, ...[...missing].map((name) => `has no pressed look: ${name}`)];
}

describe("the hover guard", () => {
  const pressed = ".tl-a:active { color: var(--foreground); }";

  it("allows hover where the device can hover, with a pressed look", () => {
    const css = `@media (hover: hover) { .tl-a:hover { color: var(--accent); } } ${pressed}`;
    expect(hoverProblems(css)).toEqual([]);
  });

  it("flags hover anywhere else, high-contrast blocks and combined selectors included", () => {
    for (const css of [
      `.tl-a:hover { color: var(--accent); } ${pressed}`,
      `@media (forced-colors: active) { .tl-a:hover { color: Highlight; } } ${pressed}`,
      `@media not (hover: hover) { .tl-a:hover { top: 0; } } ${pressed}`,
      `@media (hover: hover), (width > 0) { .tl-a:hover { top: 0; } } ${pressed}`,
      ".tl-a:is(:hover, :active) { color: var(--accent); }",
      `@media (hover: hover) { .tl-b { top: 0; } } .tl-a:hover { top: 0; } ${pressed}`,
    ]) {
      expect(hoverProblems(css)).toHaveLength(1);
    }
  });

  it("flags a hover look with no pressed look", () => {
    const css = "@media (hover: hover) { .tl-a:hover { color: var(--accent); } }";
    expect(hoverProblems(css)).toEqual(["has no pressed look: .tl-a"]);
  });

  it("finds nothing in tideline's own CSS", () => {
    const files = globSync("**/*.css", { cwd: src });
    expect(files.length).toBeGreaterThan(10);
    const found = files.flatMap((file) =>
      hoverProblems(readFileSync(join(src, file), "utf8")).map((problem) => `${file}: ${problem}`),
    );
    expect(found).toEqual([]);
  });
});
