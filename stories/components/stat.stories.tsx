import preview from "../../.storybook/preview.js";
import {
  Loading,
  Skeleton,
  StatRow,
  StatTile,
  type StatTrendDirection,
  type StatTrendTone,
} from "../../src/index.js";
import { surface } from "../support/surface.js";

const DIRECTIONS: StatTrendDirection[] = ["up", "down", "flat"];
const TONES: StatTrendTone[] = ["positive", "negative", "neutral"];

/** A figure whose change is good, bad or neither in each direction, so the label explains the color. */
const EXAMPLES: Record<StatTrendTone, Record<StatTrendDirection, string>> = {
  positive: { up: "Tasks done", down: "Average wait", flat: "Storage used" },
  negative: { up: "Errors", down: "Backups finished", flat: "Overdue tasks" },
  neutral: { up: "Files", down: "Messages sent", flat: "Members" },
};

const meta = preview.meta({
  title: "Data display/StatTile",
  component: StatTile,
  parameters: { layout: "padded" },
  args: {
    label: "Tasks done",
    value: "128",
    trend: { direction: "up", value: "12%", tone: "positive" },
    note: "Compared with last week",
  },
  render: (args) => (
    <StatRow>
      <StatTile {...args} />
      <StatTile label="Storage used" value="7.4 GB" note="Across 3 devices" />
      <StatTile label="Unread messages" value={0} />
      <StatTile label="Steps today" note="Counting starts at 6:00" />
    </StatRow>
  ),
});

/** Try a tile's parts from the Controls panel. The last tile has no value yet. */
export const Playground = meta.story({});

/** Every direction in every tone, on a card and on the page background. */
export const Trends = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          {TONES.map((tone) => (
            <StatRow key={tone}>
              {DIRECTIONS.map((direction) => (
                <StatTile
                  key={direction}
                  label={EXAMPLES[tone][direction]}
                  value="24"
                  trend={{ direction, value: direction === "flat" ? "0%" : "12%", tone }}
                />
              ))}
            </StatRow>
          ))}
        </div>
      ))}
    </div>
  ),
});

/** Long text wraps inside its tile, in a phone-wide row. */
export const LongText = meta.story({
  render: () => (
    <StatRow style={{ maxInlineSize: "20rem" }}>
      <StatTile
        label="Most active shared folder"
        value="Neighborhood garden plans"
        trend={{ direction: "up", value: "18 more files than the week before" }}
        note="Shared with everyone in the garden club"
      />
      <StatTile label="Photos" value="1,284,067" />
    </StatRow>
  ),
});

/** A row that's still loading. */
export const LoadingTiles = meta.story({
  render: () => (
    <Loading
      loading
      label="Loading key figures"
      placeholder={<Skeleton shape="block" height="7.5rem" />}
    >
      <StatRow>
        <StatTile label="Tasks done" value="128" />
      </StatRow>
    </Loading>
  ),
});
