import { Alert, Button, Card, StatRow, StatTile, Switch } from "@tolerl1/tideline";
import { useState } from "react";
import { failNextRequest, fetchCounts, resetTasks } from "./server";
import { TaskTable } from "./TaskTable";
import { ThemeControls } from "./ThemeControls";

/** The example page: a few figures, the task table, and the page's settings. */
export function App() {
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState("");
  const [failNext, setFail] = useState(false);
  const counts = fetchCounts();
  const done = counts.status.find((status) => status.value === "Done")?.count ?? 0;
  const all = counts.status.reduce((sum, status) => sum + status.count, 0);

  const changed = (text: string): void => {
    setNote(text);
    setVersion((count) => count + 1);
  };

  return (
    <main className="example-page">
      <header className="example-header">
        <h1>Tasks</h1>
        <p>A tideline example: an app built from the packed package.</p>
      </header>
      <Alert tone="info" title="Made-up data">
        Every task here is invented, and the "server" runs in this page, with short delays so the
        loading states show.
      </Alert>
      <StatRow>
        <StatTile label="Open tasks" value={all - done} />
        <StatTile label="Done" value={done} note={`of ${all}`} />
        <StatTile label="Hours left" value={counts.hoursLeft} />
      </StatRow>
      <TaskTable counts={counts} version={version} onChanged={changed} />
      <p className="example-note" role="status">
        {note}
      </p>
      <Card title="Page settings" headingLevel={2}>
        <div className="example-settings">
          <ThemeControls />
          <Switch
            label="Make the next request fail"
            hint="Shows the table's error state on its next load, then turns off."
            checked={failNext}
            onChange={(event) => {
              setFail(event.target.checked);
              failNextRequest(event.target.checked ? () => setFail(false) : null);
            }}
          />
          <Button
            variant="secondary"
            onClick={() => {
              resetTasks();
              changed("The sample tasks are back as they were.");
            }}
          >
            Reset sample tasks
          </Button>
        </div>
      </Card>
    </main>
  );
}
