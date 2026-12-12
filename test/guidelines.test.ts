// The color guideline documents the same rules and contrast pairs the token tests enforce.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CONTRAST_PAIRS } from "./token-names.js";

const guide = readFileSync(
  join(import.meta.dirname, "..", "docs", "guidelines", "color.md"),
  "utf8",
);

describe("docs/guidelines/color.md", () => {
  it("lists exactly the contrast pairs the browser test checks", () => {
    const rows = [
      ...guide.matchAll(/^\|\s*`--([\w-]+)`\s*\|\s*`--([\w-]+)`\s*\|\s*([\d.]+):1\s*\|$/gm),
    ].map(([, fg, bg, minimum]) => `${fg} on ${bg} at ${minimum}`);
    expect(rows).toEqual(CONTRAST_PAIRS.map(([fg, bg, minimum]) => `${fg} on ${bg} at ${minimum}`));
  });

  it("explains accent, accent-text, on-accent and every status color", () => {
    const tokens = ["accent", "accent-soft", "accent-text", "on-accent", "positive", "warning"];
    const missing = [...tokens, "danger", "info", "info-text"].filter(
      (token) => !guide.includes(`| \`--${token}\``) && !guide.includes(`\`--${token}\` /`),
    );
    expect(missing).toEqual([]);
  });

  it("says selected means the ink inversion, not the accent", () => {
    expect(guide).toContain(
      "Selected means the ink inversion: a `--foreground` fill with `--card` text",
    );
    expect(guide).not.toMatch(/selected (chip|indicators|item)/);
  });

  it("states the two text rules", () => {
    expect(guide).toContain("**Text uses `--accent-text`, never `--accent`.**");
    expect(guide).toContain("**Status text appears on cards, except error text.**");
  });
});
