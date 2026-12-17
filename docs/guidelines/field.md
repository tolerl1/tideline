# Field

A field puts a label above one control, and its hint and error below. With
`orientation="horizontal"`, it makes a settings row. Put an [`Input`](input.md),
[`Textarea`](textarea.md) or [`Select`](select.md) inside it.

```tsx
import { Field, Input } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Field label="Harbor" hint="Where the trip starts." error={errors.harbor}>
  <Input name="harbor" autoComplete="off" />
</Field>;
```

To pick a control, see [Choosing a control](choosing.md). For required fields, states and the rules all
fields share, see [Form fields](inputs.md). To group fields or put them side by side, see "Laying out a
form" in [Form fields](inputs.md).

## Parts

- **Label:** every field has one. Say what goes in it ("Harbor"), not an
  instruction ("Enter a harbor"). The label names the control for screen readers.
- **Hint:** optional help, such as the expected format. It stays visible when
  there's an error, so don't repeat it in the error.
- **Error:** set `error` to say what's wrong and how to fix it ("Pick a harbor on the coast").
  The control gets a danger border and `aria-invalid`, and screen readers read the hint and
  error with it. Clear the error as soon as the value is fixed: `undefined`, `null` and an
  empty or whitespace-only string all count as no error.
- **Required:** set `required` when the field must be filled in.
- **`orientation="horizontal"`** makes a settings row for a `Select` or a short `Input`: the label, hint
  and error on the left, and the control on the right, 14rem (224px) wide. It stacks when the field is
  narrower than 25rem (400px). Keep a `Textarea` vertical, and see "Settings rows" in
  [Form fields](inputs.md).
- **Ids:** inside a Field, the Field picks the control's `id` (the label points at it), so
  don't set one on the control. Its own `aria-describedby` is kept and added to the Field's.
