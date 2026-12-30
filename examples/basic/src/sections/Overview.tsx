import {
  Alert,
  Badge,
  Button,
  Calendar,
  Card,
  ChoiceChip,
  EmptyState,
  Icon,
  List,
  ListRow,
  Loading,
  Meter,
  PickerChip,
  PickerSheet,
  Skeleton,
  StatRow,
  StatTile,
  Tabs,
  Tooltip,
} from "@tolerl1/tideline";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { Shell } from "../App";
import { fetchDueOn, fetchSummary, type Summary } from "../server";
import { PROJECTS, TODAY, type Task } from "../tasks";
import { STATUS_TONES, TaskStatus } from "../TaskStatus";

const ALL = "all";
const PROJECT_OPTIONS = [
  { value: ALL, label: "All projects" },
  ...PROJECTS.map((project) => ({ value: project, label: project })),
];

/** A date such as "Tue, Dec 22", read in UTC so it's the same wherever the page opens. */
function shortDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** The tasks due in one week, or an empty state that says why there are none. */
function DueList({
  tasks,
  when,
  hideBlocked,
  onShowBlocked,
}: {
  tasks: Task[];
  when: string;
  hideBlocked: boolean;
  onShowBlocked: () => void;
}) {
  const shown = hideBlocked ? tasks.filter((task) => task.status !== "Blocked") : tasks;
  if (tasks.length === 0) {
    return (
      <EmptyState title={`Nothing due ${when}`}>Tasks with a due date {when} show here.</EmptyState>
    );
  }
  if (shown.length === 0) {
    return (
      <EmptyState
        title={`Only blocked tasks are due ${when}`}
        actions={
          <Button variant="secondary" onClick={onShowBlocked}>
            Show blocked tasks
          </Button>
        }
      >
        Hide blocked is on, so they don't show.
      </EmptyState>
    );
  }
  return (
    <List>
      {shown.map((task) => {
        const tone = STATUS_TONES[task.status];
        return (
          <ListRow
            key={task.id}
            title={task.title}
            meta={shortDate(task.due)}
            {...(tone === undefined
              ? { trailing: <Badge>{task.status}</Badge> }
              : { trailing: <TaskStatus status={task.status} />, trailingTone: tone })}
          />
        );
      })}
    </List>
  );
}

/** One day's tasks beside the calendar that picked it, or a line that says there are none. */
function DueOn({ day, tasks }: { day: string; tasks: Task[] }) {
  if (day === "") {
    return <p className="example-note">Pick a day to see what's due.</p>;
  }
  if (tasks.length === 0) {
    return <p className="example-note">Nothing is due on {shortDate(day)}.</p>;
  }
  return (
    <List aria-label={`Due on ${shortDate(day)}`}>
      {tasks.map((task) => {
        const tone = STATUS_TONES[task.status];
        return (
          <ListRow
            key={task.id}
            title={task.title}
            {...(tone === undefined
              ? { trailing: <Badge>{task.status}</Badge> }
              : { trailing: <TaskStatus status={task.status} />, trailingTone: tone })}
          />
        );
      })}
    </List>
  );
}

/** The figures, while they load: the same shapes, as placeholders. */
const PLACEHOLDER = (
  <div className="example-stack">
    <Skeleton shape="block" height="6rem" />
    <Skeleton lines={4} />
  </div>
);

