/**
 * Joins a component's own class with the caller's `className`. An absent or empty caller class
 * adds nothing.
 *
 * @param base - The component's class, such as `tl-card`.
 * @param className - The caller's classes, if any.
 * @returns The class attribute to render.
 */
export function withClass(base: string, className: string | undefined): string {
  return className === undefined || className === "" ? base : `${base} ${className}`;
}
