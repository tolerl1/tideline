// A palette is token values only: its file sets the core colors under its own selectors.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_PALETTE, PALETTES } from "../src/index.js";
import { readRules } from "./css.js";
import { CORE_COLOR_TOKENS } from "./token-names.js";

const dir = join(import.meta.dirname, "..", "src", "tokens", "palettes");
const files = readdirSync(dir).filter((file) => file.endsWith(".css"));

describe("palette files", () => {
  it("match the palette names exported from JS", () => {
    expect(files.map((file) => file.replace(/\.css$/, "")).toSorted()).toEqual(
      [...PALETTES].toSorted(),
    );
  });

  describe.each(PALETTES)("%s.css", (palette) => {
    const rules = readRules(join(dir, `${palette}.css`));
    const own = `[data-palette="${palette}"]`;

    it("has one light rule and one dark rule", () => {
      expect(rules).toHaveLength(2);
      expect(rules[0]?.selectors).toContain(own);
      expect(rules[1]?.selectors).toContain(`${own}[data-theme="dark"]`);
    });

    it("uses only its own selectors, plus the root fallback for the default palette", () => {
      const allowed = [own, `${own}[data-theme="dark"]`];
      if (palette === DEFAULT_PALETTE) {
        allowed.push(":where(:root)", ':where(:root[data-theme="dark"])');
      }
      const foreign = rules.flatMap((rule) => rule.selectors).filter((s) => !allowed.includes(s));
      expect(foreign).toEqual([]);
    });

    it.each([0, 1])("declares exactly the core color tokens in rule %i", (index) => {
      const declared = (rules[index]?.declarations ?? []).map(([property]) => property);
      expect(declared.filter((property) => property !== "color-scheme").toSorted()).toEqual(
        CORE_COLOR_TOKENS.map((token) => `--${token}`).toSorted(),
      );
      expect(declared).toContain("color-scheme");
    });
  });
});
