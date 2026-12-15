import preview from "../../.storybook/preview.js";
import { Button, Card } from "../../src/index.js";

const page: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(16rem, 1fr))",
  gap: "var(--space-4)",
  padding: "var(--space-6)",
  background: "var(--background)",
  color: "var(--foreground)",
};

const meta = preview.meta({
  title: "Components/Card",
  component: Card,
  parameters: { layout: "padded" },
  args: { title: "Recent files", headingLevel: 2, children: "Three files changed today." },
});

/** Try Card's props from the Controls panel. */
export const Playground = meta.story({
  render: (args) => (
    <div style={page}>
      <Card {...args} />
    </div>
  ),
});

/** A titled card, one with actions, and one with no title, on the page background. */
export const Variants = meta.story({
  render: () => (
    <div style={page}>
      <Card title="Messages">Two unread, from this morning.</Card>
      <Card
        title="Shared folders"
        actions={
          <Button variant="ghost" size="sm">
            See all
          </Button>
        }
      >
        Four folders shared with you.
      </Card>
      <Card aria-label="Tip">Drag a file onto a folder to move it.</Card>
    </div>
  ),
});
