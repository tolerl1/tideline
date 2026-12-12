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
  const css = stripComments(readFileSync(path, "utf8"));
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
