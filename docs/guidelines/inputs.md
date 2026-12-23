# Form fields

Fields collect what people type or choose: a name, a note, one option from a short list.
[`Field`](field.md) labels a control and shows its hint and error; [`Input`](input.md),
[`Textarea`](textarea.md) and [`Select`](select.md) are the controls. They're the browser's own
elements underneath, so forms, autofill, password managers and phone keyboards all behave as usual.

This page has the advice they share. Checkboxes, radio groups and switches have
[their own](selection.md). To pick between them all, see [Choosing a control](choosing.md).

## Laying out a form

| Part                                   | Use it for                                                             |
| -------------------------------------- | ---------------------------------------------------------------------- |
| [`FieldSet`](field-set.md)             | Fields that belong together under a legend, or a list of checkboxes.   |
| [`FieldGroup`](field-group.md)         | Even spacing, and short fields side by side, such as city, state, ZIP. |
| [`FieldSeparator`](field-separator.md) | A line between parts that a legend doesn't already set apart.          |

- **One column by default.** Put fields side by side only if they're short and people think of them as
  one answer. Keep their labels to a word or two: a label that wraps pushes its control down.
- **One visible heading per group.** A `RadioGroup` already has a legend, hint and error, so a lone one
  needs no `FieldSet`. If a `FieldSet` around it already says what it's for, set `legendHidden` on the
  `RadioGroup`. In a section with several groups, let each keep its small legend. Give the hidden legend
  its own words ("How often" in "Reminders"), since screen readers say both.
- **A card that holds one form with groups has no title.** A `FieldSet`'s legend looks just like a card's
  title, so a title right above the first legend reads as a doubled heading. Leave the title out and name
  the card with `aria-label`, such as "Account". A form without groups does get a card title.
- **A `ChoiceChipGroup` has no visible legend.** Put it in a `FieldSet` if it needs one.
- **Mark what must be filled in.** In a section of fields, set `required` on each field. Set it on the
  `FieldSet` for a list where at least one box must be ticked, or around a group with a hidden legend.
- **Put the error where the problem is.** Use a field's own `error` for one field, and the `FieldSet`'s
  for the group as a whole ("Pick at least one day").
- **Put the whole form in a `FieldGroup`.** It leaves 20px between fields and 32px around each `FieldSet`,
  so a legend clearly belongs to the fields below it. You don't need to set that space yourself.
- **Legends before lines.** Space and a legend usually set sections apart. Add a separator only where
  they don't.

## Settings rows

A list of settings has the text on the left and the control on the right, so people can scan one edge.

| Row                                                    | Use it for                                     |
| ------------------------------------------------------ | ---------------------------------------------- |
| [`Switch`](switch.md)                                  | On or off, applied the moment it's pressed.    |
| [`Checkbox`](checkbox.md) with `controlPosition="end"` | On or off, saved later with a Save button.     |
| [`Field`](field.md) with `orientation="horizontal"`    | A `Select`, or an `Input` for something short. |

- **Switches and checkboxes stay on the right** on phones. A horizontal Field stacks when it's narrower
  than 25rem (400px), because its control needs the room.
- **Don't mix switches and checkboxes in one list.** People can't tell which ones wait for Save.
- **Keep a form vertical.** Horizontal rows suit settings that people change one at a time, not a form
  they fill in from top to bottom.

## Without a Field

A control without a Field needs an `aria-label`, such as a search box in a toolbar:

```tsx
<Input type="search" aria-label="Search trips" placeholder="Search" />
```

A search field can also show a search icon and a filter button inside: see [Input](input.md).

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
  fields are required". Set `aria-required` on each control, so screen readers still say it there.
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

1. **Fields are at least 44px tall at every width,** with 16px text so phones don't zoom in. The one
   exception is the search field in a wide [DataTable's](data-table.md) strip, which is 36px tall with
   14px text when there's a mouse, like the buttons beside it; on phones and touch screens it's 44px too.
2. **Placeholders are examples, not labels.** They disappear as soon as someone types.
3. **Error text is `--danger`; hint and label are `--muted-foreground`.** Both pass contrast on
   `--card` and `--background`, so fields can sit on a card or on the page.
4. **Validate on submit or when a field loses focus,** not on every keystroke.
5. **Don't restyle controls with raw colors.** Use the tokens, as [Using color](color.md) says.
