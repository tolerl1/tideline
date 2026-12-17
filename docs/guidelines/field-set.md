# FieldSet

A field set names a group of fields with a legend, such as an address or a list of checkboxes. Screen
readers say the legend when people enter the group. A [`FieldGroup`](field-group.md) only handles the
spacing between fields, and names nothing.

```tsx
import { Checkbox, Field, FieldSet, Input } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<FieldSet legend="Address" hint="Where we send your parcels.">
  <Field label="Street">
    <Input name="street" autoComplete="street-address" />
  </Field>
</FieldSet>;

<FieldSet legend="Days you can help" legendSize="label" required error={errors.days}>
  <Checkbox label="Saturday" name="days" value="saturday" />
  <Checkbox label="Sunday" name="days" value="sunday" />
</FieldSet>;
```

For when to group fields, and where `required` and `error` go, see "Laying out a form" in
[Form fields](inputs.md).

## Using it

- **`legendSize`:** `section` (the default) is a heading for part of a form, as big as a
  [`Card`](card.md)'s title. `label` is small, like a [`RadioGroup`](radio-group.md)'s legend, and
  puts rows close together. Use it for a list of checkboxes.
- **Hint:** goes under the legend, and stays visible when there's an error.
- **Error:** one message for the whole group, below its controls. It doesn't mark any control invalid.
- **`required`** puts an asterisk after the legend. Screen readers hear the word "required" after the
  legend; set `requiredText` to translate it.
- **`disabled`** turns off every control inside, and the form doesn't submit them. The legend and labels
  keep their full color.
- **Spacing:** it spaces its own children, so it needs a [`FieldGroup`](field-group.md) inside only for
  a row. Put several FieldSets in one FieldGroup, which leaves 32px around each.
