import type { ReactNode } from "react";

/**
 * Whether a hint or error has something to show. Empty and whitespace-only strings count as
 * nothing, so form code can clear an error with `""`.
 *
 * @param node - The hint, error or label.
 * @returns Whether to show it.
 */
export function hasContent(node: ReactNode): boolean {
  if (typeof node === "string") {
    return node.trim() !== "";
  }
  return node !== undefined && node !== null && node !== false;
}
