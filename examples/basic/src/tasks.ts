/** Made-up tasks for the example's in-page server. Every name here is invented. */

/** One task, as the server sends it. */
export interface Task {
  id: string;
  title: string;
  project: string;
  status: Status;
  priority: Priority;
  notes: string;
  /** The due date, `YYYY-MM-DD`. */
  due: string;
  /** Hours the task should take. */
  estimate: number;
}

export const STATUSES = ["To do", "In progress", "Blocked", "Done"] as const;
export type Status = (typeof STATUSES)[number];

export const PRIORITIES = ["Low", "Normal", "High"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const PROJECTS = [
  "Website refresh",
  "Spring cleaning",
  "Team offsite",
  "Newsletter",
  "Quarterly planning",
  "Garden plan",
  "Photo archive",
  "Book club",
] as const;

/** The made-up "today" that due dates and date filters count from, so results never drift. */
export const TODAY = "2026-12-20";

const VERBS = [
  "Draft",
  "Review",
  "Plan",
  "Order",
  "Sort",
  "Update",
  "Book",
  "Write",
  "Check",
  "Share",
];
const THINGS = [
  "the welcome page",
  "shelf labels",
  "the venue list",
  "the January issue",
  "receipts",
  "seed packets",
  "old albums",
  "the reading list",
  "meeting notes",
  "the storage boxes",
  "the photo captions",
  "the snack rota",
];

const DAY = 24 * 60 * 60 * 1000;

/** A date `days` after `TODAY` (negative for before), as `YYYY-MM-DD`. */
export function dayFrom(days: number): string {
  return new Date(Date.parse(TODAY) + days * DAY).toISOString().slice(0, 10);
}

/** 120 tasks, the same on every load: spread over projects, statuses and the weeks around today. */
export function sampleTasks(): Task[] {
  return Array.from({ length: 120 }, (_, at) => ({
    id: `task-${at + 1}`,
    title: `${VERBS[at % VERBS.length]} ${THINGS[(at * 7) % THINGS.length]}`,
    project: PROJECTS[(at * 3) % PROJECTS.length] ?? "Newsletter",
    status: STATUSES[(at * 5) % STATUSES.length] ?? "To do",
    due: dayFrom(((at * 11) % 45) - 25),
    estimate: [0.5, 1, 2, 3, 5, 8][(at * 13) % 6] ?? 1,
    priority: PRIORITIES[at % PRIORITIES.length] ?? "Normal",
    notes: "",
  }));
}
