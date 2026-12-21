/**
 * The data table's patterns (F16b): delete with a confirmation and Undo (D-251), and one edit form
 * for any number of rows (D-252). They're app code built from tideline's parts, not part of the
 * package (D-261): copy and adapt them. `docs/guidelines/table-patterns.md` explains them.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Badge,
  Button,
  DataTable,
  Field,
  Icon,
  Input,
  Select,
  Sheet,
  Toast,
  type DataTableColumn,
  type ToastMessage,
} from "../../src/index.js";

/** One trail's latest report. Made up. */
export interface Trail {
  id: string;
  trail: string;
  region: string;
  difficulty: string;
  status: string;
  distance: number;
}

export const TRAILS: readonly Trail[] = [
  {
    id: "p1",
    trail: "Cedar Hollow Loop",
    region: "Foothills",
    difficulty: "Easy",
    status: "Open",
    distance: 4.2,
  },
  {
    id: "p2",
    trail: "Lantern Ridge",
    region: "North Ridge",
    difficulty: "Hard",
    status: "Muddy",
    distance: 7.8,
  },
  {
    id: "p3",
    trail: "Otter Bend",
    region: "River Valley",
    difficulty: "Easy",
    status: "Closed",
    distance: 2.5,
  },
  {
    id: "p4",
    trail: "Fern Gully",
    region: "Foothills",
    difficulty: "Moderate",
    status: "Open",
    distance: 5.1,
  },
  {
    id: "p5",
    trail: "Heron Marsh Boardwalk",
    region: "Lowlands",
    difficulty: "Easy",
    status: "Icy",
    distance: 1.6,
  },
  {
    id: "p6",
    trail: "Granite Steps",
    region: "North Ridge",
    difficulty: "Hard",
    status: "Snow",
    distance: 9.3,
  },
];

const COLUMNS: DataTableColumn<Trail>[] = [
  { key: "trail", label: "Trail", width: 220 },
  { key: "region", label: "Region" },
  { key: "difficulty", label: "Difficulty" },
  { key: "status", label: "Status", cell: (row) => <Badge>{row.status}</Badge> },
  {
    key: "distance",
    label: "Distance",
    type: "number",
    unit: "mi",
    cell: (row) => `${row.distance.toFixed(1)} mi`,
  },
];

/** The fields the edit form changes: the same for one row or many (D-426). */
export const EDIT_FIELDS = [
  { key: "region", label: "Region" },
  { key: "difficulty", label: "Difficulty", options: ["Easy", "Moderate", "Hard"] },
  { key: "status", label: "Status", options: ["Open", "Muddy", "Icy", "Snow", "Closed"] },
] as const satisfies readonly { key: keyof Trail; label: string; options?: readonly string[] }[];

export type EditKey = (typeof EDIT_FIELDS)[number]["key"];
export type Changes = Partial<Record<EditKey, string>>;

/** "Trail" or "trails", with the count where it helps. */
export const words = {
  ask: (count: number): string => (count === 1 ? "Delete this trail?" : `Delete ${count} trails?`),
  deleted: (count: number): string => (count === 1 ? "Trail deleted" : `${count} trails deleted`),
  updated: (count: number): string => (count === 1 ? "1 trail updated" : `${count} trails updated`),
};

/** The value every row shares for a key, or "" when they differ: the field shows "Mixed". */
export function sharedValue(rows: readonly Trail[], key: EditKey): string {
  const first = rows[0]?.[key] ?? "";
  return rows.every((row) => row[key] === first) ? first : "";
}

/**
 * The fields to save: only those changed from what the form started with, and never an empty one,
 * so a "Mixed" field typed in and cleared again, or a text field left empty, saves nothing (D-428).
 */
export function changedFields(
  start: Readonly<Record<EditKey, string>>,
  now: Readonly<Record<EditKey, string>>,
): Changes {
  const changes: Changes = {};
  for (const { key } of EDIT_FIELDS) {
    const value = now[key].trim();
    if (value !== "" && value !== start[key]) {
      changes[key] = value;
    }
  }
  return changes;
}

