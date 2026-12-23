// A tiny CSS reader for tests: enough to list rules and declarations in tideline's own files.
import { readFileSync } from "node:fs";

/** One rule: its selector list and its declarations, in order. */
export interface Rule {
  selectors: string[];
  declarations: Array<[property: string, value: string]>;
}

/** CSS text with comments removed. */
export function stripComments(css: string): string {
  return css.replaceAll(/\/\*[\s\S]*?\*\//g, "");
}

/** The flat rules in a CSS file (no nesting or at-rule blocks are expected in token files). */
export function readRules(path: string): Rule[] {
  return rulesIn(readFileSync(path, "utf8"));
}

/** The flat rules in CSS text. A rule inside an at-rule block comes out as if it were outside. */
export function rulesIn(text: string): Rule[] {
  const css = stripComments(text);
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector = "", body = ""]) => ({
    // Text before a block can include statements such as @import or @custom-variant; keep only
    // what follows the last one.
    selectors: (selector.split(";").at(-1) ?? "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean),
    declarations: body
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const colon = part.indexOf(":");
        return [part.slice(0, colon).trim(), part.slice(colon + 1).trim()] as [string, string];
      }),
  }));
}
