import {
  Alert,
  Badge,
  Button,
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
import { useEffect, useState, type RefObject } from "react";
import type { Shell } from "../App";
import { fetchSummary, type Summary } from "../server";
import { PROJECTS, type Task } from "../tasks";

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

/** The tasks due in one week, or an empty state when there are none. */
function DueList({ tasks, when }: { tasks: Task[]; when: string }) {
  if (tasks.length === 0) {
    return (
      <EmptyState title={`Nothing due ${when}`} icon={<Icon name="calendar" />} headingLevel={3}>
        Tasks with a due date {when} show here.
      </EmptyState>
    );
  }
  return (
    <List>
      {tasks.map((task) => (
        <ListRow
          key={task.id}
          title={task.title}
          meta={`${task.project} · ${shortDate(task.due)}`}
          trailing={<Badge>{task.status}</Badge>}
        />
      ))}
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

  useEffect(() => {
    let current = true;
    setSummary(null);
    setFailed(false);
    fetchSummary(project === ALL ? null : project).then(
      (next) => {
        if (current) {
          setSummary(next);
        }
      },
      () => {
        if (current) {
          setFailed(true);
        }
      },
    );
    return () => {
      current = false;
    };
  }, [project, shell.version, retries]);

  const shown = (tasks: Task[]) =>
    hideBlocked ? tasks.filter((task) => task.status !== "Blocked") : tasks;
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
      <Alert tone="info" title="Made-up data">
        Every task here is invented, and the "server" runs in this page, with short delays so the
        loading states show.
      </Alert>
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
        <Loading loading={summary === null} label="Loading the overview" placeholder={PLACEHOLDER}>
          {summary === null ? null : (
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
                <Card
                  title="Due soon"
                  headingLevel={2}
                  actions={
                    <ChoiceChip pressed={hideBlocked} onPressedChange={setHideBlocked}>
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
                        panel: <DueList tasks={shown(summary.thisWeek)} when="this week" />,
                      },
                      {
                        value: "next",
                        label: "Next week",
                        panel: <DueList tasks={shown(summary.nextWeek)} when="next week" />,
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
