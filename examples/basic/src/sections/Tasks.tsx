import {
  Alert,
  Button,
  ChoiceChipGroup,
  DateField,
  Field,
  FieldGroup,
  Icon,
  Input,
  Menu,
  Popover,
  Select,
  Sheet,
  Textarea,
  Tooltip,
} from "@tolerl1/tideline";
import { useRef, useState, type FormEvent, type RefObject } from "react";
import type { Shell } from "../App";
import { addTask, resetTasks } from "../server";
import { PRIORITIES, PROJECTS, TODAY, dayFrom, type Priority } from "../tasks";
import { TaskTable } from "./TaskTable";

/** Marks a field as its sheet's starting place: React's `autoFocus` does nothing in a sheet. */
const startHere = (field: HTMLInputElement | null): void => field?.setAttribute("autofocus", "");

/** The new task form's sheet: a title (required), notes, a project, a priority and a due date. */
function NewTaskSheet({
  open,
  onClose,
  failed,
  setFailed,
  shell,
}: {
  open: boolean;
  onClose: () => void;
  /** Whether the last save failed: the page says so too, for a sheet closed before it did. */
  failed: boolean;
  setFailed: (failed: boolean) => void;
  shell: Shell;
}) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [project, setProject] = useState<string>(PROJECTS[0]);
  const [priority, setPriority] = useState<Priority>("Normal");
  const [due, setDue] = useState(dayFrom(7));
  const [error, setError] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const dueField = useRef<HTMLInputElement>(null);
  /** Counts the times the form closed: a new Due field each time drops text that wasn't a date. */
  const [closed, setClosed] = useState(0);

  const finish = (): void => {
    setTitle("");
    setNotes("");
    setClosed((count) => count + 1);
    setError(undefined);
    setFailed(false);
    onClose();
  };
  /** Closed while the task is being saved, the form keeps its answers, in case that fails. */
  const close = saving ? onClose : finish;

  const save = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (saving) {
      return;
    }
    if (title.trim() === "") {
      setError("Give the task a title.");
      event.currentTarget.querySelector<HTMLInputElement>('input[name="title"]')?.focus();
      return;
    }
    // The form checks itself (`noValidate`), so it asks the field: text that isn't a date isn't saved.
    if (dueField.current?.checkValidity() === false) {
      dueField.current.focus();
      return;
    }
    setFailed(false);
    setSaving(true);
    try {
      await addTask({ title: title.trim(), notes, project, priority, due });
    } catch {
      setSaving(false);
      setFailed(true);
      return;
    }
    setSaving(false);
    finish();
    shell.changed();
    // Toasts wait for the sheet: this one shows once it has closed.
    shell.notify({ text: `Added "${title.trim()}".` });
  };

  return (
    <Sheet
      open={open}
      onClose={close}
      title="New task"
      actions={
        <>
          <Button variant="outline" size="lg" onClick={close}>
            Cancel
          </Button>
          <Button variant="accent" size="lg" type="submit" form="new-task" disabled={saving}>
            {saving ? "Saving…" : "Add task"}
          </Button>
        </>
      }
    >
      <form id="new-task" noValidate onSubmit={(event) => void save(event)}>
        <FieldGroup>
          {failed ? (
            <Alert tone="danger" title="The task wasn't saved">
              Your answers are still here. Try again in a moment.
            </Alert>
          ) : null}
          <p className="example-required">* Required</p>
          <Field label="Title" required error={error}>
            <Input
              ref={startHere}
              name="title"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setError(undefined);
              }}
            />
          </Field>
          <Field label="Notes" hint="Optional.">
            <Textarea
              name="notes"
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </Field>
          <FieldGroup columns={[1, 1]}>
            <Field label="Project">
              <Select
                name="project"
                value={project}
                onChange={(event) => setProject(event.target.value)}
              >
                {PROJECTS.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Due">
              <DateField
                key={closed}
                ref={dueField}
                name="due"
                today={TODAY}
                value={due}
                onChange={setDue}
              />
            </Field>
          </FieldGroup>
          <ChoiceChipGroup
            legend="Priority"
            options={PRIORITIES.map((value) => ({ value, label: value }))}
            value={priority}
            onChange={(value) => setPriority(PRIORITIES.find((each) => each === value) ?? "Normal")}
          />
        </FieldGroup>
      </form>
    </Sheet>
  );
}

