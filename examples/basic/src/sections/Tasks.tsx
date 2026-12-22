import {
  Button,
  ChoiceChipGroup,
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
import { useState, type FormEvent, type RefObject } from "react";
import type { Shell } from "../App";
import { addTask, resetTasks } from "../server";
import { PRIORITIES, PROJECTS, dayFrom, type Priority } from "../tasks";
import { TaskTable } from "./TaskTable";

/** Marks a field as its sheet's starting place: React's `autoFocus` does nothing in a sheet. */
const startHere = (field: HTMLInputElement | null): void => field?.setAttribute("autofocus", "");

/** The new task form's sheet: a title (required), notes, a project, a priority and a due date. */
function NewTaskSheet({
  open,
  onClose,
  shell,
}: {
  open: boolean;
  onClose: () => void;
  shell: Shell;
}) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [project, setProject] = useState<string>(PROJECTS[0]);
  const [priority, setPriority] = useState<Priority>("Normal");
  const [due, setDue] = useState(dayFrom(7));
  const [error, setError] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  const close = (): void => {
    setTitle("");
    setNotes("");
    setError(undefined);
    onClose();
  };

  const save = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (title.trim() === "") {
      setError("Give the task a title.");
      event.currentTarget.querySelector<HTMLInputElement>('input[name="title"]')?.focus();
      return;
    }
    setSaving(true);
    try {
      await addTask({ title: title.trim(), notes, project, priority, due });
    } catch {
      setSaving(false);
      setError("The task wasn't saved. Try again in a moment.");
      return;
    }
    setSaving(false);
    close();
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
            Add task
          </Button>
        </>
      }
    >
      <form id="new-task" noValidate onSubmit={(event) => void save(event)}>
        <FieldGroup>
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
              <Input
                name="due"
                type="date"
                value={due}
                onChange={(event) => setDue(event.target.value)}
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

/** The task list, with a way to add tasks and a few page actions. */
export function Tasks({
  shell,
  heading,
}: {
  shell: Shell;
  heading: RefObject<HTMLHeadingElement | null>;
}) {
  const [adding, setAdding] = useState(false);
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
                onSelect: () => {
                  resetTasks();
                  shell.changed();
                  shell.notify({ text: "The sample tasks are back as they were." });
                },
              },
            ]}
          />
          <Button variant="accent" onClick={() => setAdding(true)}>
            <Icon name="add" />
            New task
          </Button>
        </div>
      </header>
      <TaskTable shell={shell} />
      <NewTaskSheet open={adding} onClose={() => setAdding(false)} shell={shell} />
    </section>
  );
}
