import preview from "../../.storybook/preview.js";
import { Button, Field, FieldGroup, FieldSeparator, Input } from "../../src/index.js";
import { BothSurfaces, Panel } from "../support/panel.js";

const meta = preview.meta({
  title: "Forms/FieldSeparator",
  component: FieldSeparator,
  parameters: { layout: "padded" },
  args: { children: "or" },
  render: (args) => (
    <Panel>
      <FieldSeparator {...args} />
    </Panel>
  ),
});

/** Try a FieldSeparator's text from the Controls panel. */
export const Playground = meta.story({});

/** A line with text between two ways to do one thing, and a plain line. */
export const Lines = meta.story({
  render: () => (
    <BothSurfaces>
      <FieldGroup>
        <Button variant="outline">Choose from my contacts</Button>
        <FieldSeparator>or</FieldSeparator>
        <Field label="Email address">
          <Input type="email" />
        </Field>
        <FieldSeparator />
        <Field label="Message">
          <Input placeholder="Come and join us" />
        </Field>
      </FieldGroup>
    </BothSurfaces>
  ),
});
