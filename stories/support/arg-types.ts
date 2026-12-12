// Props tables: with TypeScript components, Storybook's docs table prints a union of string
// options as "union". The options are known (Controls offers them), so show them instead.
import type { ArgTypesEnhancer, StrictArgTypes } from "storybook/internal/types";

/**
 * Replaces a "union" type summary with its members, such as `"sm" | "md" | "lg"` or
 * `boolean | "true" | "false"`.
 *
 * @param argTypes - The argTypes Storybook extracted.
 * @returns The same argTypes, with each option list spelled out.
 */
export function spellOutOptions(argTypes: StrictArgTypes): StrictArgTypes {
  return Object.fromEntries(
    Object.entries(argTypes).map(([name, argType]) => {
      const { type, table } = argType;
      const summary = table?.type?.summary === "union" ? optionsOf(type) : undefined;
      if (summary === undefined) {
        return [name, argType];
      }
      return [name, { ...argType, table: { ...table, type: { ...table?.type, summary } } }];
    }),
  );
}

/** A union's members as they'd be written in TypeScript, or nothing if it isn't a union. */
function optionsOf(type: StrictArgTypes[string]["type"]): string | undefined {
  if (type?.name === "enum") {
    return type.value.map((option) => JSON.stringify(option)).join(" | ");
  }
  if (type?.name === "union") {
    return type.value
      .map((member) => (member.name === "other" ? member.value : member.name))
      .join(" | ");
  }
  return undefined;
}

/** The enhancer for `definePreview`; runs after Storybook extracts the props. */
export const spellOutOptionsEnhancer: ArgTypesEnhancer = ({ argTypes }) =>
  spellOutOptions(argTypes);
