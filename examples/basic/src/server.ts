/**
 * An in-page stand-in for an app's server: it searches, filters, sorts and pages the made-up tasks
 * after a short delay, so the table's loading states show. The table itself never does this work.
 */
import type { DataTableFilter, DataTableFilters, DataTableSort } from "@tolerl1/tideline";
import { PROJECTS, STATUSES, TODAY, sampleTasks, type Task } from "./tasks";

/** What the page asks the server for. */
export interface TaskQuery {
  search: string;
  filters: DataTableFilters;
  sort: DataTableSort | null;
  offset: number;
  limit: number;
}

/** One page of matching tasks, with how many match in all. */
export interface TaskPage {
  rows: Task[];
  total: number;
}

/** How many tasks have each value of a column, for the filter checklists, and the hours left. */
export interface Counts {
  project: { value: string; count: number }[];
  status: { value: string; count: number }[];
  hoursLeft: number;
}

const DAY = 24 * 60 * 60 * 1000;
let tasks = sampleTasks();
/** Called when the next request has failed, so the page's switch can turn itself off. */
let failNext: (() => void) | null = null;

/** Waits 300–600 ms, like a network round trip. */
function delay(): Promise<void> {
  return new Promise((done) => setTimeout(done, 300 + Math.random() * 300));
}

/** Whether a value passes one filter. Date presets count back from the made-up today. */
function passes(value: unknown, filter: DataTableFilter): boolean {
  if ("contains" in filter) {
    return String(value).toLocaleLowerCase().includes(filter.contains.toLocaleLowerCase());
  }
  if ("values" in filter) {
    return filter.values.includes(String(value));
  }
  if ("preset" in filter) {
    const date = String(value);
    if (filter.preset === "month") {
      return date.slice(0, 7) === TODAY.slice(0, 7);
    }
    const days = (Date.parse(TODAY) - Date.parse(date)) / DAY;
    return days >= 0 && days < (filter.preset === "last7" ? 7 : 14);
  }
  const number = Number(value);
  return (filter.min ?? -Infinity) <= number && number <= (filter.max ?? Infinity);
}

/** Compares two tasks by a column, in a direction. */
function compare(a: Task, b: Task, sort: DataTableSort): number {
  const left: unknown = Reflect.get(a, sort.key);
  const right: unknown = Reflect.get(b, sort.key);
  const order =
    typeof left === "number" && typeof right === "number"
      ? left - right
      : String(left).localeCompare(String(right));
  return sort.direction === "ascending" ? order : -order;
}

/**
 * Makes the next request fail, to show the table's error state, or stops that.
 *
 * @param onFailed - Called once that request has failed; `null` stops it.
 */
export function failNextRequest(onFailed: (() => void) | null): void {
  failNext = onFailed;
}

/** Fetches one page of tasks that match a query. */
export async function fetchTasks(query: TaskQuery): Promise<TaskPage> {
  await delay();
  if (failNext !== null) {
    const failed = failNext;
    failNext = null;
    failed();
    throw new Error("The server didn't answer.");
  }
  const matches = tasks.filter(
    (task) =>
      passes(task.title, { contains: query.search }) &&
      Object.entries(query.filters).every(([key, filter]) =>
        passes(Reflect.get(task, key), filter),
      ),
  );
  const { sort } = query;
  const sorted = sort === null ? matches : matches.toSorted((a, b) => compare(a, b, sort));
  return { rows: sorted.slice(query.offset, query.offset + query.limit), total: sorted.length };
}

/** Counts every task by project and status. */
export function fetchCounts(): Counts {
  const count = (key: "project" | "status", values: readonly string[]) =>
    values.map((value) => ({ value, count: tasks.filter((task) => task[key] === value).length }));
  const hoursLeft = tasks
    .filter((task) => task.status !== "Done")
    .reduce((sum, task) => sum + task.estimate, 0);
  return { project: count("project", PROJECTS), status: count("status", STATUSES), hoursLeft };
}

/** Marks tasks done. */
export async function markDone(ids: readonly string[]): Promise<void> {
  await delay();
  tasks = tasks.map((task) =>
    ids.includes(task.id) ? Object.assign({}, task, { status: "Done" }) : task,
  );
}

/** Puts every task back as it was. */
export function resetTasks(): void {
  tasks = sampleTasks();
}
