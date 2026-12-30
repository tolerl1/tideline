import type { ReactNode } from "react";

/**
 * Whether an optional part, such as a hint, an icon or a sheet's actions, has something to show. Empty
 * and whitespace-only strings count as nothing, so form code can clear an error with `""`, and so does
 * `false`, so `canSave && <Button>` leaves no empty box behind.
 *
 * @param node - The part's content.
 * @returns Whether to show it.
 */
export function hasContent(node: ReactNode): boolean {
  if (typeof node === "string") {
    return node.trim() !== "";
  }
  return node !== undefined && node !== null && node !== false;
}
