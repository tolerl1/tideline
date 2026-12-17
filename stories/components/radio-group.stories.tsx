import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { RadioGroup, type RadioGroupProps, type RadioOption } from "../../src/index.js";
import { BothSurfaces, Panel, RequiredNote } from "../support/panel.js";

const REMINDERS: RadioOption[] = [
  { value: "daily", label: "Daily", hint: "Every morning." },
  { value: "weekly", label: "Weekly", hint: "Every Monday." },
  { value: "never", label: "Never", disabled: true },
];

/** A RadioGroup that holds its own choice, starting from `start`. */
function Reminders({
  start,
  ...props
}: Partial<RadioGroupProps> & { start?: string }): React.ReactNode {
  const [value, setValue] = useState(start);
  return (
    <RadioGroup
      legend="Reminders"
      hint="You can change this at any time."
      options={REMINDERS}
      {...props}
      {...(value === undefined ? {} : { value })}
      onChange={setValue}
    />
  );
}

const meta = preview.meta({
  title: "Forms/RadioGroup",
  component: RadioGroup,
  parameters: { layout: "padded" },
  args: {
    legend: "Reminders",
    hint: "You can change this at any time.",
    options: REMINDERS,
    onChange: () => {},
  },
  render: ({ value, ...args }) => (
    <Panel>
      <Reminders {...args} {...(value === undefined ? {} : { start: value })} />
    </Panel>
  ),
});

/** Try a RadioGroup's legend, hint, options and error from the Controls panel. */
export const Playground = meta.story({});

/** With a choice, with an error, and disabled. */
export const States = meta.story({
  render: () => (
    <BothSurfaces>
      <Reminders start="daily" />
      <Reminders error="Choose how often." />
      <Reminders start="weekly" disabled />
    </BothSurfaces>
  ),
});

/** A required group with nothing chosen yet. */
export const Required = meta.story({
  render: () => (
    <BothSurfaces>
      <RequiredNote />
      <Reminders required />
    </BothSurfaces>
  ),
});