const PHONE = "(max-width: 600px)";
/** Whether the screen is phone-sized, where the edit form is a bottom sheet (D-426). */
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

/** Asks before deleting: Cancel first and focused; on phones Delete stacks above it (D-251, D-424). */
export function DeleteConfirmation({
  count,
  onCancel,
  onDelete,
}: {
  /** How many rows it would delete, or `null` while it's closed. */
  count: number | null;
  onCancel: () => void;
  onDelete: () => void;
}): React.ReactNode {
  return (
    <Sheet
      open={count !== null}
      onClose={onCancel}
      role="alertdialog"
      title={words.ask(count ?? 1)}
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

/**
 * One form for one row or many, titled "Edit" (D-252): a drawer on wide screens, a bottom sheet on
 * phones (D-426). Fields the rows share show their value; the others are "Mixed".
 */
export function EditRows({
  rows,
  onCancel,
  onSave,
}: {
  /** The rows to edit, or `null` while it's closed. */
  rows: readonly Trail[] | null;
  onCancel: () => void;
  /** Gets only the changed fields. */
  onSave: (changes: Changes) => void;
}): React.ReactNode {
  const phone = usePhone();
  const editing = rows ?? [];
  // Each opening starts again from the rows.
  const opened = useRef(0);
  const last = useRef<readonly Trail[] | null>(null);
  if (rows !== last.current) {
    last.current = rows;
    opened.current += 1;
  }
  return (
    <Sheet
      open={rows !== null}
      onClose={onCancel}
      placement={phone ? "auto" : "end"}
      closeLabel="Close Edit"
      title="Edit"
      // The hint only matters when rows can differ (D-429).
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
          <Button variant="accent" size="lg" type="submit" form={FORM_ID}>
            Save
          </Button>
        </>
      }
    >
      <EditFields key={opened.current} rows={editing} onSave={onSave} />
    </Sheet>
  );
}

const FORM_ID = "edit-trails";

/** The edit form's fields, starting from the rows' shared values. */
function EditFields({
  rows,
  onSave,
}: {
  rows: readonly Trail[];
  onSave: (changes: Changes) => void;
}): React.ReactNode {
  const [start] = useState<Record<EditKey, string>>(() => ({
    region: sharedValue(rows, "region"),
    difficulty: sharedValue(rows, "difficulty"),
    status: sharedValue(rows, "status"),
  }));
  const [values, setValues] = useState(start);
  return (
    <form
      id={FORM_ID}
      style={{ display: "grid", gap: "var(--space-4)" }}
      onSubmit={(event) => {
        event.preventDefault();
        onSave(changedFields(start, values));
      }}
    >
      {EDIT_FIELDS.map((field) => {
        const mixed = start[field.key] === "";
        const change = (value: string): void =>
          setValues((now) => ({ ...now, [field.key]: value }));
        return (
          <Field key={field.key} label={field.label}>
            {"options" in field ? (
              <Select value={values[field.key]} onChange={(event) => change(event.target.value)}>
                {mixed ? <option value="">Mixed</option> : null}
                {field.options.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </Select>
            ) : (
              <Input
                value={values[field.key]}
                placeholder={mixed ? "Mixed" : undefined}
                onChange={(event) => change(event.target.value)}
              />
            )}
          </Field>
        );
      })}
    </form>
  );
}

/** How long the made-up server takes to answer. */
const SERVER_DELAY = 300;

/**
 * A table of trails with both patterns: Delete (row ⋯ and selection) asks, then hides the rows with
 * an Undo toast, and deletes them on the "server" only once the toast goes without Undo (D-427);
 * Edit opens one form and saves only what changed.
 */
export function TrailPatterns({
  initialSelected = [],
  toastDuration = 6000,
  onServer = () => {},
}: {
  initialSelected?: readonly string[];
  /** How long a toast stays, in milliseconds. */
  toastDuration?: number;
  /** Told about every call to the made-up server, for tests. */
  onServer?: (call: { delete: string[] } | { update: string[]; changes: Changes }) => void;
}): React.ReactNode {
  const [stored, setStored] = useState<readonly Trail[]>(TRAILS);
  const [hidden, setHidden] = useState<readonly string[]>([]);
  const [selected, setSelected] = useState<readonly string[]>(initialSelected);
  const [deleting, setDeleting] = useState<readonly string[] | null>(null);
  const [editing, setEditing] = useState<readonly Trail[] | null>(null);
  const [message, setMessage] = useState<ToastMessage | null>(null);
  const server = useRef(onServer);
  server.current = onServer;

  // A hidden delete is carried out when its toast goes without Undo, or another message replaces it.
  const pending = useRef<readonly string[] | null>(null);
  const finishDelete = (): void => {
    const ids = pending.current;
    pending.current = null;
    if (ids === null) {
      return;
    }
    server.current({ delete: [...ids] });
    setStored((rows) => rows.filter((row) => !ids.includes(row.id)));
    setHidden((now) => now.filter((id) => !ids.includes(id)));
  };
  const finishRef = useRef(finishDelete);
  finishRef.current = finishDelete;
  // Leaving the page carries it out too.
  useEffect(() => () => finishRef.current(), []);

  const rows = stored.filter((row) => !hidden.includes(row.id));

  const confirmDelete = (): void => {
    const ids = deleting ?? [];
    // Close the confirmation first; the rows go once it has given focus back (F16a).
    setDeleting(null);
    setTimeout(() => {
      finishDelete();
      pending.current = ids;
      setHidden((now) => [...now, ...ids]);
      setSelected((now) => now.filter((id) => !ids.includes(id)));
      setMessage({
        text: words.deleted(ids.length),
        action: {
          label: "Undo",
          onAction: () => {
            pending.current = null;
            setHidden((now) => now.filter((id) => !ids.includes(id)));
          },
        },
      });
    }, 0);
  };

  const save = (changes: Changes): void => {
    const ids = (editing ?? []).map((row) => row.id);
    setEditing(null);
    // The edit's toast will replace a delete's Undo: carry that delete out now, and take its toast
    // away with it, so there's never an Undo that does nothing.
    if (pending.current !== null) {
      finishDelete();
      setMessage(null);
    }
    if (Object.keys(changes).length === 0) {
      setMessage({ text: "Nothing changed" });
      return;
    }
    server.current({ update: ids, changes });
    setTimeout(() => {
      setStored((all) => all.map((row) => (ids.includes(row.id) ? { ...row, ...changes } : row)));
      setSelected([]);
      setMessage({ text: words.updated(ids.length) });
    }, SERVER_DELAY);
  };

  const byIds = (ids: readonly string[]): Trail[] => rows.filter((row) => ids.includes(row.id));

  return (
    <>
      <DataTable
        label="Trails"
        columns={COLUMNS}
        rows={rows}
        rowKey={(row) => row.id}
        loadingLabel="Loading trails"
        empty={{ title: "No trails left", text: "Undo brings deleted trails back." }}
        selected={selected}
        onSelectionChange={setSelected}
        selectionActions={[
          {
            label: "Edit",
            icon: <Icon name="edit" />,
            onSelect: (chosen) => setEditing(byIds(chosen.map((row) => row.id))),
          },
          {
            label: "Delete",
            icon: <Icon name="trash" />,
            tone: "danger",
            onSelect: (chosen) => setDeleting(chosen.map((row) => row.id)),
          },
        ]}
        rowActions={[
          { label: "Edit", icon: <Icon name="edit" />, onSelect: (row) => setEditing([row]) },
          {
            label: "Delete",
            icon: <Icon name="trash" />,
            tone: "danger",
            onSelect: (row) => setDeleting([row.id]),
          },
        ]}
      />
      <DeleteConfirmation
        count={deleting === null ? null : deleting.length}
        onCancel={() => setDeleting(null)}
        onDelete={confirmDelete}
      />
      <EditRows rows={editing} onCancel={() => setEditing(null)} onSave={save} />
      <Toast
        message={message}
        duration={toastDuration}
        onDismiss={() => {
          finishDelete();
          setMessage(null);
        }}
      />
    </>
  );
}
