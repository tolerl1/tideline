import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { Checkbox, RadioGroup, Switch, type RadioOption } from "../../src/index.js";

const REMINDERS: RadioOption[] = [
  { value: "daily", label: "Daily", hint: "Every morning." },
  { value: "weekly", label: "Weekly", hint: "Every Monday." },
  { value: "never", label: "Never", disabled: true },
];
const FILES = ["Notes", "Photos", "Music"];

const surface = (background: string): React.CSSProperties => ({
  display: "grid",
  gap: "var(--space-5)",
  maxInlineSize: "28rem",
  padding: "var(--space-6)",
  borderRadius: "var(--radius-xl)",
  border: "1px solid var(--border)",
  background: `var(--${background})`,
  color: "var(--foreground)",
});

/** A "select all" box that's mixed while only some files are chosen. */
function SelectAll(): React.ReactNode {
  const [chosen, setChosen] = useState(["Photos"]);
  return (
    <div>
      <Checkbox
        label="All files"
        checked={chosen.length === FILES.length}
        indeterminate={chosen.length > 0 && chosen.length < FILES.length}
        onChange={(event) => {
          setChosen(event.target.checked ? FILES : []);
        }}
      />
      <div style={{ paddingInlineStart: "var(--space-6)" }}>
        {FILES.map((file) => (
          <Checkbox
            key={file}
            label={file}
            checked={chosen.includes(file)}
            onChange={(event) => {
              setChosen(
                event.target.checked ? [...chosen, file] : chosen.filter((name) => name !== file),
              );
            }}
          />
        ))}
      </div>
    </div>
  );
}

/** A RadioGroup that holds its own choice. */
function Reminders({
  start,
  error,
  disabled = false,
  required = false,
}: {
  start?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
}): React.ReactNode {
  const [value, setValue] = useState(start);
  return (
    <RadioGroup
      legend="Reminders"
      hint="You can change this at any time."
      options={REMINDERS}
      {...(value === undefined ? {} : { value })}
      onChange={setValue}
      error={error}
      disabled={disabled}
      required={required}
    />
  );
}

const meta = preview.meta({
  title: "Components/Checkbox, radio and switch",
  component: Checkbox,
  parameters: { layout: "padded" },
  args: { label: "Send me a weekly summary", hint: "Every Monday morning." },
  render: (args) => (
    <div style={surface("card")}>
      <Checkbox {...args} />
    </div>
  ),
});

/** Try a Checkbox's label, hint, error and mixed state from the Controls panel. */
export const Playground = meta.story({});

/** Each control, on a card and on the page background. */
export const Controls = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <SelectAll />
          <Reminders start="daily" />
          <div>
            <Switch label="Notifications" hint="On this device only." defaultChecked />
            <Switch label="Play sounds" />
          </div>
        </div>
      ))}
    </div>
  ),
});

/** A required group with nothing chosen yet, and a checkbox that must be ticked. */
export const Required = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <p style={{ margin: 0, color: "var(--muted-foreground)", fontSize: "var(--text-sm)" }}>
            * Required
          </p>
          <Reminders required />
          <Checkbox label="Send me a weekly summary" />
          <Checkbox label="I agree to the terms" required />
          <Checkbox label="I agree to the house rules" required error="Agree to continue." />
        </div>
      ))}
    </div>
  ),
});

/** Errors, disabled controls, long text, and a checkbox used alone with aria-label. */
export const States = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <Checkbox label="I agree to the house rules" error="Agree to the rules to continue." />
          <Reminders error="Choose how often." />
          <div>
            <Checkbox label="Off and disabled" disabled />
            <Checkbox label="On and disabled" disabled defaultChecked />
            <Switch label="Off and disabled" disabled />
            <Switch label="On and disabled" disabled defaultChecked />
          </div>
          <Reminders start="weekly" disabled />
          <Checkbox label="Keep a copy of every message I send or receive on this device, even after I delete it everywhere else" />
          <Checkbox aria-label="Select this item" />
        </div>
      ))}
    </div>
  ),
});
