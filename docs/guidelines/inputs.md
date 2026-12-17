# Inputs

Fields collect what people type or choose: a name, a note, one option from a short list.
`Field` labels a control and shows its hint and error; `Input`, `Textarea` and `Select` are the
controls. They're the browser's own elements underneath, so forms, autofill, password managers
and phone keyboards all behave as usual.

```tsx
import { Field, Input, Select, Textarea } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Field label="Harbor" hint="Where the trip starts." error={errors.harbor}>
  <Input name="harbor" autoComplete="off" />
</Field>;
```

## Choosing a control

| Control    | Use it for                                                                                           |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| `Input`    | One line of text: names, numbers, email addresses, search. Set `type` for the right keyboard.        |
| `Textarea` | Several lines: notes, messages, descriptions. It starts at 3 rows and can be dragged taller.         |
| `Select`   | One choice from a list of about 4 to 15 known options. For fewer, show them all with a `RadioGroup`. |

## Field

- **Label:** every field has one, above the control. Say what goes in it ("Harbor"), not an
  instruction ("Enter a harbor"). The label names the control for screen readers.
- **Hint:** optional help below the control, such as the expected format. It stays visible when
  there's an error, so don't repeat it in the error.
- **Error:** set `error` to say what's wrong and how to fix it ("Pick a harbor on the coast").
  The control gets a danger border and `aria-invalid`, and screen readers read the hint and
  error with it. Clear the error as soon as the value is fixed: `undefined`, `null` and an
  empty or whitespace-only string all count as no error.
- **Required:** set `required` when the field must be filled in. See below.
- **Ids:** inside a Field, the Field picks the control's `id` (the label points at it), so
  don't set one on the control. Its own `aria-describedby` is kept and added to the Field's.

A control without a Field needs an `aria-label`, such as a search box in a toolbar:

```tsx
<Input type="search" aria-label="Search trips" placeholder="Search" />
```

## Required fields

Mark the fields that must be filled in with `required`. It puts a `--danger` asterisk after the label,
and tells screen readers the control is required (`aria-required`); they skip the asterisk itself.

```tsx
<p>* Required</p>

<Field label="Harbor" required error={errors.harbor}>
  <Input name="harbor" />
</Field>
```

- **Explain the asterisk once,** near the top of the form: "\* Required".
- **If every field is required, don't mark each one.** Say so once before the form instead: "All
  fields are required".
- **It doesn't check anything.** Validate on submit or when a field loses focus, and put the message
  in the Field's `error`.
- **The browser's own validation stays off,** so its popups never show. An app that wants them can set
  the native `required` on the control itself: `<Input required />`.
- **Radio groups and checkboxes** have their own `required`; see the selection guideline.

## States

- **Focus:** a 2px `--ring` outline, offset 2px. `Input` and `Textarea` show it on a click or tap too,
  because people are about to type.
- **Disabled:** shown at 50% opacity, skipped by Tab, and not editable. Prefer showing a value
  as plain text if it can never be edited.
- **Invalid:** a `--danger` border, from the Field's `error` or from `aria-invalid` on a control
  used alone.

## Rules

1. **Fields are at least 44px tall at every width,** with 16px text so phones don't zoom in.
2. **Placeholders are examples, not labels.** They disappear as soon as someone types.
3. **Error text is `--danger`; hint and label are `--muted-foreground`.** Both pass contrast on
   `--card` and `--background`, so fields can sit on a card or on the page.
4. **Validate on submit or when a field loses focus,** not on every keystroke.
5. **Don't restyle controls with raw colors.** Use the tokens, as the color guideline says.
