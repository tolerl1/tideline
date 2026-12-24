import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { Field, Input, InputButton } from "../../src/index.js";
import { BothSurfaces, Panel } from "../support/panel.js";

const meta = preview.meta({
  title: "Forms/Input",
  component: Input,
  parameters: { layout: "padded" },
  args: { placeholder: "Port Haven" },
  argTypes: { end: { control: false } },
  render: (args) => (
    <Panel>
      <Field label="Harbor" hint="Where the trip starts.">
        <Input {...args} />
      </Field>
    </Panel>
  ),
});

/** Try an Input from the Controls panel. */
export const Playground = meta.story({});

/** Empty, with an error, disabled, and alone with aria-label. */
export const States = meta.story({
  render: () => (
    <BothSurfaces>
      <Field label="Harbor" hint="Where the trip starts.">
        <Input placeholder="Port Haven" />
      </Field>
      <Field label="Harbor" hint="Where the trip starts." error="Pick a harbor on the coast.">
        <Input defaultValue="Inland Lake" />
      </Field>
      <Field label="Captain" hint="Set by the trip's organizer.">
        <Input defaultValue="R. Alder" disabled />
      </Field>
      <Input type="search" aria-label="Search trips" placeholder="Search trips" />
    </BothSurfaces>
  ),
});

/**
 * The browser's own picker fields, empty and filled. On a computer each looks as the browser draws
 * it. On an iPhone or iPad an empty one says "Choose a date" and so on, with an icon at its end.
 */
export const DateAndTime = meta.story({
  name: "Date and time",
  render: () => (
    <BothSurfaces>
      <Field label="Due">
        <Input type="date" />
      </Field>
      <Field label="Due">
        <Input type="date" defaultValue="2027-01-05" />
      </Field>
      <Field label="Starts at">
        <Input type="time" />
      </Field>
      <Field label="Starts at">
        <Input type="time" defaultValue="09:30" />
      </Field>
      <Field label="Pickup">
        <Input type="datetime-local" />
      </Field>
      <Field label="Pickup">
        <Input type="datetime-local" defaultValue="2027-01-05T09:30" />
      </Field>
      <Field label="Billing month">
        <Input type="month" placeholder="Any month" />
      </Field>
      <Field label="Billing month">
        <Input type="month" defaultValue="2027-01" />
      </Field>
    </BothSurfaces>
  ),
});

/** One search field: no filters on, or two, which the badge counts and the label says in words. */
function TrailSearch({ initial }: { initial: number }): React.ReactNode {
  const [filters, setFilters] = useState(initial);
  return (
    <Input
      type="search"
      aria-label="Search trails"
      placeholder="Search trails"
      enterKeyHint="search"
      icon="search"
      end={
        <InputButton
          icon="filter"
          label={filters > 0 ? `Filter and sort, ${filters} filters on` : "Filter and sort"}
          count={filters}
          aria-haspopup="dialog"
          onClick={() => setFilters((count) => (count + 1) % 4)}
        />
      }
    />
  );
}

/**
 * A search field with a search icon and a filter button inside. The badge counts the filters that
 * are on; press the button to change the count. Type to see where the browser's own clear button goes.
 */
export const Search = meta.story({
  render: () => (
    <BothSurfaces>
      <TrailSearch initial={0} />
      <TrailSearch initial={2} />
      <Field label="Trail" hint="Name or region.">
        <Input icon="search" defaultValue="Cedar Hollow Trail" disabled />
      </Field>
    </BothSurfaces>
  ),
});
