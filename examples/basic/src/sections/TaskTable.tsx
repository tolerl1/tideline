import {
  DataTable,
  Icon,
  SegmentedControl,
  type DataTableColumn,
  type DataTableFilters,
  type DataTableSort,
} from "@tolerl1/tideline";
import { useEffect, useRef, useState } from "react";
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
  type TaskChanges,
} from "../server";
import type { Task } from "../tasks";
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
    { key: "status", label: "Status", type: "options", options: counts.status },
    { key: "due", label: "Due", type: "date" },
    { key: "estimate", label: "Estimate", type: "number", unit: "h" },
  ];
}

interface TaskTableProps {
  shell: Shell;
}

/** The task table, loading its rows from the in-page server as an app would from its own. */
export function TaskTable({ shell }: TaskTableProps) {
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
  // Which query endless scroll's later rows belong to, so a late answer for an old one is dropped.
  const asked = useRef(0);

  useEffect(() => {
    asked.current += 1;
    setLoading(true);
    setFailed(false);
    const limit = footer === "pager" ? pageSize : LOAD_MORE;
    const offset = footer === "pager" ? (page - 1) * pageSize : 0;
    fetchLatest({ ...query, offset, limit }).then(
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
  }, [query, footer, page, pageSize, version, retries]);

  const ask = (next: Partial<Query>): void => {
    setQuery({ ...query, ...next });
    setPage(1);
  };

  const finish = async (keys: readonly string[]): Promise<void> => {
    try {
      await markDone(keys);
    } catch {
      shell.notify({ text: "The tasks weren't saved. Try again in a moment." });
      return;
    }
    setSelected([]);
    shell.changed();
    shell.notify({
      text: keys.length === 1 ? "Marked 1 task done." : `Marked ${keys.length} tasks done.`,
    });
  };

  // Close the confirmation first, then delete: the table keeps focus when the rows go.
  const remove = async (): Promise<void> => {
    const keys = (deleting ?? []).map((task) => task.id);
    setDeleting(null);
    let removed;
    try {
      removed = await deleteTasks(keys);
    } catch {
      shell.notify({ text: "The tasks weren't deleted. Try again in a moment." });
      return;
    }
    setSelected((now) => now.filter((key) => !keys.includes(key)));
    shell.changed();
    shell.notify({
      text: keys.length === 1 ? "Task deleted" : `${keys.length} tasks deleted`,
      action: {
        label: "Undo",
        onAction: () => {
          void restoreTasks(removed).then(shell.changed, () =>
            shell.notify({ text: "The tasks weren't restored. Try again in a moment." }),
          );
        },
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
    try {
      await updateTasks(keys, changes);
    } catch {
      shell.notify({ text: "The tasks weren't saved. Try again in a moment." });
      return;
    }
    setSelected([]);
    shell.changed();
    shell.notify({ text: keys.length === 1 ? "1 task updated" : `${keys.length} tasks updated` });
  };

  return (
    <div className="example-table">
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
