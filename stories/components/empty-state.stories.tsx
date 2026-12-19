import preview from "../../.storybook/preview.js";
import { Button, Card, EmptyState, Icon } from "../../src/index.js";

const meta = preview.meta({
  title: "Feedback/EmptyState",
  component: EmptyState,
  parameters: { layout: "padded" },
  args: {
    title: "No messages yet",
    children: "Messages you send and receive show here.",
    actions: <Button>New message</Button>,
  },
  render: (args) => (
    <Card title="Messages">
      <EmptyState {...args} />
    </Card>
  ),
});

/** Try the title, description and heading level from the Controls panel. */
export const Playground = meta.story({});

/** Only a title, a filtered list, and one on the page itself with a heading. */
export const Variants = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-4)", maxInlineSize: "28rem" }}>
      <Card title="Reminders">
        <EmptyState title="No reminders yet" />
      </Card>
      <Card title="Messages">
        <EmptyState
          title="No unread messages"
          actions={<Button variant="outline">Show all messages</Button>}
        />
      </Card>
      <EmptyState
        title="Nothing shared with you"
        headingLevel={2}
        actions={<Button>Invite</Button>}
      >
        Files other people share with you show here.
      </EmptyState>
    </div>
  ),
});

/** With a decorative icon above the title, such as a data table's No data. */
export const WithIcon = meta.story({
  name: "With an icon",
  args: { icon: <Icon name="list" /> },
});
