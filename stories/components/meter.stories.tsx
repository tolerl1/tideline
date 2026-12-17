import preview from "../../.storybook/preview.js";
import { Card, Meter } from "../../src/index.js";

const line: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  columnGap: "var(--space-3)",
  marginBlockStart: "var(--space-3)",
};

/** At the row's end, beside the name or, when both don't fit, on a line below it. */
const amount: React.CSSProperties = { marginInlineStart: "auto", textAlign: "end" };

const meta = preview.meta({
  title: "Data display/Meter",
  component: Meter,
  parameters: { layout: "padded" },
  args: { label: "Storage", value: 7.4, max: 10, valueText: "7.4 GB of 10 GB used" },
});

/** Try Meter's props from the Controls panel, on a card. */
export const Playground = meta.story({
  render: (args) => (
    <Card title="Storage" style={{ maxInlineSize: "24rem" }}>
      <Meter {...args} />
    </Card>
  ),
});

/** Empty, part full, full and over the limit, each with its amount shown as text too. */
export const AllStates = meta.story({
  name: "All states",
  render: () => (
    <Card title="Meters" style={{ maxInlineSize: "24rem" }}>
      {[
        { name: "Steps", value: 0, max: 10, text: "0 of 10 steps" },
        { name: "Tasks done", value: 7, max: 10, text: "7 of 10 tasks done" },
        { name: "Inbox", value: 50, max: 50, text: "50 of 50 messages" },
        { name: "Storage", value: 12, max: 10, text: "12 GB of 10 GB used: over the limit" },
      ].map(({ name, value, max, text }) => (
        <div key={name}>
          <div style={line}>
            <span>{name}</span>
            <span style={amount}>{text}</span>
          </div>
          <Meter label={name} value={value} max={max} valueText={text} />
        </div>
      ))}
    </Card>
  ),
});
