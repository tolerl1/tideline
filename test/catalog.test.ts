// The catalog's guideline pages render the Markdown in docs/guidelines/, so there is one source.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");

describe("the color guideline page", () => {
  it("renders docs/guidelines/color.md itself", () => {
    const page = readFileSync(join(root, "stories", "guidelines", "color.mdx"), "utf8");
    expect(page).toContain('import guide from "../../docs/guidelines/color.md?raw";');
    expect(page).toContain("<Markdown>{guide}</Markdown>");
    expect(page).toContain('<Meta title="Guidelines/Color" />');
  });
});
