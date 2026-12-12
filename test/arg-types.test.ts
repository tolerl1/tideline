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
