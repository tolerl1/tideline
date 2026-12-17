import preview from "../../.storybook/preview.js";
import { Field, Textarea } from "../../src/index.js";
import { BothSurfaces, Panel } from "../support/panel.js";

const meta = preview.meta({
  title: "Forms/Textarea",
  component: Textarea,
  parameters: { layout: "padded" },
  args: { placeholder: "Tide tables, gear, anything the crew should know" },
  render: (args) => (
    <Panel>
      <Field label="Notes" hint="Shown to the crew.">
        <Textarea {...args} />
      </Field>
    </Panel>
  ),
});

/** Try a Textarea from the Controls panel. */
export const Playground = meta.story({});

/** Empty, with an error, and disabled. */
export const States = meta.story({
  render: () => (
    <BothSurfaces>
      <Field label="Notes" hint="Shown to the crew.">
        <Textarea placeholder="Tide tables, gear, anything the crew should know" />
      </Field>
      <Field label="Notes" error="Keep notes under 200 words.">
        <Textarea defaultValue="Bring the spare oars." />
      </Field>
      <Field label="Notes from the last trip">
        <Textarea defaultValue="Calm water until noon." disabled />
      </Field>
    </BothSurfaces>
  ),
});
