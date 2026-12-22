// The stacked layout's filter chips (D-237, D-395): one per filter that's on, under the search field.
// A tap removes that filter at once.
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { moveFocus } from "../focus.js";
import { Icon } from "../icon/Icon.js";

/** One chip: its filter's column key and what it reads, such as "Region: North". */
export interface Chip {
  key: string;
  text: string;
}

/** Props for `FilterChips`. */
interface FilterChipsProps {
  chips: Chip[];
  /** The group's name. */
  label: string;
  /** A chip's name, such as "Remove Region: North". */
  removeLabel: (chip: string) => string;
  /** Turns a filter off. */
  onRemove: (key: string) => void;
  /** Where focus goes once the last chip has gone: the filter button. */
  onEmptied: () => void;
}

/**
 * The chips. Kept mounted while it has none, so focus can move on when the last one goes.
 *
 * @param props - See `FilterChipsProps`.
 * @returns The chips, or nothing.
 */
export function FilterChips({
  chips,
  label,
  removeLabel,
  onRemove,
  onEmptied,
}: FilterChipsProps): ReactNode {
  const box = useRef<HTMLDivElement>(null);
  /**
   * The chip being removed, and where focus goes once it has gone. Forgotten when focus leaves that chip
   * first: the app may drop the filter much later, or never (D-435).
   */
  const moving = useRef<{ from: string; to: string | null } | null>(null);
  const keys = chips.map((chip) => chip.key).join("\n");
  useLayoutEffect(() => {
    const move = moving.current;
    if (move === null || chips.some((chip) => chip.key === move.from)) {
      return;
    }
    moving.current = null;
    const next =
      move.to === null
        ? null
        : box.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(move.to)}"]`);
    if (next === null || next === undefined) {
      onEmptied();
    } else {
      moveFocus(next);
    }
    // Only a change in the chips can finish a move.
  }, [keys]);

  if (chips.length === 0) {
    return null;
  }
  return (
    <div ref={box} role="group" aria-label={label} className="tl-data-table__chips">
      {chips.map((chip, at) => (
        <button
          key={chip.key}
          type="button"
          data-key={chip.key}
          aria-label={removeLabel(chip.text)}
          className="tl-data-table__chip"
          onBlur={(event) => {
            // Only the window lost focus: the chip still has it.
            if (document.activeElement !== event.currentTarget) {
              moving.current = null;
            }
          }}
          onClick={(event) => {
            // Safari doesn't focus a clicked button; with focus here, its leaving shows too.
            moveFocus(event.currentTarget, { preventScroll: true });
            moving.current = {
              from: chip.key,
              to: chips[at + 1]?.key ?? chips[at - 1]?.key ?? null,
            };
            onRemove(chip.key);
          }}
        >
          <span className="tl-data-table__chip-face">
            <span className="tl-data-table__chip-text">{chip.text}</span>
            <Icon name="close" />
          </span>
        </button>
      ))}
    </div>
  );
}
