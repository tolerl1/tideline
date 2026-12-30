import {
  Alert,
  Button,
  DataTable,
  Icon,
  SegmentedControl,
  type DataTableColumn,
  type DataTableFilters,
  type DataTableSort,
} from "@tolerl1/tideline";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { Shell } from "../App";
import { latestOnly } from "../latest";
import {
  deleteTasks,
  fetchTasks,
  markDone,
  restoreTasks,
  taskCounts,
  updateTasks,
  type Counts,
  type Removed,
  type TaskChanges,
} from "../server";
import { TODAY, type Task } from "../tasks";
import { TaskStatus } from "../TaskStatus";
import { DeleteTasks, EditTasks } from "./TaskActions";

/** Only the latest query's answer lands, so typing quickly never shows an older result. */
const fetchLatest = latestOnly(fetchTasks);

/** How many rows endless scroll asks for at a time. */
const LOAD_MORE = 50;

type Footer = "pager" | "scroll";

interface Query {
  search: string;
  filters: DataTableFilters;
  sort: DataTableSort | null;
}

/** The table's columns, with the server's counts in the checklists. */
function columnsFor(counts: Counts): DataTableColumn<Task>[] {
  return [
    { key: "title", label: "Task", filter: true },
    { key: "project", label: "Project", type: "options", options: counts.project },
    {
      key: "status",
      label: "Status",
      type: "options",
      options: counts.status,
      cell: (task) => <TaskStatus status={task.status} />,
    },
    // Due dates are mostly ahead: the filter looks ahead, and the column starts soonest first.
    { key: "due", label: "Due", type: "date", dates: "future" },
    {
      key: "estimate",
      label: "Estimate",
      type: "number",
      unit: "h",
      cell: (task) => `${task.estimate} h`,
    },
  ];
}

interface TaskTableProps {
  shell: Shell;
  /** The page's title, which takes focus when the failure's Alert goes with the button pressed. */
  heading: RefObject<HTMLHeadingElement | null>;
}

/** A change that didn't reach the server, and a way to try it again if its button is gone. */
interface Failure {
  title: string;
  retry?: () => void;
}

