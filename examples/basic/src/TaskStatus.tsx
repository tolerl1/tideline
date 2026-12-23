import { Icon } from "@tolerl1/tideline";
import type { Status } from "./tasks";

/** The statuses that are good or bad. The others stay plain. */
export const STATUS_TONES: Partial<Record<Status, "positive" | "warning">> = {
  Done: "positive",
  Blocked: "warning",
};

/**
 * A task's status: with an icon in the status color if it's good or bad. The words keep the color around
 * them, since colored text is too faint on a selected table row.
 */
export function TaskStatus({ status }: { status: Status }) {
  const tone = STATUS_TONES[status];
  return tone === undefined ? (
    status
  ) : (
    <span className="example-status" data-tone={tone}>
      <Icon name={tone === "positive" ? "check" : "alert"} />
      {status}
    </span>
  );
}