/** Asks before putting the sample tasks back, since that drops every change. */
function ResetTasks({
  open,
  onCancel,
  onReset,
}: {
  open: boolean;
  onCancel: () => void;
  onReset: () => void;
}) {
  return (
    <Sheet
      open={open}
      onClose={onCancel}
      role="alertdialog"
      title="Reset the sample tasks?"
      description="Tasks you added go, and your changes to the others are lost."
      actions={
        <>
          <Button variant="outline" size="lg" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="danger" size="lg" onClick={onReset}>
            Reset
          </Button>
        </>
      }
    />
  );
}

/** The task list, with a way to add tasks and a few page actions. */
export function Tasks({
  shell,
  heading,
}: {
  shell: Shell;
  heading: RefObject<HTMLHeadingElement | null>;
}) {
  const [adding, setAdding] = useState(false);
  const [unsaved, setUnsaved] = useState(false);
  const [resetting, setResetting] = useState(false);
  return (
    <section className="example-section" aria-labelledby="tasks-heading">
      <header className="example-header">
        <h1 id="tasks-heading" ref={heading} tabIndex={-1}>
          Tasks
        </h1>
        <div className="example-actions">
          <Popover
            label="Table keys"
            renderTrigger={(props) => (
              <Tooltip text="Table keys">
                <Button {...props} variant="ghost" iconOnly aria-label="Table keys">
                  <Icon name="list" />
                </Button>
              </Tooltip>
            )}
          >
            <dl className="example-keys">
              <dt>Up and Down</dt>
              <dd>Move between rows</dd>
              <dt>Space</dt>
              <dd>Select the row</dd>
              <dt>Home and End</dt>
              <dd>Go to the first or last row</dd>
            </dl>
          </Popover>
          <Menu
            label="More task actions"
            renderTrigger={(props) => (
              <Tooltip text="More task actions">
                <Button {...props} variant="ghost" iconOnly aria-label="More task actions">
                  <Icon name="more" />
                </Button>
              </Tooltip>
            )}
            items={[
              {
                type: "checkbox",
                label: "Make the next request fail",
                checked: shell.failNext,
                onCheckedChange: shell.setFailNext,
              },
              "separator",
              {
                label: "Reset sample tasks",
                icon: <Icon name="trash" />,
                tone: "danger",
                onSelect: () => setResetting(true),
              },
            ]}
          />
          <Button variant="primary" iconStart={<Icon name="add" />} onClick={() => setAdding(true)}>
            New task
          </Button>
        </div>
      </header>
      {unsaved && !adding ? (
        <Alert
          tone="danger"
          title="The task wasn't saved"
          actions={
            <Button
              variant="outline"
              onClick={() => {
                // The button goes with the alert, so focus has a place to come back to.
                heading.current?.focus();
                setAdding(true);
              }}
            >
              Open the task
            </Button>
          }
        >
          Your answers are still there. Try again in a moment.
        </Alert>
      ) : null}
      <TaskTable shell={shell} heading={heading} />
      <ResetTasks
        open={resetting}
        onCancel={() => setResetting(false)}
        onReset={() => {
          setResetting(false);
          resetTasks();
          shell.changed();
          shell.notify({ text: "The sample tasks are back as they were." });
        }}
      />
      <NewTaskSheet
        open={adding}
        onClose={() => setAdding(false)}
        failed={unsaved}
        setFailed={setUnsaved}
        shell={shell}
      />
    </section>
  );
}
