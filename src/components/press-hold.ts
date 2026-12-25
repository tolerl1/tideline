// Keeps a message that a press brings up from moving what's being pressed (D-598).
import { useCallback, useEffect, useRef, useState } from "react";

/** What `usePressHold` gives a message. */
interface PressHold {
  /** Whether the message takes no room yet: draw it with `data-held`. */
  held: boolean;
  /** Call as the message comes up: it's held if a press is under way. */
  hold: () => void;
}

/**
 * A press elsewhere leaves a field, and a message drawn then would push what's pressed out from under the
 * mouse before it's let go, which loses the click. So such a message is held until the press is over.
 *
 * @returns Whether to hold the message, and what to call as it comes up.
 */
export function usePressHold(): PressHold {
  const pressing = useRef(false);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    const stop = new AbortController();
    const options = { capture: true, signal: stop.signal };
    let timer = 0;
    const over = (): void => {
      window.clearTimeout(timer);
      // The click comes right after the release.
      timer = window.setTimeout(() => {
        pressing.current = false;
        setHeld(false);
      });
    };
    document.addEventListener(
      "pointerdown",
      () => {
        window.clearTimeout(timer);
        pressing.current = true;
      },
      options,
    );
    // A press that opens the browser's own menu may never say it ended: the menu or the next key does.
    for (const end of ["pointerup", "pointercancel", "contextmenu", "keydown"]) {
      document.addEventListener(end, over, options);
    }
    return () => {
      window.clearTimeout(timer);
      stop.abort();
    };
  }, []);
  const hold = useCallback(() => setHeld(pressing.current), []);
  return { held, hold };
}
