import preview from "../../.storybook/preview.js";
import { Field, Select } from "../../src/index.js";
import { Boats, BothSurfaces, Panel } from "../support/panel.js";

const meta = preview.meta({
  title: "Forms/Select",
  component: Select,
  parameters: { layout: "padded" },
  args: { defaultValue: "heron", children: <Boats /> },
  argTypes: { children: { control: false } },
  render: (args) => (
    <Panel>
      <Field label="Boat">
        <Select {...args} />
      </Field>
    </Panel>
  ),
});

/** Try a Select from the Controls panel. */
export const Playground = meta.story({});

/** With a choice, with an error, and disabled. */
export const States = meta.story({
  render: () => (
    <BothSurfaces>
      <Field label="Boat">
        <Select defaultValue="heron">
          <Boats />
        </Select>
      </Field>
      <Field label="Boat" error="That boat is booked on this date.">
        <Select defaultValue="tern">
          <Boats />
        </Select>
      </Field>
      <Field label="Return boat">
        <Select disabled defaultValue="petrel">
          <Boats />
        </Select>
      </Field>
    </BothSurfaces>
  ),
});
