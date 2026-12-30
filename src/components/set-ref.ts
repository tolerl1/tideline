import { useCallback, type Ref, type RefCallback, type RefObject } from "react";

/**
 * Gives an element to a ref of any kind.
 *
 * @param ref - The caller's ref, if any.
 * @param element - The element.
 * @returns What takes it away again: the caller's own cleanup where its callback returned one, as React
 *   does since 19, or `null` in the ref.
 */
function giveTo<T>(ref: Ref<T> | undefined, element: T): () => void {
  if (typeof ref === "function") {
    const cleanup = ref(element);
    return typeof cleanup === "function" ? cleanup : () => void ref(null);
  }
  if (ref === null || ref === undefined) {
    return () => undefined;
  }
  ref.current = element;
  return () => {
    ref.current = null;
  };
}

/**
 * One ref for a component that needs its element itself and passes it to the caller too.
 *
 * @param own - The component's own ref.
 * @param ref - The caller's ref, if any.
 * @returns The ref to put on the element.
 */
export function useMergedRef<T>(own: RefObject<T | null>, ref: Ref<T> | undefined): RefCallback<T> {
  return useCallback(
    (element: T | null) => {
      own.current = element;
      if (element === null) {
        return undefined;
      }
      const takeAway = giveTo(ref, element);
      return () => {
        own.current = null;
        takeAway();
      };
    },
    [own, ref],
  );
}
