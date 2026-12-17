# FieldGroup

A field group only handles spacing: it stacks fields evenly, or puts short ones side by side. To name a
group with a legend, use a [`FieldSet`](field-set.md).

```tsx
import { Field, FieldGroup, Input } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<FieldGroup>
  <Field label="Street">
    <Input name="street" />
  </Field>
  <FieldGroup columns={[2, 1, 1]}>
    <Field label="City">
      <Input name="city" />
    </Field>
    <Field label="State">
      <Input name="state" />
    </Field>
    <Field label="ZIP">
      <Input name="zip" />
    </Field>
  </FieldGroup>
</FieldGroup>;
```

For when fields can share a row, see "Laying out a form" in
[Form fields](inputs.md).

## Using it

- **Without `columns`,** fields stack 20px apart, with 32px around a [`FieldSet`](field-set.md) that's
  directly inside. A [`FieldSeparator`](field-separator.md) stays 20px from what's next to it.
- **With `columns`,** they share a row in those proportions: `[2, 1, 1]` makes the first twice as wide as
  the others. Give one number for each field; extra fields start a new row.
- **It stacks by itself** when the group is narrower than 25rem (400px), in a sheet or a side panel as
  well as on a phone.
- **A row takes the width it's given.** Don't put it in something that shrinks to fit its content, such
  as an inline block: it would have no width there.
- **It doesn't name anything.** If the fields need a heading, put them in a [`FieldSet`](field-set.md).
