import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { Checkbox } from "../../src/index.js";
import { BothSurfaces, Panel, RequiredNote } from "../support/panel.js";

const FILES = ["Notes", "Photos", "Music"];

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

const meta = preview.meta({
  title: "Forms/Checkbox",
  component: Checkbox,
  parameters: { layout: "padded" },
  args: { label: "Send me a weekly summary", hint: "Every Monday morning." },
  render: (args) => (
    <Panel>
      <Checkbox {...args} />
    </Panel>
  ),
});

/** Try a Checkbox's label, hint, error and mixed state from the Controls panel. */
export const Playground = meta.story({});

/** Ticked, mixed, with an error, disabled, with long text, and alone with aria-label. */
export const States = meta.story({
  render: () => (
    <BothSurfaces>
      <SelectAll />
      <Checkbox label="I agree to the house rules" error="Agree to the rules to continue." />
      <div>
        <Checkbox label="Off and disabled" disabled />
        <Checkbox label="On and disabled" disabled defaultChecked />
      </div>
      <Checkbox label="Keep a copy of every message I send or receive on this device, even after I delete it everywhere else" />
      <Checkbox aria-label="Select this item" />
    </BothSurfaces>
  ),
});

/** Checkboxes that must be ticked, beside one that's optional. */
export const Required = meta.story({
  render: () => (
    <BothSurfaces>
      <RequiredNote />
      <Checkbox label="Send me a weekly summary" />
      <Checkbox label="I agree to the terms" required />
      <Checkbox label="I agree to the house rules" required error="Agree to continue." />
    </BothSurfaces>
  ),
});

/** Settings that are saved later, with each box at the end of its row. */
export const AtTheEnd = meta.story({
  render: () => (
    <BothSurfaces>
      <div>
        <Checkbox
          label="Weekly summary"
          hint="Every Monday morning."
          controlPosition="end"
          defaultChecked
        />
        <Checkbox label="Tips for new features" controlPosition="end" />
        <Checkbox
          label="Share my calendar"
          error="Connect a calendar first."
          controlPosition="end"
        />
        <Checkbox label="Reminders" controlPosition="end" disabled />
      </div>
    </BothSurfaces>
  ),
});
