import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { Badge, Field, List, ListRow, Tabs, Textarea, type TabItem } from "../../src/index.js";
import { surface } from "../support/surface.js";

const ITEMS: TabItem[] = [
  { value: "overview", label: "Overview", panel: "Seven of ten tasks are done." },
  {
    value: "notes",
    label: "Notes",
    panel: (
      <Field label="New note" hint="What you type stays here when you switch tabs.">
        <Textarea />
      </Field>
    ),
  },
  {
    value: "files",
    label: (
      <>
        Files <Badge>2</Badge>
      </>
    ),
    panel: (
      <List>
        <ListRow title="Trail map" trailing="2 MB" />
        <ListRow title="Packing list" trailing="14 KB" />
      </List>
    ),
  },
  { value: "archive", label: "Archive", panel: "Nothing archived.", disabled: true },
];

const WEEKS: TabItem[] = Array.from({ length: 12 }, (_, index) => ({
  value: `week-${index + 1}`,
  label: `Week ${index + 1}`,
  panel: `The plan for week ${index + 1}.`,
}));

/** Tabs that hold their own value. */
function Example({
  label = "Project",
  items = ITEMS,
  start = "overview",
}: {
  label?: string;
  items?: TabItem[];
  start?: string;
}): React.ReactNode {
  const [value, setValue] = useState(start);
  return <Tabs label={label} items={items} value={value} onChange={setValue} />;
}

const meta = preview.meta({
  title: "Navigation/Tabs",
  component: Tabs,
  parameters: { layout: "padded" },
  args: { label: "Project", items: ITEMS, value: "overview", onChange: () => {} },
});

/** Try the arrow keys, Home and End. */
export const Playground = meta.story({
  render: ({ label, items, value }) => (
    <Example key={value} label={label} items={items} start={value} />
  ),
});

/** Chosen, unchosen and disabled tabs, on a card and on the page background. */
export const AllStates = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <Example />
        </div>
      ))}
    </div>
  ),
});

/** More tabs than fit: the row scrolls sideways, and starts with the chosen tab in view. */
export const ManyTabs = meta.story({
  render: () => (
    <div style={{ maxInlineSize: "20rem" }}>
      <Example label="Weeks" items={WEEKS} start="week-8" />
    </div>
  ),
});
