/**
 * The stories' made-up "server": it searches and filters sample rows as an app's server would,
 * since the table itself never does (D-219). Tested in `test/sample-server.test.ts`.
 */
import type {
  DataTableDatePreset,
  DataTableFilter,
  DataTableFilters,
} from "../../src/components/data-table/DataTable.js";

/** The made-up "today" the sample server counts dates back from, in its own time zone (D-351). */
export const TODAY = "2026-12-20";
const DAY = 24 * 60 * 60 * 1000;

/** Whether a text contains a part, ignoring case. */
function has(text: string, part: string): boolean {
  return text.toLocaleLowerCase().includes(part.toLocaleLowerCase());
}

/** Whether a date (`YYYY-MM-DD`) falls in a preset span, counted back from `TODAY`. */
export function inPreset(date: string, preset: DataTableDatePreset): boolean {
  if (preset === "month") {
    return date.slice(0, 7) === TODAY.slice(0, 7);
  }
  const days = (Date.parse(TODAY) - Date.parse(date)) / DAY;
  return days >= 0 && days < (preset === "last7" ? 7 : 14);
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
    return inPreset(String(value), filter.preset);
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
