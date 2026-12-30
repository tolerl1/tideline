/**
 * An in-page stand-in for an app's server: it searches, filters, sorts and pages the made-up tasks,
 * sums them up for the overview and saves new ones, after a short delay so loading states show.
 * The table itself never does this work.
 */
import type { DataTableFilter, DataTableFilters, DataTableSort } from "@tolerl1/tideline";
import { inDateFilter } from "./dates";
import { PROJECTS, STATUSES, TODAY, dayFrom, sampleTasks, type Priority, type Task } from "./tasks";

/** What the task list asks the server for. */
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

/** How many tasks have each value of a column, for the filter checklists. */
export interface Counts {
  project: { value: string; count: number }[];
  status: { value: string; count: number }[];
}

/** The overview's figures, for one project or all of them. */
export interface Summary {
  open: number;
  done: number;
  blocked: number;
  hoursLeft: number;
  /** Hours of tasks due this week, and how many of them are done. */
  weekHours: number;
  weekHoursDone: number;
  thisWeek: Task[];
  nextWeek: Task[];
}

/** Fetches the tasks due on one day, for one project or all with `null`. */
export async function fetchDueOn(
  day: string,
  project: string | null,
  signal?: AbortSignal,
): Promise<Task[]> {
  await roundTrip(signal);
  return tasks.filter((task) => task.due === day && (project === null || task.project === project));
}

/** A new task, as the form sends it. */
export interface NewTask {
  title: string;
  notes: string;
  project: string;
  priority: Priority;
  due: string;
}

let tasks = sampleTasks();
let added = 0;
/** Called when the next request has failed, so the page's switch can turn itself off. */
let failNext: (() => void) | null = null;

/**
 * Waits 300–600 ms, like a network round trip, and fails if asked to. The request made next is the
 * one that fails, decided as it starts: one still waiting from before never takes the failure. Nor
 * does one given up at once, as React's StrictMode does with the first of each page's in development.
 */
async function roundTrip(signal?: AbortSignal): Promise<void> {
  await Promise.resolve();
  signal?.throwIfAborted();
  const failed = failNext;
  failNext = null;
  await new Promise((done) => setTimeout(done, 300 + Math.random() * 300));
  if (failed !== null) {
    failed();
    throw new Error("The server didn't answer.");
  }
}

/** Whether a value passes one filter. */
function passes(value: unknown, filter: DataTableFilter): boolean {
  if ("contains" in filter) {
    return String(value).toLocaleLowerCase().includes(filter.contains.toLocaleLowerCase());
  }
  if ("values" in filter) {
    return filter.values.includes(String(value));
  }
  if ("preset" in filter) {
    return inDateFilter(String(value), filter, TODAY);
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
 * Makes the next request fail, to show error states, or stops that.
 *
 * @param onFailed - Called once that request has failed; `null` stops it.
 */
export function failNextRequest(onFailed: (() => void) | null): void {
  failNext = onFailed;
}

/** Fetches one page of tasks that match a query. */
export async function fetchTasks(query: TaskQuery, signal?: AbortSignal): Promise<TaskPage> {
  await roundTrip(signal);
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

/** How many tasks have each of a column's values. */
function countBy(key: "project" | "status", values: readonly string[]) {
  return values.map((value) => ({
    value,
    count: tasks.filter((task) => task[key] === value).length,
  }));
}

/** The hours a list of tasks should take. */
function hoursOf(list: Task[]): number {
  return list.reduce((sum, task) => sum + task.estimate, 0);
}

/** Counts every task by project and status, for the filter checklists. */
export function taskCounts(): Counts {
  return { project: countBy("project", PROJECTS), status: countBy("status", STATUSES) };
}

/** Sums up the tasks of one project, or all with `null`. */
export async function fetchSummary(project: string | null, signal?: AbortSignal): Promise<Summary> {
  await roundTrip(signal);
  const mine = tasks.filter((task) => project === null || task.project === project);
  const open = mine.filter((task) => task.status !== "Done");
  const due = (from: number, to: number) =>
    open
      .filter((task) => task.due >= dayFrom(from) && task.due <= dayFrom(to))
      .toSorted((a, b) => a.due.localeCompare(b.due));
  const week = mine.filter((task) => task.due >= dayFrom(0) && task.due <= dayFrom(6));
  return {
    open: open.length,
    done: mine.length - open.length,
    blocked: open.filter((task) => task.status === "Blocked").length,
    hoursLeft: hoursOf(open),
    weekHours: hoursOf(week),
    weekHoursDone: hoursOf(week.filter((task) => task.status === "Done")),
    thisWeek: due(0, 6),
    nextWeek: due(7, 13),
  };
}

/** Saves a new task, to do. */
export async function addTask(task: NewTask): Promise<Task> {
  await roundTrip();
  added += 1;
  const saved: Task = { ...task, id: `new-${added}`, status: "To do", estimate: 1 };
  tasks = [saved, ...tasks];
  return saved;
}

/** Marks tasks done. */
export async function markDone(ids: readonly string[]): Promise<void> {
  await roundTrip();
  tasks = tasks.map((task) =>
    ids.includes(task.id) ? Object.assign({}, task, { status: "Done" }) : task,
  );
}

/** A deleted task and where it was, so Undo can put it back in its place. */
export interface Removed {
  task: Task;
  index: number;
}

/** Deletes tasks, and returns them with their places for Undo. */
export async function deleteTasks(ids: readonly string[]): Promise<Removed[]> {
  await roundTrip();
  const removed = tasks.flatMap((task, index) => (ids.includes(task.id) ? [{ task, index }] : []));
  tasks = tasks.filter((task) => !ids.includes(task.id));
  return removed;
}

/** Puts deleted tasks back where they were. */
export async function restoreTasks(removed: readonly Removed[]): Promise<void> {
  await roundTrip();
  const next = [...tasks];
  for (const { task, index } of removed.toSorted((a, b) => a.index - b.index)) {
    next.splice(index, 0, task);
  }
  tasks = next;
}

/** The fields a bulk edit can change. */
export type TaskChanges = Partial<Pick<Task, "project" | "status" | "priority">>;

/** Saves the same changes to several tasks. */
export async function updateTasks(ids: readonly string[], changes: TaskChanges): Promise<void> {
  await roundTrip();
  tasks = tasks.map((task) => (ids.includes(task.id) ? Object.assign({}, task, changes) : task));
}

/** Puts every task back as it was. */
export function resetTasks(): void {
  tasks = sampleTasks();
}
