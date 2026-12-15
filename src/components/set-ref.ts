import type { Ref } from "react";

/**
 * Sets a ref of any kind, for components that need the element themselves too.
 *
 * @param ref - The caller's ref, if any.
 * @param value - The element, or `null` when it goes away.
 */
export function setRef<T>(ref: Ref<T> | undefined, value: T | null): void {
  if (typeof ref === "function") {
    ref(value);
  } else if (ref !== null && ref !== undefined) {
    ref.current = value;
  }
}
