import { Button, Field, FieldGroup, Select, Sheet } from "@tolerl1/tideline";
import { useRef, useState, useSyncExternalStore } from "react";
import type { TaskChanges } from "../server";
import { PRIORITIES, PROJECTS, STATUSES, type Task } from "../tasks";

/** Asks before deleting tasks: Cancel first and focused; on phones Delete stacks above it. */
export function DeleteTasks({
  count,
  onCancel,
  onDelete,
}: {
  /** How many tasks it would delete, or `null` while it's closed. */
  count: number | null;
  onCancel: () => void;
  onDelete: () => void;
}) {
  return (
    <Sheet
      open={count !== null}
      onClose={onCancel}
      role="alertdialog"
      title={count === 1 ? "Delete this task?" : `Delete ${count ?? 0} tasks?`}
      description="You can undo this right after it's deleted."
      actions={
        <>
          <Button variant="outline" size="lg" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="danger" size="lg" onClick={onDelete}>
            Delete
          </Button>
        </>
      }
    />
  );
}

const FIELDS = [
  { key: "project", label: "Project", options: PROJECTS },
  { key: "status", label: "Status", options: STATUSES },
  { key: "priority", label: "Priority", options: PRIORITIES },
] as const;

type Key = (typeof FIELDS)[number]["key"];
type Values = Record<Key, string>;

/** The value every task shares for a key, or "" when they differ: the field shows "Mixed". */
function shared(tasks: readonly Task[], key: Key): string {
  const first = tasks[0]?.[key] ?? "";
  return tasks.every((task) => task[key] === first) ? first : "";
}

const PHONE = "(max-width: 600px)";
/** Whether the screen is phone-sized, where the edit form is a bottom sheet. */
function usePhone(): boolean {
  return useSyncExternalStore(
    (changed) => {
      const query = matchMedia(PHONE);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => matchMedia(PHONE).matches,
  );
}

/**
 * One form for one task or many, titled "Edit": a drawer on wide screens, a bottom sheet on phones.
 * Fields the tasks share show their value; the others are "Mixed". Only changed fields are saved.
 */
export function EditTasks({
  tasks,
  onCancel,
  onSave,
}: {
  /** The tasks to edit, or `null` while it's closed. */
  tasks: readonly Task[] | null;
  onCancel: () => void;
  /** Gets only the changed fields. */
  onSave: (changes: TaskChanges) => void;
}) {
  const phone = usePhone();
  const editing = tasks ?? [];
  // Each opening starts again from the tasks.
  const opened = useRef(0);
  const last = useRef<readonly Task[] | null>(null);
  if (tasks !== last.current) {
    last.current = tasks;
    opened.current += 1;
  }
  return (
    <Sheet
      open={tasks !== null}
      onClose={onCancel}
      placement={phone ? "auto" : "end"}
      closeLabel="Close Edit"
      title="Edit"
      description={
        editing.length > 1
          ? 'Only the fields you change are saved. "Mixed" means the rows have different values.'
          : undefined
      }
      actions={
        <>
          <Button variant="outline" size="lg" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="accent" size="lg" type="submit" form="edit-tasks">
            Save
          </Button>
        </>
      }
    >
      <EditFields key={opened.current} tasks={editing} onSave={onSave} />
    </Sheet>
  );
}

function EditFields({
  tasks,
  onSave,
}: {
  tasks: readonly Task[];
  onSave: (changes: TaskChanges) => void;
}) {
  const [start] = useState<Values>(() => ({
    project: shared(tasks, "project"),
    status: shared(tasks, "status"),
    priority: shared(tasks, "priority"),
  }));
  const [values, setValues] = useState(start);
  return (
    <form
      id="edit-tasks"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(changesFrom(start, values));
      }}
    >
      <FieldGroup>
        {FIELDS.map((field) => (
          <Field key={field.key} label={field.label}>
            <Select
              name={field.key}
              value={values[field.key]}
              onChange={(event) =>
                setValues((now) => ({ ...now, [field.key]: event.target.value }))
              }
            >
              {start[field.key] === "" ? <option value="">Mixed</option> : null}
              {field.options.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </Select>
          </Field>
        ))}
      </FieldGroup>
    </form>
  );
}

/** Only the fields changed from where the form started, and never one left on "Mixed". */
function changesFrom(start: Values, now: Values): TaskChanges {
  const changes: TaskChanges = {};
  const project = PROJECTS.find((value) => value === now.project && value !== start.project);
  const status = STATUSES.find((value) => value === now.status && value !== start.status);
  const priority = PRIORITIES.find((value) => value === now.priority && value !== start.priority);
  if (project !== undefined) {
    changes.project = project;
  }
  if (status !== undefined) {
    changes.status = status;
  }
  if (priority !== undefined) {
    changes.priority = priority;
  }
  return changes;
}
