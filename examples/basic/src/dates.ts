/**
 * What a server does with a DataTable's date filter. The table sends a preset's name, never dates, so
 * the server works out the days from its own today, which is one of them. Custom dates come as plain
 * `YYYY-MM-DD` days, both included. Whatever an app saves, such as in an address, comes back here
 * unchecked, so this checks it.
 */

const DAY = 24 * 60 * 60 * 1000;

/** How many days back and ahead each preset reaches, today included. */
const SPANS = new Map<string, [back: number, ahead: number]>([
  ["last7", [6, 0]],
  ["last14", [13, 0]],
  ["last30", [29, 0]],
  ["next7", [0, 6]],
  ["next30", [0, 29]],
]);

/** Whether a value is a real day, `YYYY-MM-DD`. */
export function isDay(text: unknown): text is string {
  if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return false;
  }
  const at = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === text;
}

/**
 * Whether a date passes a date filter.
 *
 * @param date - The row's date, `YYYY-MM-DD`.
 * @param filter - The filter as the table sent it, or as the app saved it.
 * @param today - The server's today, `YYYY-MM-DD`.
 * @returns Whether to keep the row. An end that's missing or isn't a real day is no limit, and a
 *   preset this server doesn't know keeps no rows.
 */
export function inDateFilter(
  date: string,
  filter: { preset: string; from?: unknown; to?: unknown },
  today: string,
): boolean {
  if (filter.preset === "custom") {
    const { from, to } = filter;
    return (!isDay(from) || date >= from) && (!isDay(to) || date <= to);
  }
  if (filter.preset === "month") {
    return date.slice(0, 7) === today.slice(0, 7);
  }
  const span = SPANS.get(filter.preset);
  if (span === undefined) {
    return false;
  }
  const days = Math.round((Date.parse(date) - Date.parse(today)) / DAY);
  return days >= -span[0] && days <= span[1];
}
