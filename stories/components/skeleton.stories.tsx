import { useState } from "react";
import preview from "../../.storybook/preview.js";
import {
  Alert,
  Button,
  Card,
  EmptyState,
  List,
  ListRow,
  Loading,
  SegmentedControl,
  Skeleton,
} from "../../src/index.js";
import { surface } from "../support/surface.js";

const STATES = [
  { value: "loading", label: "Loading" },
  { value: "failed", label: "Failed" },
  { value: "empty", label: "Empty" },
  { value: "loaded", label: "Loaded" },
];

/** What a card shows once it's done loading. */
function Result({ state }: { state: string }): React.ReactNode {
  if (state === "failed") {
    return (
      <Alert tone="danger" actions={<Button variant="outline">Try again</Button>}>
        Couldn't load your messages.
      </Alert>
    );
  }
  if (state === "empty") {
    return (
      <EmptyState title="No messages yet" actions={<Button>New message</Button>}>
        Messages you send and receive show here.
      </EmptyState>
    );
  }
  return (
    <List>
      <ListRow title="Trail walk on Sunday" trailing="9:30" />
      <ListRow title="Book club notes" trailing="8:15" />
    </List>
  );
}

/** One card in each of its four states. */
function Messages(): React.ReactNode {
  const [state, setState] = useState("loading");
  return (
    <div style={{ display: "grid", gap: "var(--space-4)", justifyItems: "start" }}>
      <SegmentedControl legend="State" options={STATES} value={state} onChange={setState} />
      <Card title="Messages" style={{ inlineSize: "100%", maxInlineSize: "28rem" }}>
        <Loading
          loading={state === "loading"}
          label="Loading messages"
          placeholder={<Skeleton lines={3} />}
        >
          <Result state={state} />
        </Loading>
      </Card>
    </div>
  );
}

const meta = preview.meta({
  title: "Feedback/Skeleton",
  component: Skeleton,
  parameters: { layout: "padded" },
  args: { shape: "text", lines: 3 },
});

/** Try a skeleton's shape, lines and size from the Controls panel. */
export const Playground = meta.story({});

/** Every shape, on a card and on the page background. */
export const Shapes = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <div style={{ display: "flex", gap: "var(--space-3)", alignItems: "center" }}>
            <Skeleton shape="circle" />
            <div style={{ flex: 1 }}>
              <Skeleton lines={2} />
            </div>
          </div>
          <Skeleton shape="block" height="8rem" />
          <Skeleton width="10rem" />
        </div>
      ))}
    </div>
  ),
});

/** Skeletons in a `Loading`: a card that's loading, failed, empty or loaded. */
export const WhileLoading = meta.story({ render: () => <Messages /> });
