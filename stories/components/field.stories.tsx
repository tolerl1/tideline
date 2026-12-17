import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { Checkbox, Field, Input, RadioGroup, Select, Textarea } from "../../src/index.js";
import { Boats, BothSurfaces, Panel, RequiredNote } from "../support/panel.js";

const meta = preview.meta({
  title: "Forms/Field",
  component: Field,
  parameters: { layout: "padded" },
  args: { label: "Harbor", hint: "Where the trip starts.", children: null },
  render: (args) => (
    <Panel>
      <Field {...args}>
        <Input placeholder="Port Haven" />
      </Field>
    </Panel>
  ),
});

/** Try Field's label, hint and error from the Controls panel. */
export const Playground = meta.story({});

/** A Field around each control, with and without a hint and an error. */
export const Controls = meta.story({
  render: () => (
    <BothSurfaces>
      <Field label="Harbor" hint="Where the trip starts." error="Pick a harbor on the coast.">
        <Input defaultValue="Inland Lake" />
      </Field>
      <Field label="Notes" hint="Shown to the crew.">
        <Textarea placeholder="Tide tables, gear, anything the crew should know" />
      </Field>
      <Field label="Boat">
        <Select defaultValue="heron">
          <Boats />
        </Select>
      </Field>
    </BothSurfaces>
  ),
});

/** A radio group with nothing chosen yet. */
function Meals(): React.ReactNode {
  const [value, setValue] = useState<string>();
  return (
    <RadioGroup
      legend="Meals"
      options={[
        { value: "packed", label: "Bring my own" },
        { value: "shared", label: "Cook together" },
      ]}
      {...(value === undefined ? {} : { value })}
      onChange={setValue}
      required
    />
  );
}

/** Required fields in a form, with the asterisk explained once near the top. */
export const Required = meta.story({
  render: () => (
    <BothSurfaces>
      <RequiredNote />
      <Field label="Harbor" hint="Where the trip starts." required>
        <Input placeholder="Port Haven" />
      </Field>
      <Field label="Boat" required error="Pick a boat.">
        <Select defaultValue="">
          <option value="">Pick one</option>
          <Boats />
        </Select>
      </Field>
      <Field label="Notes for the crew" required>
        <Textarea />
      </Field>
      <Field label="Phone number">
        <Input type="tel" />
      </Field>
      <Meals />
      <Checkbox label="I agree to the safety rules" required />
    </BothSurfaces>
  ),
});
