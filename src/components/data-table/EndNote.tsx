// The DataTable's end note for endless scroll: what's loaded, "Loading more…", or Try again when
// more rows couldn't load (D-335, D-336). The app's server sends the rows (D-219).
import type { ReactNode, Ref } from "react";
import { Button } from "../button/Button.js";
import type { DataTableFooterText } from "./footer-text.js";

/** Where a request for more rows stands. */
export type MoreStatus = "idle" | "waiting" | "failed";

/** Props for `EndNote`. */
interface EndNoteProps {
  /** The note, which the table watches to know the end is near. */
  ref: Ref<HTMLDivElement>;
  /** The rows loaded. */
  shown: number;
  /** The matching rows on the server, never fewer than `shown`. */
  total: number;
  status: MoreStatus;
  text: DataTableFooterText;
  /** Asks for the rows again after a failure. */
  onRetry: (button: HTMLButtonElement) => void;
}

/**
 * The line below the rows, inside the table's box.
 *
 * @param props - See `EndNoteProps`.
 * @returns The note.
 */
export function EndNote({ ref, shown, total, status, text, onRetry }: EndNoteProps): ReactNode {
  const words =
    status === "waiting"
      ? text.loadingMore
      : status === "failed"
        ? text.loadMoreFailed
        : shown >= total
          ? text.everything(shown, total)
          : text.loaded(shown, total);
  return (
    <div ref={ref} className="tl-data-table__end">
      {/* Heard as it changes; Try again stays out of it (D-336). */}
      <span aria-live="polite" aria-atomic="true">
        {words}
      </span>
      {status === "failed" ? (
        <Button variant="outline" size="sm" onClick={(event) => onRetry(event.currentTarget)}>
          {text.tryAgain}
        </Button>
      ) : null}
    </div>
  );
}
