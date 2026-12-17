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
  title: "Feedback/Loading",
  component: Loading,
  parameters: { layout: "padded" },
  args: {
    loading: true,
    label: "Loading messages",
    placeholder: <Skeleton lines={3} />,
    children: "Two new messages.",
  },
  argTypes: { placeholder: { control: false } },
});

/** Turn `loading` off in the Controls panel to swap the placeholder for the content. */
export const Playground = meta.story({});

/** A card that's loading, failed, empty or loaded. */
export const FourStates = meta.story({ render: () => <Messages /> });
