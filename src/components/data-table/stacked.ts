// What the DataTable's stacked rows show: which columns fill each line (D-372, D-380), and the
// groups `groupBy` makes (D-376, D-384).
import type { ReactNode } from "react";
import type { DataTableStackedText } from "./stacked-text.js";

/** The least a column needs here: its key and its type. */
interface Column {
  key: string;
  type?: "text" | "date" | "number" | "options" | undefined;
}

/** Which columns fill a stacked row's lines, by key (D-372). */
export interface DataTableStacked<Row> {
  /** The first line, which names the row. Default: the first column. */
  primary?: string | undefined;
  /** The second line's columns, joined by " · ". Default: the next two others. */
  secondary?: string[] | undefined;
  /** The value at the row's end. Default: the first number column other than the primary. */
  trailing?: string | undefined;
  /** A decorative icon before the lines, such as one for the record's kind. */
  icon?: ((row: Row) => ReactNode) | undefined;
}

/** The columns that fill each line. */
export interface Lines<C> {
  primary: C | undefined;
  secondary: C[];
  trailing: C | undefined;
}

/**
 * Picks each line's columns. Every column counts, hidden ones too, since the stacked layout has no
 * View menu to show them again (D-380). A key that isn't a column is skipped: an unknown primary or
 * trailing key falls back to its default.
 *
 * @param columns - The table's columns.
 * @param stacked - The app's choices, if any.
 * @param groupBy - The column the rows group by, left out of the default second line.
 * @returns The columns for each line.
 */
export function linesOf<C extends Column>(
  columns: readonly C[],
  stacked:
    | {
        primary?: string | undefined;
        secondary?: string[] | undefined;
        trailing?: string | undefined;
      }
    | undefined,
  groupBy: string | undefined,
): Lines<C> {
  const byKey = (key: string | undefined): C | undefined =>
    key === undefined ? undefined : columns.find((column) => column.key === key);
  const primary = byKey(stacked?.primary) ?? columns[0];
  const trailing =
    byKey(stacked?.trailing) ??
    columns.find((column) => column.type === "number" && column !== primary);
  const secondary =
    stacked?.secondary === undefined
      ? columns
          .filter((column) => column !== primary && column !== trailing && column.key !== groupBy)
          .slice(0, 2)
      : stacked.secondary.flatMap((key) => {
          const column = byKey(key);
          return column === undefined ? [] : [column];
        });
  return { primary, secondary, trailing };
}

/** A run of rows under one heading. */
export interface Group<Row> {
  /** Tells groups apart, even two with the same heading. */
  id: string;
  heading: string;
  rows: { row: Row; at: number }[];
}

/** An ISO date with no time, read as a local day rather than midnight in UTC. */
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Reads a date column's value.
 *
 * @param value - A `Date`, a time in ms or an ISO date string.
 * @returns The date, or `null` when it can't be read.
 */
export function readDate(value: unknown): Date | null {
  let date: Date | null = null;
  if (value instanceof Date) {
    date = new Date(value.getTime());
  } else if (typeof value === "number") {
    date = new Date(value);
  } else if (typeof value === "string") {
    const parts = DATE_ONLY.exec(value);
    date =
      parts === null
        ? new Date(value)
        : new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
  }
  return date === null || Number.isNaN(date.getTime()) ? null : date;
}

/** A local day as a key, such as "2026-11-14" (months from 0). */
function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/**
 * A date group's heading: Today, Yesterday, or the day.
 *
 * @param date - Any time on the day.
 * @param now - The current time.
 * @param text - The words.
 * @returns The heading.
 */
export function dayHeading(date: Date, now: Date, text: DataTableStackedText): string {
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (dayKey(date) === dayKey(now)) {
    return text.today;
  }
  if (dayKey(date) === dayKey(yesterday)) {
    return text.yesterday;
  }
  return text.day(date, date.getFullYear() === now.getFullYear());
}

/**
 * Splits rows into runs with the same heading, in the order given: the table never reorders rows
 * (D-219), so a heading repeats when rows come out of order.
 *
 * @param rows - The rows, in order.
 * @param column - The column they group by.
 * @param valueOf - A row's value under a key, as text.
 * @param rawOf - A row's value under a key, as it is.
 * @param text - The words.
 * @param now - The current time, for Today and Yesterday.
 * @returns The groups.
 */
export function groupRows<Row>(
  rows: readonly Row[],
  column: Column,
  valueOf: (row: Row, key: string) => string,
  rawOf: (row: Row, key: string) => unknown,
  text: DataTableStackedText,
  now: Date,
): Group<Row>[] {
  const groups: Group<Row>[] = [];
  let last: string | null = null;
  rows.forEach((row, at) => {
    let id: string;
    let heading: string;
    if (column.type === "date") {
      const date = readDate(rawOf(row, column.key));
      id = date === null ? "" : dayKey(date);
      heading = date === null ? text.other : dayHeading(date, now, text);
    } else {
      const value = valueOf(row, column.key);
      id = value;
      heading = value === "" ? text.other : value;
    }
    const current = groups.at(-1);
    if (current === undefined || id !== last) {
      groups.push({ id: `${groups.length}:${id}`, heading, rows: [{ row, at }] });
    } else {
      current.rows.push({ row, at });
    }
    last = id;
  });
  return groups;
}
