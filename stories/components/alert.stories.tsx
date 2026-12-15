import preview from "../../.storybook/preview.js";
import { Alert, Button } from "../../src/index.js";
import { surface } from "../support/surface.js";

const meta = preview.meta({
  title: "Components/Alert",
  component: Alert,
  parameters: { layout: "padded" },
  args: {
    tone: "info",
    title: "Backups run at noon",
    children: "Keep this device on until they finish.",
  },
});

/** Try an alert's tone, title and message from the Controls panel. */
export const Playground = meta.story({});

/** Every tone, on a card and on the page background. */
export const Tones = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <Alert tone="info" title="Backups run at noon">
            Keep this device on until they finish.
          </Alert>
          <Alert tone="positive">All your files are backed up.</Alert>
          <Alert
            tone="warning"
            title="Storage is almost full"
            actions={<Button variant="outline">Free up space</Button>}
          >
            9 GB of 10 GB used.
          </Alert>
          <Alert
            tone="danger"
            title="Couldn't load your messages"
            actions={
              <>
                <Button>Try again</Button>
                <Button variant="ghost">Dismiss</Button>
              </>
            }
          >
            Check your connection.
          </Alert>
        </div>
      ))}
    </div>
  ),
});

/** A long message with two actions, in a narrow space. */
export const LongText = meta.story({
  render: () => (
    <div style={{ maxInlineSize: "18rem" }}>
      <Alert
        tone="warning"
        title="Some photos haven't been copied to your other devices yet"
        actions={
          <>
            <Button variant="outline">Copy them now</Button>
            <Button variant="ghost">Not today</Button>
          </>
        }
      >
        They stay on this device until it's back online, so don't reset it before then.
      </Alert>
    </div>
  ),
});
