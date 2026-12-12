// theme-boot.js runs before any app code, as a plain classic script, so it can't import the
// runtime's constants: check that its copies match.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_PALETTE, DEFAULT_STORAGE_KEY, PALETTES } from "../src/index.js";

const boot = readFileSync(join(import.meta.dirname, "..", "src", "theme", "theme-boot.js"), "utf8");

/** The value of `var <name> = <value>;` in the boot script, parsed as JSON. */
function constant(name: string): unknown {
  const match = new RegExp(`var ${name} = (.+);`).exec(boot);
  return JSON.parse(match?.[1] ?? "null");
}

describe("theme-boot.js", () => {
  it("is a standalone classic script: no imports, exports or module syntax", () => {
    expect(boot).not.toMatch(/^\s*(?:import|export)\s/m);
    expect(boot).not.toMatch(/\bimport\(|import\.meta/);
    expect(boot.trim()).toMatch(/^\/\/[\s\S]*\(function \(\) \{[\s\S]*\}\)\(\);$/);
  });

  it("uses the runtime's default key, palette list and default palette", () => {
    expect(constant("defaultKey")).toBe(DEFAULT_STORAGE_KEY);
    expect(constant("palettes")).toEqual([...PALETTES]);
    expect(constant("defaultPalette")).toBe(DEFAULT_PALETTE);
  });
});
