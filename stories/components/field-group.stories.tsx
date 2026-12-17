import preview from "../../.storybook/preview.js";
import { Field, FieldGroup, Input } from "../../src/index.js";
import { BothSurfaces, Panel } from "../support/panel.js";

/** A street above a row of city, state and ZIP. */
function AddressFields(): React.ReactNode {
  return (
    <FieldGroup>
      <Field label="Street">
        <Input placeholder="12 Harbor Road" />
      </Field>
      <FieldGroup columns={[2, 1, 1]}>
        <Field label="City">
          <Input />
        </Field>
        <Field label="State">
          <Input />
        </Field>
        <Field label="ZIP">
          <Input inputMode="numeric" />
        </Field>
      </FieldGroup>
    </FieldGroup>
  );
}

const meta = preview.meta({
  title: "Forms/FieldGroup",
  component: FieldGroup,
  parameters: { layout: "padded" },
  args: { columns: [1, 1], children: null },
  render: (args) => (
    <Panel>
      <FieldGroup {...args}>
        <Field label="First name">
          <Input />
        </Field>
        <Field label="Last name">
          <Input />
        </Field>
      </FieldGroup>
    </Panel>
  ),
});

/** Try a FieldGroup's columns from the Controls panel. */
export const Playground = meta.story({});

/** Fields in a stack, with three short ones in a row while there's room. */
export const Address = meta.story({
  render: () => (
    <BothSurfaces>
      <AddressFields />
    </BothSurfaces>
  ),
});

/** The same fields in a narrow space, where the row stacks on any screen. */
export const Narrow = meta.story({
  render: () => (
    <Panel>
      <div style={{ maxInlineSize: "16rem" }}>
        <AddressFields />
      </div>
    </Panel>
  ),
});
