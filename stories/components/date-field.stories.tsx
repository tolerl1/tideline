import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { Button, DateField, Field, FieldGroup, Popover, Sheet } from "../../src/index.js";
import { BothSurfaces, Panel } from "../support/panel.js";
import { opener } from "../support/surface.js";

/** A made-up today, so the page looks the same on any day. */
const TODAY = "2026-12-24";

const note: React.CSSProperties = { margin: 0, color: "var(--muted-foreground)" };

const meta = preview.meta({
  title: "Forms/DateField",
  component: DateField,
  parameters: { layout: "padded" },
  args: { today: TODAY },
  argTypes: { formatDate: { control: false }, parseDate: { control: false } },
  render: (args) => (
    <Panel>
      <Field label="Due" hint="Leave it empty if there's no deadline.">
        <DateField {...args} />
      </Field>
    </Panel>
  ),
});

/**
 * Click the field to open the calendar, or type a date such as 12/28 and press Enter. On a phone or
 * tablet it's the device's own date picker.
 */
export const Playground = meta.story({});

/** Empty, filled, required, with an error of the app's own, and disabled, on a card and on the page. */
export const States = meta.story({
  render: (args) => (
    <BothSurfaces>
      <Field label="Due" hint="Leave it empty if there's no deadline.">
        <DateField {...args} />
      </Field>
      <Field label="Starts" required>
        <DateField {...args} defaultValue="2026-12-28" required />
      </Field>
      <Field label="Returns" error="The room is taken on that day.">
        <DateField {...args} defaultValue="2026-12-30" />
      </Field>
      <Field label="Ended">
        <DateField {...args} defaultValue="2026-12-10" disabled />
      </Field>
    </BothSurfaces>
  ),
});

function TypingDemo(args: React.ComponentProps<typeof DateField>): React.ReactNode {
  const [due, setDue] = useState("");
  return (
    <Panel>
      <Field label="Due" hint="Try 12/28, Dec 28, 2026-12-28, or 13/45.">
        <DateField {...args} value={due} onChange={setDue} />
      </Field>
      <p style={note}>{due === "" ? "No date yet." : `The app's value is ${due}.`}</p>
    </Panel>
  );
}

/**
 * A typed date is taken on Enter or on leaving the field, and a date without a year is the nearest
 * one. Text that isn't a date gets a message, and the app's value stays as it was.
 */
export const Typing = meta.story({
  render: (args) => <TypingDemo {...args} />,
});

/** `min` and `max` dim the days outside them, and a typed date outside them gets a message. */
export const Limits = meta.story({
  args: { min: "2026-12-10", max: "2027-01-08", defaultValue: "2026-12-28" },
});

/**
 * `locale` sets the language and the order of dates: here a typed 1.2. is 1 February. `text` and
 * `placeholder` replace the words.
 */
export const Language = meta.story({
  args: {
    locale: "de-DE",
    weekStartsOn: 1,
    placeholder: "Datum wählen",
    text: {
      previousMonth: "Vorheriger Monat",
      nextMonth: "Nächster Monat",
      clear: "Löschen",
      today: "Heute",
      isToday: "heute",
      inRange: "im Zeitraum",
      openCalendar: "Kalender öffnen",
      dialog: "Datum wählen",
      invalid: (example) => `Gib ein Datum wie ${example} ein`,
      tooEarly: (min) => `Gib den ${min} oder später ein`,
      tooLate: (max) => `Gib den ${max} oder früher ein`,
    },
  },
  render: (args) => (
    <Panel>
      <Field label="Fällig am">
        <DateField {...args} />
      </Field>
    </Panel>
  ),
});

const LONG = new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeZone: "UTC" });

/** `formatDate` changes what a date shows as. The field still reads it back, and what people type. */
export const OwnFormat = meta.story({
  args: {
    defaultValue: "2026-12-28",
    formatDate: (value) => LONG.format(new Date(`${value}T00:00Z`)),
  },
});

function FormDemo(args: React.ComponentProps<typeof DateField>): React.ReactNode {
  const [sent, setSent] = useState<string | null>(null);
  return (
    <Panel>
      <form
        style={{ display: "grid", gap: "var(--space-4)" }}
        onSubmit={(event) => {
          event.preventDefault();
          const due = new FormData(event.currentTarget).get("due");
          setSent(typeof due === "string" ? due : "");
        }}
        onReset={() => setSent(null)}
      >
        <Field label="Due" required>
          <DateField {...args} name="due" defaultValue="2026-12-28" required />
        </Field>
        <div style={{ display: "flex", gap: "var(--space-2)" }}>
          <Button type="submit" variant="accent">
            Save
          </Button>
          <Button type="reset" variant="outline">
            Reset
          </Button>
        </div>
      </form>
      <p style={note}>{sent === null ? "Nothing sent yet." : `The form sent due=${sent}.`}</p>
    </Panel>
  );
}

/**
 * With a `name` the form gets the date as `YYYY-MM-DD`, and Reset puts back the first one. The form
 * won't send while the field is empty or its text isn't a date.
 */
export const InAForm = meta.story({
  render: (args) => <FormDemo {...args} />,
});

function RangeDemo(args: React.ComponentProps<typeof DateField>): React.ReactNode {
  const [from, setFrom] = useState("2026-12-14");
  const [to, setTo] = useState("2026-12-28");
  return (
    <div style={opener}>
      <Popover label="Dates">
        <FieldGroup columns={[1, 1]}>
          <Field label="From">
            <DateField
              {...args}
              value={from}
              onChange={setFrom}
              rangeStart={from}
              rangeEnd={to}
              {...(to === "" ? {} : { max: to })}
            />
          </Field>
          <Field label="To">
            <DateField
              {...args}
              value={to}
              onChange={setTo}
              rangeStart={from}
              rangeEnd={to}
              {...(from === "" ? {} : { min: from })}
            />
          </Field>
        </FieldGroup>
      </Popover>
    </div>
  );
}

/**
 * Two fields in a panel share one shaded range. Each calendar stays inside the panel's width, and
 * lies over its edge.
 */
export const InAPanel = meta.story({
  render: (args) => <RangeDemo {...args} />,
});

function SheetDemo(args: React.ComponentProps<typeof DateField>): React.ReactNode {
  const [open, setOpen] = useState(false);
  const close = (): void => setOpen(false);
  return (
    <div style={opener}>
      <Button variant="outline" onClick={() => setOpen(true)}>
        New reminder
      </Button>
      <Sheet
        open={open}
        onClose={close}
        title="New reminder"
        actions={
          <>
            <Button variant="outline" size="lg" onClick={close}>
              Cancel
            </Button>
            <Button variant="accent" size="lg" onClick={close}>
              Save
            </Button>
          </>
        }
      >
        <Field label="Remind me on">
          <DateField {...args} defaultValue="2026-12-28" />
        </Field>
      </Sheet>
    </div>
  );
}

/** In a sheet the calendar lies over the sheet, and Escape closes the calendar before the sheet. */
export const InASheet = meta.story({
  render: (args) => <SheetDemo {...args} />,
});

/** In right-to-left text the field, its button and the calendar are mirrored. */
export const RightToLeft = meta.story({
  args: { defaultValue: "2026-12-28" },
  render: (args) => (
    <div dir="rtl">
      <Panel>
        <Field label="Due">
          <DateField {...args} />
        </Field>
      </Panel>
    </div>
  ),
});
