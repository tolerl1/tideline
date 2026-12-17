import { useState } from "react";
import preview from "../../.storybook/preview.js";
import {
  Checkbox,
  ChoiceChipGroup,
  Field,
  FieldGroup,
  FieldSet,
  Input,
  RadioGroup,
  Switch,
} from "../../src/index.js";
import { BothSurfaces, Panel, RequiredNote } from "../support/panel.js";

const meta = preview.meta({
  title: "Forms/FieldSet",
  component: FieldSet,
  parameters: { layout: "padded" },
  args: { legend: "Address", hint: "Where we send your parcels.", children: null },
  render: (args) => (
    <Panel>
      <FieldSet {...args}>
        <Field label="Street">
          <Input placeholder="12 Harbor Road" />
        </Field>
        <Field label="Note for the driver">
          <Input />
        </Field>
      </FieldSet>
    </Panel>
  ),
});

/** Try a FieldSet's legend, size, hint, error and disabled state from the Controls panel. */
export const Playground = meta.story({});

/** Two sections of a form, one with a row of short fields. */
export const Sections = meta.story({
  render: () => (
    <BothSurfaces>
      <div style={{ display: "grid", gap: "var(--space-8)" }}>
        <FieldSet legend="Address" hint="Where we send your parcels.">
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
        </FieldSet>
        <FieldSet legend="Contact" error="Add a phone number or an email address.">
          <Field label="Phone number">
            <Input type="tel" />
          </Field>
          <Field label="Email address">
            <Input type="email" />
          </Field>
        </FieldSet>
      </div>
    </BothSurfaces>
  ),
});

/** The small legend on a list of checkboxes where at least one must be ticked. */
export const CheckboxList = meta.story({
  render: () => (
    <BothSurfaces>
      <RequiredNote />
      <FieldSet
        legend="Days you can help"
        legendSize="label"
        hint="Choose at least one."
        error="Choose a day."
        required
      >
        <Checkbox label="Friday" />
        <Checkbox label="Saturday" hint="Mornings only." />
        <Checkbox label="Sunday" />
      </FieldSet>
    </BothSurfaces>
  ),
});

/** Groups with their own names in a section: the RadioGroup hides its legend, so one heading shows. */
function Reminders(): React.ReactNode {
  const [often, setOften] = useState<string>();
  const [kind, setKind] = useState("tasks");
  return (
    <>
      <FieldSet legend="Reminders" required>
        <RadioGroup
          legend="How often"
          legendHidden
          options={[
            { value: "daily", label: "Daily", hint: "Every morning." },
            { value: "weekly", label: "Weekly", hint: "Every Monday." },
          ]}
          {...(often === undefined ? {} : { value: often })}
          onChange={setOften}
        />
      </FieldSet>
      <FieldSet legend="Category" legendSize="label">
        <ChoiceChipGroup
          legend="Kind of reminder"
          options={[
            { value: "tasks", label: "Tasks" },
            { value: "messages", label: "Messages" },
          ]}
          value={kind}
          onChange={setKind}
        />
      </FieldSet>
    </>
  );
}

/** A radio group with its legend hidden, and chips that have none to show. */
export const NestedGroup = meta.story({
  render: () => (
    <BothSurfaces>
      <Reminders />
    </BothSurfaces>
  ),
});

/** Turned off as a whole: every control fades, and the text stays readable. */
export const Disabled = meta.story({
  render: () => (
    <BothSurfaces>
      <FieldSet legend="Weekly summary" hint="Turn on email to change these." disabled>
        <Field label="Send it to">
          <Input type="email" defaultValue="sam@example.com" />
        </Field>
        <Checkbox label="Include finished tasks" defaultChecked />
        <Switch label="Pause while I'm away" />
      </FieldSet>
    </BothSurfaces>
  ),
});
