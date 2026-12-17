import type { ReactNode } from "react";

/**
 * The asterisk after a required control's label. Screen readers skip it: the control itself says
 * it's required, with `aria-required`.
 *
 * @returns The asterisk.
 */
export function RequiredMark(): ReactNode {
  return (
    <span className="tl-required-mark" aria-hidden="true">
      *
    </span>
  );
}
