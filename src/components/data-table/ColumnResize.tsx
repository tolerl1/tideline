import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";

/** How far one arrow key moves a column's edge, in px (D-370). */
const STEP = 16;

interface ColumnResizeProps {
  /** The handle's name, such as "Resize Trail column". */
  label: string;
  /** The column's width now, in px, if it has been measured. */
  width: number | undefined;
  min: number;
  max: number;
  /** A drag starts: returns the column's width then, after fixing every column's width. */
  onStart: () => number;
  /** The width while dragging, already inside the limits. */
  onDrag: (width: number) => void;
  /** The drag ends: report what it came to. */
  onEnd: () => void;
  /** The drag was cancelled: put the width back. */
  onCancel: () => void;
  /** An arrow key: widen (positive) or narrow (negative) by this much. */
  onStep: (by: number) => void;
  /** Enter or a double-click: fit the column to its content. */
  onFit: () => void;
}

/** Whether an element lays out right to left. */
const rtl = (element: Element): boolean => getComputedStyle(element).direction === "rtl";

/**
 * A column's resize handle, on its heading's end edge: drag it, or focus it and use the arrow keys
 * (D-224, D-369, D-370). A touch never drags it (D-367).
 *
 * @param props - Its name, the column's width and limits, and what each change calls.
 * @returns The handle.
 */
export function ColumnResize({
  label,
  width,
  min,
  max,
  onStart,
  onDrag,
  onEnd,
  onCancel,
  onStep,
  onFit,
}: ColumnResizeProps): ReactNode {
  /** The drag under way: its pointer, where it started, the width then, and whether it changed. */
  const drag = useRef<{
    pointer: number;
    x: number;
    width: number;
    sign: number;
    moved: boolean;
  } | null>(null);
  const cancel = useRef(onCancel);
  cancel.current = onCancel;
  // The handle can go in the middle of a drag, such as when the table turns narrow and stacks its
  // rows: the drag ends with it, or its widths would stand in for the saved ones from then on.
  useEffect(
    () => () => {
      if (drag.current !== null) {
        drag.current = null;
        cancel.current();
      }
    },
    [],
  );
  /** Ends the drag without a change, if it's this pointer's. */
  const onLost = (event: PointerEvent<HTMLDivElement>): void => {
    if (drag.current?.pointer === event.pointerId) {
      drag.current = null;
      delete event.currentTarget.dataset["dragging"];
      onCancel();
    }
  };
  return (
    // A focusable separator is the ARIA way to move a boundary: it isn't an interactive element in
    // HTML, so the lint rule doesn't know it.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={width === undefined ? undefined : Math.round(width)}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      className="tl-data-table__resize"
      onPointerDown={(event) => {
        if (event.button !== 0 || event.pointerType === "touch" || drag.current !== null) {
          return;
        }
        // No text selection while dragging.
        event.preventDefault();
        const handle = event.currentTarget;
        handle.setPointerCapture(event.pointerId);
        handle.dataset["dragging"] = "";
        drag.current = {
          pointer: event.pointerId,
          x: event.clientX,
          width: onStart(),
          sign: rtl(handle) ? -1 : 1,
          moved: false,
        };
      }}
      onPointerMove={(event) => {
        const now = drag.current;
        if (now?.pointer === event.pointerId) {
          const next = Math.min(
            max,
            Math.max(min, Math.round(now.width + (event.clientX - now.x) * now.sign)),
          );
          now.moved ||= next !== now.width;
          onDrag(next);
        }
      }}
      onPointerUp={(event) => {
        const done = drag.current;
        if (done?.pointer === event.pointerId) {
          drag.current = null;
          delete event.currentTarget.dataset["dragging"];
          // A press with no change, such as a click, saves nothing and fixes no widths.
          if (done.moved) {
            onEnd();
          } else {
            onCancel();
          }
        }
      }}
      onPointerCancel={onLost}
      // After a lift there's no drag left to end: this is for a pointer that goes without one.
      onLostPointerCapture={onLost}
      onDoubleClick={onFit}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          onFit();
          return;
        }
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
          return;
        }
        event.preventDefault();
        // The arrows follow the edge on screen: in right-to-left text the end is on the left.
        const wider = (event.key === "ArrowRight") !== rtl(event.currentTarget);
        onStep(wider ? STEP : -STEP);
      }}
    />
  );
}
