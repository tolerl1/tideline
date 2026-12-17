# Form fields

Fields collect what people type or choose: a name, a note, one option from a short list.
[`Field`](field.md) labels a control and shows its hint and error; [`Input`](input.md),
[`Textarea`](textarea.md) and [`Select`](select.md) are the controls. They're the browser's own
elements underneath, so forms, autofill, password managers and phone keyboards all behave as usual.

This page has the advice they share. Checkboxes, radio groups and switches have
[their own](selection.md).

## Choosing a control

| Control    | Use it for                                                                                           |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| `Input`    | One line of text: names, numbers, email addresses, search.                                           |
| `Textarea` | Several lines: notes, messages, descriptions.                                                        |
| `Select`   | One choice from a list of about 4 to 15 known options. For fewer, show them all with a `RadioGroup`. |

## Without a Field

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
- **Radio groups and checkboxes** have their own `required`; see the guidelines for
  [RadioGroup](radio-group.md) and [Checkbox](checkbox.md).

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
5. **Don't restyle controls with raw colors.** Use the tokens, as the [color guideline](color.md) says.
