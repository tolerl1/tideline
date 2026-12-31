// Props tables spell out a prop's options instead of printing "union", and drop `undefined` added
// for `exactOptionalPropertyTypes` (D-618).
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

  it("strips undefined from primitive unions and unwraps the type for Controls", () => {
    const result = spellOutOptions({
      flag: {
        name: "flag",
        type: {
          name: "union",
          required: false,
          value: [{ name: "boolean" }, { name: "other", value: "undefined" }],
        },
        table: { type: { summary: "union" } },
      },
      label: {
        name: "label",
        type: {
          name: "union",
          required: false,
          value: [{ name: "string" }, { name: "other", value: "undefined" }],
        },
        table: { type: { summary: "union" } },
      },
    });
    expect(result["flag"]?.type).toEqual({ name: "boolean", required: false });
    expect(result["flag"]?.table?.type?.summary).toBe("boolean");
    expect(result["label"]?.type).toEqual({ name: "string", required: false });
    expect(result["label"]?.table?.type?.summary).toBe("string");
  });

  it("strips undefined from nested enum unions and preserves Controls", () => {
    const result = spellOutOptions({
      size: {
        name: "size",
        type: {
          name: "union",
          required: false,
          value: [
            { name: "enum", value: ["sm", "md"] },
            { name: "other", value: "undefined" },
          ],
        },
        table: { type: { summary: "union" } },
      },
    });
    expect(result["size"]?.type).toEqual({
      name: "enum",
      value: ["sm", "md"],
      required: false,
    });
    expect(result["size"]?.table?.type?.summary).toBe('"sm" | "md"');
  });

  it("strips undefined from parenthesized function unions and reads raw", () => {
    const type = Object.assign(
      {
        name: "union" as const,
        required: false,
        value: [
          { name: "other" as const, value: "unknown" },
          { name: "other" as const, value: "undefined" },
        ],
      },
      { raw: "(() => void) | undefined" },
    );
    const result = spellOutOptions({
      onDone: {
        name: "onDone",
        type,
        table: { type: { summary: "union" } },
      },
    });
    expect(result["onDone"]?.table?.type?.summary).toBe("() => void");
  });

  it("strips undefined from multi-member unions and Partial generics", () => {
    const result = spellOutOptions({
      invalid: {
        name: "aria-invalid",
        type: {
          name: "union",
          value: [
            { name: "boolean" },
            { name: "other", value: '"true"' },
            { name: "other", value: '"false"' },
            { name: "other", value: "undefined" },
          ],
        },
        table: { type: { summary: "union" } },
      },
      footerText: {
        name: "footerText",
        type: {
          name: "union",
          value: [
            Object.assign(
              { name: "other" as const, value: "Partial" },
              { raw: "Partial<DataTableFooterText>" },
            ),
            { name: "other", value: "undefined" },
          ],
        },
        table: { type: { summary: "union" } },
      },
    });
    expect(result["invalid"]?.table?.type?.summary).toBe('boolean | "true" | "false"');
    expect(result["footerText"]?.table?.type?.summary).toBe("Partial<DataTableFooterText>");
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
