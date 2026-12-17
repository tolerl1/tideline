import preview from "../../.storybook/preview.js";
import { Field, Input } from "../../src/index.js";
import { BothSurfaces, Panel } from "../support/panel.js";

const meta = preview.meta({
  title: "Forms/Input",
  component: Input,
  parameters: { layout: "padded" },
  args: { placeholder: "Port Haven" },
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
