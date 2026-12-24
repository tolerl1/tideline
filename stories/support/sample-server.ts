/**
 * The stories' made-up "server": it searches and filters sample rows as an app's server would,
 * since the table itself never does (D-219). Tested in `test/sample-server.test.ts`.
 */
import type { DataTableDatePreset, DataTableFilter, DataTableFilters } from "../../src/index.js";

/** The made-up "today" the sample server counts dates from, in its own time zone (D-351). */
export const TODAY = "2026-12-20";
const DAY = 24 * 60 * 60 * 1000;

/** Whether a text contains a part, ignoring case. */
function has(text: string, part: string): boolean {
  return text.toLocaleLowerCase().includes(part.toLocaleLowerCase());
}

/** Whether a text is a real day, `YYYY-MM-DD`: a saved address can hold anything (D-533). */
function isDay(text: unknown): text is string {
  if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return false;
  }
  const at = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === text;
}

/** How many days back each "last" preset reaches, and how many ahead each "next" one, today included. */
const SPANS: Partial<Record<DataTableDatePreset, [back: number, ahead: number]>> = {
  last7: [6, 0],
  last14: [13, 0],
  last30: [29, 0],
  next7: [0, 6],
  next30: [0, 29],
};

/**
 * Whether a date (`YYYY-MM-DD`) falls in a preset span, counted from `TODAY`, which is one of its
 * days (D-529). A preset the server doesn't know keeps no rows, and neither does Custom dates, which
 * needs its ends: see `inDates`.
 */
export function inPreset(date: string, preset: DataTableDatePreset): boolean {
  if (preset === "month") {
    return date.slice(0, 7) === TODAY.slice(0, 7);
  }
  const span = SPANS[preset];
  if (span === undefined) {
    return false;
  }
  const days = Math.round((Date.parse(date) - Date.parse(TODAY)) / DAY);
  return days >= -span[0] && days <= span[1];
}

/**
 * Whether a date falls in custom dates, both ends included. An end that's missing, or isn't a real
 * day, is no limit (D-528, D-533).
 */
export function inDates(date: string, from: unknown, to: unknown): boolean {
  return (!isDay(from) || date >= from) && (!isDay(to) || date <= to);
}

/** Whether a row's value passes one filter. */
export function passes(value: unknown, filter: DataTableFilter): boolean {
  if ("contains" in filter) {
    return has(String(value), filter.contains);
  }
  if ("values" in filter) {
    return filter.values.includes(String(value));
  }
  if ("preset" in filter) {
    return filter.preset === "custom"
      ? inDates(String(value), filter.from, filter.to)
      : inPreset(String(value), filter.preset);
  }
  const number = Number(value);
  return (filter.min ?? -Infinity) <= number && number <= (filter.max ?? Infinity);
}

/**
 * Searches and filters rows, as an app's server would.
 *
 * @param rows - Every row on the "server".
 * @param searchKey - The key whose text a search looks in.
 * @param search - Text that value must contain, ignoring case.
 * @param filters - The filters that are on, by column key.
 * @returns The matching rows, in their order.
 */
export function matching<Row extends object>(
  rows: readonly Row[],
  searchKey: keyof Row,
  search: string,
  filters: DataTableFilters,
): Row[] {
  return rows.filter(
    (row) =>
      has(String(row[searchKey]), search) &&
      Object.entries(filters).every(([key, filter]) => passes(Reflect.get(row, key), filter)),
  );
}
