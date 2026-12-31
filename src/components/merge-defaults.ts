/**
 * Copies `defaults` and applies each defined value from `overrides`, so an explicit `undefined`
 * keeps the default, just like leaving the property out.
 *
 * @param defaults - The default values.
 * @param overrides - The app's values, if any.
 * @returns The merged object.
 */
export function mergeDefaults<T extends object>(
  defaults: T,
  overrides: { [K in keyof T]?: T[K] | undefined } | undefined,
): T {
  const merged = { ...defaults };
  if (overrides === undefined) {
    return merged;
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) {
      Reflect.set(merged, key, value);
    }
  }
  return merged;
}
