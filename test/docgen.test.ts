// Storybook's props tables come from react-docgen. Check it reads each component's props, with
// descriptions, options and defaults, so the catalog's tables aren't silently empty.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "react-docgen";
import { describe, expect, it } from "vitest";

const src = join(import.meta.dirname, "..", "src");

/** The props react-docgen finds in a component file. */
function propsOf(
  file: string,
): Record<string, { description: string; default?: string; type?: string }> {
  const [doc] = parse(readFileSync(join(src, file), "utf8"), { filename: file });
  return Object.fromEntries(
    Object.entries(doc?.props ?? {}).map(([name, prop]) => [
      name,
      {
        description: prop.description ?? "",
        ...(prop.defaultValue ? { default: String(prop.defaultValue.value) } : {}),
        ...(prop.tsType ? { type: "raw" in prop.tsType ? prop.tsType.raw : prop.tsType.name } : {}),
      },
    ]),
  );
}

describe("Button's props table", () => {
  const props = propsOf("components/button/Button.tsx");

  it("lists every documented prop with a description", () => {
    expect(Object.keys(props)).toEqual([
      "variant",
      "size",
      "iconStart",
      "iconEnd",
      "iconOnly",
      "type",
    ]);
    expect(Object.entries(props).filter(([, prop]) => prop.description === "")).toEqual([]);
  });

  it("shows the options and defaults", () => {
    expect(props["variant"]?.default).toBe('"primary"');
    expect(props["variant"]?.type?.replaceAll(/\s+/g, " ")).toBe(
      '| "primary" | "accent" | "outline" | "secondary" | "ghost" | "danger" | "link"',
    );
    expect(props["size"]).toMatchObject({ default: '"md"', type: '"xs" | "sm" | "md" | "lg"' });
    expect(props["iconOnly"]?.default).toBe("false");
    expect(props["type"]?.default).toBe('"button"');
  });
});
