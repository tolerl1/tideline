// Props tables: with TypeScript components, Storybook's docs table prints a union of string
// options as "union". The options are known (Controls offers them), so show them instead.
import type { ArgTypesEnhancer, StrictArgTypes } from "storybook/internal/types";

/**
 * Replaces a "union" type summary with the options themselves, such as `"sm" | "md" | "lg"`.
 *
 * @param argTypes - The argTypes Storybook extracted.
 * @returns The same argTypes, with each option list spelled out.
 */
export function spellOutOptions(argTypes: StrictArgTypes): StrictArgTypes {
  return Object.fromEntries(
    Object.entries(argTypes).map(([name, argType]) => {
      const { type, table } = argType;
      if (type?.name !== "enum" || table?.type?.summary !== "union") {
        return [name, argType];
      }
      const summary = type.value.map((option) => JSON.stringify(option)).join(" | ");
      return [name, { ...argType, table: { ...table, type: { ...table.type, summary } } }];
    }),
  );
}

/** The enhancer for `definePreview`; runs after Storybook extracts the props. */
export const spellOutOptionsEnhancer: ArgTypesEnhancer = ({ argTypes }) =>
  spellOutOptions(argTypes);