/** The task table, loading its rows from the in-page server as an app would from its own. */
export function TaskTable({ shell, heading }: TaskTableProps) {
  const { version } = shell;
  const [query, setQuery] = useState<Query>({
    search: "",
    filters: {},
    sort: { key: "due", direction: "ascending" },
  });
  const [footer, setFooter] = useState<Footer>("pager");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [rows, setRows] = useState<Task[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retries, setRetries] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [deleting, setDeleting] = useState<readonly Task[] | null>(null);
  const [editing, setEditing] = useState<readonly Task[] | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const alert = useRef<HTMLDivElement>(null);
  // Which query endless scroll's later rows belong to, so a late answer for an old one is dropped.
  const asked = useRef(0);

  useEffect(() => {
    asked.current += 1;
    setLoading(true);
    setFailed(false);
    const limit = footer === "pager" ? pageSize : LOAD_MORE;
    const offset = footer === "pager" ? (page - 1) * pageSize : 0;
    const stop = new AbortController();
    fetchLatest({ ...query, offset, limit }, stop.signal).then(
      (answer) => {
        setRows(answer.rows);
        setTotal(answer.total);
        setLoading(false);
      },
      () => {
        setFailed(true);
        setLoading(false);
      },
    );
    return () => stop.abort();
  }, [query, footer, page, pageSize, version, retries]);

  // Any change that worked, a new task or a reset included: the last failure no longer applies, nor does
  // its way to try again.
  useEffect(() => setFailure(null), [version]);

  // A change can start far down the page: bring what went wrong into view.
  useEffect(() => {
    if (failure !== null) {
      alert.current?.scrollIntoView({ block: "nearest" });
    }
  }, [failure]);

  const dismiss = (): void => {
    setFailure(null);
    heading.current?.focus();
  };

  /** Before a new try, so the same failure is announced again. A failed Undo keeps its way back. */
  const starting = (): void => setFailure((now) => (now?.retry === undefined ? null : now));

  const ask = (next: Partial<Query>): void => {
    setQuery({ ...query, ...next });
    setPage(1);
  };

  const finish = async (keys: readonly string[]): Promise<void> => {
    starting();
    try {
      await markDone(keys);
    } catch {
      setFailure({ title: "The tasks weren't marked done" });
      return;
    }
    setSelected([]);
    shell.changed();
    shell.notify({
      text: keys.length === 1 ? "Marked 1 task done." : `Marked ${keys.length} tasks done.`,
    });
  };

  const restore = async (removed: readonly Removed[]): Promise<void> => {
    try {
      await restoreTasks(removed);
    } catch {
      // Undo went with its toast, so the Alert has the way to try again.
      setFailure({
        title: "The deleted tasks weren't restored",
        retry: () => {
          dismiss();
          void restore(removed);
        },
      });
      return;
    }
    shell.changed();
  };

  // Close the confirmation first, then delete: the table keeps focus when the rows go.
  const remove = async (): Promise<void> => {
    const keys = (deleting ?? []).map((task) => task.id);
    setDeleting(null);
    let removed;
    starting();
    try {
      removed = await deleteTasks(keys);
    } catch {
      setFailure({ title: "The tasks weren't deleted" });
      return;
    }
    setSelected((now) => now.filter((key) => !keys.includes(key)));
    shell.changed();
    shell.notify({
      text: keys.length === 1 ? "Task deleted" : `${keys.length} tasks deleted`,
      action: {
        label: "Undo",
        onAction: () => void restore(removed),
      },
    });
  };

  const save = async (changes: TaskChanges): Promise<void> => {
    const keys = (editing ?? []).map((task) => task.id);
    setEditing(null);
    if (Object.keys(changes).length === 0) {
      shell.notify({ text: "Nothing changed" });
      return;
    }
    starting();
    try {
      await updateTasks(keys, changes);
    } catch {
      setFailure({ title: "The tasks weren't updated" });
      return;
    }
    setSelected([]);
    shell.changed();
    shell.notify({ text: keys.length === 1 ? "1 task updated" : `${keys.length} tasks updated` });
  };

  return (
    <div className="example-table">
      {failure === null ? null : (
        <Alert
          ref={alert}
          tone="danger"
          title={failure.title}
          actions={
            <>
              {failure.retry === undefined ? null : (
                <Button variant="outline" onClick={failure.retry}>
                  Try again
                </Button>
              )}
              <Button variant="ghost" onClick={dismiss}>
                Dismiss
              </Button>
            </>
          }
        >
          The server didn't answer. Try again in a moment.
        </Alert>
      )}
      <SegmentedControl
        legend="Rows load"
        options={[
          { value: "pager", label: "By page" },
          { value: "scroll", label: "As you scroll" },
        ]}
        value={footer}
        onChange={(value) => {
          setFooter(value === "scroll" ? "scroll" : "pager");
          setPage(1);
        }}
      />
      <DataTable
        label="Tasks"
        // The checklists' counts come from the server too; they change only with the tasks.
        columns={columnsFor(taskCounts())}
        rows={rows}
        rowKey={(task) => task.id}
        loading={loading}
        loadingLabel="Loading tasks"
        empty={{ title: "No tasks yet", text: "Tasks you add show here." }}
        error={
          failed
            ? {
                title: "Tasks didn't load",
                text: "The server didn't answer. Try again in a moment.",
                retryLabel: "Try again",
              }
            : null
        }
        onRetry={() => setRetries((count) => count + 1)}
        searchLabel="Search tasks"
        search={query.search}
        onSearchChange={(search) => ask({ search })}
        filters={query.filters}
        onFiltersChange={(filters) => ask({ filters })}
        // The example's own today, for Due's custom dates; an app without a made-up one leaves it out.
        dateOptions={{ today: TODAY }}
        sort={query.sort}
        onSortChange={(sort) => ask({ sort })}
        // Phones page with the floating capsule; wide screens keep the full pager.
        footer={footer === "pager" ? { wide: "pager", phone: "capsule" } : footer}
        total={total}
        page={page}
        onPageChange={setPage}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        onLoadMore={async ({ offset, limit }) => {
          const mine = asked.current;
          const answer = await fetchTasks({ ...query, offset, limit });
          if (mine === asked.current) {
            setRows((shown) => [...shown.slice(0, offset), ...answer.rows]);
            setTotal(answer.total);
          }
        }}
        loadMoreSize={LOAD_MORE}
        selected={selected}
        onSelectionChange={setSelected}
        selectionActions={[
          {
            label: "Mark done",
            icon: <Icon name="check" />,
            onSelect: (chosen) => finish(chosen.map((task) => task.id)),
          },
          { label: "Edit", icon: <Icon name="edit" />, onSelect: setEditing },
          { label: "Delete", icon: <Icon name="trash" />, tone: "danger", onSelect: setDeleting },
        ]}
        rowActions={[
          {
            label: "Mark done",
            icon: <Icon name="check" />,
            onSelect: (task) => finish([task.id]),
          },
          { label: "Edit", icon: <Icon name="edit" />, onSelect: (task) => setEditing([task]) },
          {
            label: "Delete",
            icon: <Icon name="trash" />,
            tone: "danger",
            onSelect: (task) => setDeleting([task]),
          },
        ]}
        settingsKey="tideline-example.tasks"
      />
      <DeleteTasks
        count={deleting === null ? null : deleting.length}
        onCancel={() => setDeleting(null)}
        onDelete={() => void remove()}
      />
      <EditTasks
        tasks={editing}
        onCancel={() => setEditing(null)}
        onSave={(changes) => void save(changes)}
      />
    </div>
  );
}
