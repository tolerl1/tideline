import preview from "../../.storybook/preview.js";
import { useState } from "react";
import { Checkbox, Field, Input, RadioGroup, Select, Textarea } from "../../src/index.js";

/** One column that may be narrower than a text input's default width, as it is on phones. */
const column: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
};
const surface = (background: string): React.CSSProperties => ({
  ...column,
  gap: "var(--space-5)",
  maxInlineSize: "28rem",
  padding: "var(--space-6)",
  borderRadius: "var(--radius-xl)",
  border: "1px solid var(--border)",
  background: `var(--${background})`,
  color: "var(--foreground)",
});

/** A boat list for the Select examples. */
function Boats(): React.ReactNode {
  return (
    <>
      <option value="heron">Heron</option>
      <option value="petrel">Petrel</option>
      <option value="tern">Tern</option>
    </>
  );
}

const meta = preview.meta({
  title: "Components/Inputs",
  component: Field,
  parameters: { layout: "padded" },
  args: { label: "Harbor", hint: "Where the trip starts.", children: null },
  render: (args) => (
    <div style={surface("card")}>
      <Field {...args}>
        <Input placeholder="Port Haven" />
      </Field>
    </div>
  ),
});

/** Try Field's label, hint and error from the Controls panel. */
export const Playground = meta.story({});

/** Each control in a Field, on a card and on the page background. */
export const Controls = meta.story({
  render: () => (
    <div style={{ ...column, gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <Field label="Harbor" hint="Where the trip starts.">
            <Input placeholder="Port Haven" />
          </Field>
          <Field label="Notes" hint="Shown to the crew.">
            <Textarea placeholder="Tide tables, gear, anything the crew should know" />
          </Field>
          <Field label="Boat">
            <Select defaultValue="heron">
              <Boats />
            </Select>
          </Field>
        </div>
      ))}
    </div>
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
    <div style={{ ...column, gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <p style={{ margin: 0, color: "var(--muted-foreground)", fontSize: "var(--text-sm)" }}>
            * Required
          </p>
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
        </div>
      ))}
    </div>
  ),
});

/** Errors, disabled controls, and a control used alone with aria-label. */
export const States = meta.story({
  render: () => (
    <div style={{ ...column, gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <Field label="Harbor" hint="Where the trip starts." error="Pick a harbor on the coast.">
            <Input defaultValue="Inland Lake" />
          </Field>
          <Field label="Notes" error="Keep notes under 200 words.">
            <Textarea defaultValue="Bring the spare oars." />
          </Field>
          <Field label="Boat" error="That boat is booked on this date.">
            <Select defaultValue="tern">
              <Boats />
            </Select>
          </Field>
          <Field label="Captain" hint="Set by the trip's organizer.">
            <Input defaultValue="R. Alder" disabled />
          </Field>
          <Field label="Return boat">
            <Select disabled defaultValue="petrel">
              <Boats />
            </Select>
          </Field>
          <Input type="search" aria-label="Search trips" placeholder="Search trips" />
        </div>
      ))}
    </div>
  ),
});
