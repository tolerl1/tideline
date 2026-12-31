// Props tables: with TypeScript components, Storybook's docs table prints a union of string
// options as "union". The options are known (Controls offers them), so show them instead. Every
// optional prop accepts `undefined` for `exactOptionalPropertyTypes` (D-618), so strip `undefined`
// from the table's type and keep Storybook's Controls working.
import type { ArgTypesEnhancer, StrictArgTypes } from "storybook/internal/types";

type SBType = NonNullable<StrictArgTypes[string]["type"]>;
type SBTypeWithRaw = SBType & { raw?: string };

const isUndefined = (member: SBType): boolean =>
  member.name === "other" && member.value === "undefined";

/** Removes a trailing `| undefined` and one pair of outer parentheses left by it. */
function cleanRaw(raw: string): string {
  const without = raw
    .replace(/\s*\|\s*undefined\s*$/, "")
    .replace(/^\s*\|\s*/, "")
    .replaceAll(/\s+/g, " ")
    .trim();
  if (without.startsWith("(") && without.endsWith(")")) {
    let depth = 0;
    let wrapsAll = true;
    for (let i = 0; i < without.length - 1; i++) {
      if (without[i] === "(") depth++;
      else if (without[i] === ")") depth--;
      if (depth === 0) {
        wrapsAll = false;
        break;
      }
    }
    if (wrapsAll) {
      return without.slice(1, -1);
    }
  }
  return without;
}

/**
 * Replaces a "union" type summary with its members, such as `"sm" | "md" | "lg"` or
 * `boolean | "true" | "false"`, stripping `undefined` from optional props so both the table and
 * Controls stay clean (D-618).
 *
 * @param argTypes - The argTypes Storybook extracted.
 * @returns The same argTypes, with each option list spelled out and trailing `undefined` removed.
 */
export function spellOutOptions(argTypes: StrictArgTypes): StrictArgTypes {
  return Object.fromEntries(
    Object.entries(argTypes).map(([name, argType]) => {
      const { type, table } = argType;
      if (type === undefined) {
        return [name, argType];
      }
      const nextType = unwrapUndefined(type);
      const changed = nextType !== type;
      const summary =
        table?.type?.summary === "union" || changed ? summaryOf(nextType, type) : undefined;
      if (!changed && summary === undefined) {
        return [name, argType];
      }
      return [
        name,
        {
          ...argType,
          type: nextType,
          table: {
            ...table,
            type: {
              ...table?.type,
              ...(summary === undefined ? {} : { summary }),
            },
          },
        },
      ];
    }),
  );
}

/** Drops `undefined` from a union and unwraps it when only one member remains. */
function unwrapUndefined(type: SBType): SBType {
  if (type.name !== "union") {
    return type;
  }
  const rest = type.value.filter((member) => !isUndefined(member));
  if (rest.length === type.value.length) {
    return type;
  }
  if (rest.length === 1 && rest[0] !== undefined) {
    return type.required === undefined ? rest[0] : { ...rest[0], required: type.required };
  }
  return { ...type, value: rest };
}

/** A type's readable summary for Storybook's props table. */
function summaryOf(type: SBType, original: SBType): string | undefined {
  if (type.name === "enum") {
    const values = type.value.filter((option) => option !== undefined);
    return values.map((option) => JSON.stringify(option)).join(" | ");
  }
  if (type.name === "union") {
    const raw = (type as SBTypeWithRaw).raw;
    if (
      raw !== undefined &&
      type.value.some((m) => m.name === "other" && (m.value === "literal" || m.value === "unknown"))
    ) {
      return cleanRaw(raw);
    }
    return type.value
      .map((member) => {
        if (member.name === "other") {
          return (member as SBTypeWithRaw).raw ?? member.value;
        }
        return member.name;
      })
      .join(" | ");
  }
  if (type.name === "other") {
    const raw = (type as SBTypeWithRaw).raw;
    if (raw !== undefined) {
      return cleanRaw(raw);
    }
    if (type.value === "unknown") {
      const originalRaw = original.raw;
      if (originalRaw !== undefined) {
        return cleanRaw(originalRaw);
      }
    }
    return type.value;
  }
  return type.name;
}

/** The enhancer for `definePreview`; runs after Storybook extracts the props. */
export const spellOutOptionsEnhancer: ArgTypesEnhancer = ({ argTypes }) =>
  spellOutOptions(argTypes);
