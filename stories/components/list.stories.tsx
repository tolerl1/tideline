import preview from "../../.storybook/preview.js";
import { Card, List, ListRow, Meter } from "../../src/index.js";

const page: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(18rem, 1fr))",
  gap: "var(--space-4)",
  padding: "var(--space-6)",
  background: "var(--background)",
  color: "var(--foreground)",
};

const meta = preview.meta({
  title: "Components/List",
  component: ListRow,
  parameters: { layout: "padded" },
  args: { title: "Trip notes", meta: "Documents", trailing: "12 KB" },
});

/** Try ListRow's props from the Controls panel, in a list on a card. */
export const Playground = meta.story({
  render: (args) => (
    <div style={page}>
      <Card title="Files">
        <List>
          <ListRow {...args} />
        </List>
      </Card>
    </div>
  ),
});

/** Rows with links, meta, every tone, a long title and a meter; untoned rows on the background. */
export const AllStates = meta.story({
  name: "All states",
  render: () => (
    <div style={page}>
      <Card title="Recent files">
        <List>
          <ListRow title={<a href="#notes">Trip notes</a>} meta="Documents" trailing="12 KB" />
          <ListRow title={<a href="#photos">Harbor photos</a>} meta="Pictures" trailing="48 MB" />
          <ListRow
            title="A very long file name that wraps onto a second line on narrow cards.txt"
            meta="Downloads"
            trailing="3 KB"
          />
        </List>
      </Card>
      <Card title="Sync status">
        <List>
          <ListRow title="Laptop" meta="2 min ago" trailing="Up to date" trailingTone="positive" />
          <ListRow title="Phone" meta="Yesterday" trailing="Needs space" trailingTone="warning" />
          <ListRow title="Tablet" meta="Last week" trailing="Failed" trailingTone="danger" />
          <ListRow title="Desktop" meta="Now" trailing="Syncing" trailingTone="info" />
        </List>
      </Card>
      <Card title="Goals">
        <List>
          <ListRow title="Read 12 books" trailing="7 of 12">
            <Meter label="Read 12 books" value={7} max={12} valueText="7 of 12 books read" />
          </ListRow>
          <ListRow title="Walk 100 km" trailing="112 of 100 km">
            <Meter label="Walk 100 km" value={112} max={100} valueText="112 of 100 km walked" />
          </ListRow>
        </List>
      </Card>
      <List>
        <ListRow title="Water the plants" meta="Tue" trailing="Due today" />
        <ListRow title="Call the library" meta="Thu" trailing="Next week" />
      </List>
    </div>
  ),
});
