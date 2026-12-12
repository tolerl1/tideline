// Props tables spell out a prop's options instead of printing "union".
import { describe, expect, it } from "vitest";
import { spellOutOptions } from "../stories/support/arg-types.js";

describe("spellOutOptions", () => {
  it("replaces a union summary with the options", () => {
    const result = spellOutOptions({
      size: {
        name: "size",
        type: { name: "enum", value: ["sm", "md"] },
        table: { type: { summary: "union" } },
      },
    });
    expect(result["size"]?.table?.type?.summary).toBe('"sm" | "md"');
  });

  it("spells out a union that mixes types and literals", () => {
    const result = spellOutOptions({
      invalid: {
        name: "aria-invalid",
        type: {
          name: "union",
          value: [
            { name: "boolean" },
            { name: "other", value: '"true"' },
            { name: "other", value: '"false"' },
          ],
        },
        table: { type: { summary: "union" } },
      },
    });
    expect(result["invalid"]?.table?.type?.summary).toBe('boolean | "true" | "false"');
  });

  it("leaves every other type alone", () => {
    const argTypes = {
      icon: { name: "icon", type: { name: "other" as const, value: "ReactNode" } },
      label: {
        name: "label",
        type: { name: "string" as const },
        table: { type: { summary: "string" } },
      },
    };
    expect(spellOutOptions(argTypes)).toEqual(argTypes);
  });
});