/** The overview: figures, this week's hours, and what's due soon. */
export function Overview({
  shell,
  heading,
}: {
  shell: Shell;
  heading: RefObject<HTMLHeadingElement | null>;
}) {
  const [project, setProject] = useState(ALL);
  const [picking, setPicking] = useState(false);
  const [week, setWeek] = useState("this");
  const [hideBlocked, setHideBlocked] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [failed, setFailed] = useState(false);
  const [retries, setRetries] = useState(0);
  const hideChip = useRef<HTMLButtonElement>(null);
  // The day the "Due on" calendar shows tasks for: the example's own today at first.
  const [dueDay, setDueDay] = useState(TODAY);
  const [dueOn, setDueOn] = useState<{ day: string; project: string; tasks: Task[] } | null>(null);

  useEffect(() => {
    const stop = new AbortController();
    const { signal } = stop;
    // The figures on screen stay until the new ones arrive: placeholders are for a first load.
    setFailed(false);
    fetchSummary(project === ALL ? null : project, signal).then(
      (next) => {
        if (!signal.aborted) {
          setSummary(next);
        }
      },
      () => {
        if (!signal.aborted) {
          setSummary(null);
          setFailed(true);
        }
      },
    );
    return () => stop.abort();
  }, [project, shell.version, retries]);

  // After the figures' own request, so it's theirs that "Make the next request fail" fails.
  useEffect(() => {
    if (dueDay === "") {
      return undefined;
    }
    const stop = new AbortController();
    const { signal } = stop;
    fetchDueOn(dueDay, project === ALL ? null : project, signal).then(
      (tasks) => {
        if (!signal.aborted) {
          setDueOn({ day: dueDay, project, tasks });
        }
      },
      // As the figures do: the alert, and its "Try again" asks for both.
      () => {
        if (!signal.aborted) {
          setSummary(null);
          setFailed(true);
        }
      },
    );
    return () => stop.abort();
  }, [dueDay, project, shell.version, retries]);

  // The card first shows with its day's tasks; a day taken away before then has none to wait for.
  const waitingForDue = dueOn === null && dueDay !== "";

  // The button goes with the empty state, so focus goes to the chip it turned off.
  const showBlocked = (): void => {
    setHideBlocked(false);
    hideChip.current?.focus();
  };
  const projectName = PROJECT_OPTIONS.find((option) => option.value === project)?.label;

  return (
    <section className="example-section" aria-labelledby="overview-heading">
      <header className="example-header">
        <h1 id="overview-heading" ref={heading} tabIndex={-1}>
          Overview
        </h1>
        <div className="example-actions">
          <PickerChip expanded={picking} aria-haspopup="dialog" onClick={() => setPicking(true)}>
            {projectName}
          </PickerChip>
          <Tooltip text="Remind me about tasks due soon">
            <Button
              variant="ghost"
              iconOnly
              aria-label="Remind me about tasks due soon"
              onClick={() => shell.notify({ text: "You'll get a reminder on Monday morning." })}
            >
              <Icon name="bell" />
            </Button>
          </Tooltip>
        </div>
      </header>
      <PickerSheet
        open={picking}
        onClose={() => setPicking(false)}
        title="Show a project"
        legend="Project"
        options={PROJECT_OPTIONS}
        value={project}
        onApply={(next) => {
          setProject(next);
          setPicking(false);
        }}
      />
      {failed ? (
        <Alert
          tone="danger"
          title="The overview didn't load"
          actions={
            <Button variant="outline" size="sm" onClick={() => setRetries((count) => count + 1)}>
              Try again
            </Button>
          }
        >
          The server didn't answer. Try again in a moment.
        </Alert>
      ) : (
        <Loading
          loading={summary === null || waitingForDue}
          label="Loading the overview"
          placeholder={PLACEHOLDER}
        >
          {summary === null || waitingForDue ? null : (
            <div className="example-stack">
              <StatRow>
                <StatTile label="Open tasks" value={summary.open} />
                <StatTile
                  label="Done"
                  value={summary.done}
                  note={`of ${summary.open + summary.done}`}
                />
                <StatTile
                  label="Blocked"
                  value={summary.blocked}
                  note={summary.blocked === 0 ? "Nothing in the way" : "Waiting on something"}
                />
                <StatTile label="Hours left" value={summary.hoursLeft} />
              </StatRow>
              {summary.blocked > 0 ? (
                <Alert tone="warning" title={`${summary.blocked} blocked`}>
                  Some tasks are waiting on something. Check them on the Tasks page.
                </Alert>
              ) : null}
              <div className="example-cards">
                <div className="example-column">
                  <Card title="This week's hours" headingLevel={2}>
                    <div className="example-amount">
                      <span id="hours-name">Hours done</span>
                      <span>
                        {summary.weekHoursDone} of {summary.weekHours} h
                      </span>
                    </div>
                    <Meter
                      aria-labelledby="hours-name"
                      value={summary.weekHoursDone}
                      max={Math.max(summary.weekHours, 1)}
                      valueText={`${summary.weekHoursDone} of ${summary.weekHours} hours done`}
                    />
                  </Card>
                  <Card title="Due on" headingLevel={2}>
                    <div className="example-column">
                      {/* The example's own today, so the dot and Today match its made-up tasks. */}
                      <Calendar
                        aria-label="Due on"
                        today={TODAY}
                        value={dueDay}
                        onChange={setDueDay}
                      />
                      {/* The last day's tasks stay until the picked day's arrive, as the figures do. */}
                      <div
                        aria-live="polite"
                        aria-busy={
                          dueDay !== "" && (dueOn?.day !== dueDay || dueOn.project !== project)
                        }
                      >
                        <DueOn
                          day={dueDay === "" ? "" : (dueOn?.day ?? "")}
                          tasks={dueOn?.tasks ?? []}
                        />
                      </div>
                    </div>
                  </Card>
                </div>
                <Card
                  title="Due soon"
                  headingLevel={2}
                  actions={
                    <ChoiceChip
                      ref={hideChip}
                      pressed={hideBlocked}
                      onPressedChange={setHideBlocked}
                    >
                      Hide blocked
                    </ChoiceChip>
                  }
                >
                  <Tabs
                    label="When"
                    value={week}
                    onChange={setWeek}
                    items={[
                      {
                        value: "this",
                        label: "This week",
                        panel: (
                          <DueList
                            tasks={summary.thisWeek}
                            when="this week"
                            hideBlocked={hideBlocked}
                            onShowBlocked={showBlocked}
                          />
                        ),
                      },
                      {
                        value: "next",
                        label: "Next week",
                        panel: (
                          <DueList
                            tasks={summary.nextWeek}
                            when="next week"
                            hideBlocked={hideBlocked}
                            onShowBlocked={showBlocked}
                          />
                        ),
                      },
                    ]}
                  />
                </Card>
              </div>
            </div>
          )}
        </Loading>
      )}
    </section>
  );
}
