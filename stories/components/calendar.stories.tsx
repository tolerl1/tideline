import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { Calendar, Card, List, ListRow } from "../../src/index.js";
import { surface } from "../support/surface.js";

/** A made-up today, so the page looks the same on any day. */
const TODAY = "2026-12-24";

const row: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "start",
  gap: "var(--space-4)",
};

const meta = preview.meta({
  title: "Forms/Calendar",
  component: Calendar,
  parameters: { layout: "padded" },
  args: { today: TODAY, "aria-label": "Pick a day" },
});

/** Pick a day, change month with the arrows, or use the arrow keys inside the grid. */
export const Playground = meta.story({});

/** A chosen day, on a card and on the page background. The dot marks today. */
export const Chosen = meta.story({
  render: (args) => (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <Calendar {...args} defaultValue="2026-12-28" />
        </div>
      ))}
    </div>
  ),
});

const RENEWALS: Record<string, string[]> = {
  "2026-12-26": ["Museum pass"],
  "2026-12-28": ["Park pass", "Parking permit"],
  "2027-01-15": ["Magazine"],
};

function RenewalsDemo(args: React.ComponentProps<typeof Calendar>): React.ReactNode {
  const [day, setDay] = useState("2026-12-28");
  const due = RENEWALS[day] ?? [];
  return (
    <div style={{ maxInlineSize: "22rem" }}>
      <Card title="Renews on" headingLevel={2}>
        <div style={{ display: "grid", gap: "var(--space-4)" }}>
          <Calendar {...args} aria-label="Renews on" value={day} onChange={setDay} />
          {due.length === 0 ? (
            <p style={{ margin: 0, color: "var(--muted-foreground)" }}>
              {day === "" ? "Pick a day to see what renews." : "Nothing renews on this day."}
            </p>
          ) : (
            <List>
              {due.map((name) => (
                <ListRow key={name} title={name} />
              ))}
            </List>
          )}
        </div>
      </Card>
    </div>
  );
}

/** On a page: picking a day changes the list beside it, which says so when the day has nothing. */
export const OnAPage = meta.story({
  render: (args) => <RenewalsDemo {...args} />,
});

/** `rangeStart` and `rangeEnd` shade a range. Each calendar's own day is one end of it. */
export const Range = meta.story({
  render: (args) => (
    <div style={surface("card")}>
      <div style={row}>
        <Calendar
          {...args}
          aria-label="From"
          value="2026-12-22"
          rangeStart="2026-12-22"
          rangeEnd="2027-01-04"
        />
        <Calendar
          {...args}
          aria-label="To"
          value="2027-01-04"
          rangeStart="2026-12-22"
          rangeEnd="2027-01-04"
        />
      </div>
    </div>
  ),
});

/** Days before `min` and after `max` are dimmed, and the arrow to a month outside them is off. */
export const Limits = meta.story({
  args: { min: "2026-12-10", max: "2027-01-08", defaultValue: "2026-12-28" },
});

/** Months take four, five or six weeks, as they need. */
export const Weeks = meta.story({
  render: (args) => (
    <div style={row}>
      {["2026-02-01", "2026-04-01", "2026-08-01"].map((month) => (
        <Calendar key={month} {...args} aria-label={`The month of ${month}`} defaultMonth={month} />
      ))}
    </div>
  ),
});

/** `locale` sets the language, and `weekStartsOn` the first column. `text` replaces the buttons' words. */
export const Language = meta.story({
  args: {
    locale: "de-DE",
    weekStartsOn: 1,
    defaultValue: "2026-12-28",
    text: {
      previousMonth: "Vorheriger Monat",
      nextMonth: "Nächster Monat",
      clear: "Löschen",
      today: "Heute",
      isToday: "heute",
      inRange: "im Zeitraum",
    },
  },
});

/** In right-to-left text the grid and the arrows are mirrored. */
export const RightToLeft = meta.story({
  args: { defaultValue: "2026-12-28" },
  render: (args) => (
    <div dir="rtl">
      <Calendar {...args} />
    </div>
  ),
});
