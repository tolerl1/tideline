# Selection controls

[`Checkbox`](checkbox.md), [`RadioGroup`](radio-group.md) and [`Switch`](switch.md) turn things on and
off, or pick one option from a few. They're the browser's own inputs underneath, so forms, keyboards
and screen readers work as usual. This page has the advice they share.

## Choosing a control

| Use                              | For                                                                          |
| -------------------------------- | ---------------------------------------------------------------------------- |
| `Checkbox`                       | Yes or no in a form that's saved later, or choosing any number from a list.  |
| `Switch`                         | A setting that applies the moment it's pressed, with no Save button.         |
| `RadioGroup`                     | One of about two to six options in a form, when people should see them all.  |
| `Select`                         | One of a longer list of known options, or where space is tight.              |
| `ChoiceChipGroup`                | One of several short options in a sheet or panel, where big targets help.    |
| `SegmentedControl`, `ChoiceChip` | Changing how something is shown, such as a sort order or a filter that's on. |

For the last two rows, see [Chips](chips.md).

## Labels, hints and errors

- **Label:** the text beside the control names it, and pressing it works the control. Say what is
  true when it's on ("Send me a weekly summary"), and avoid negatives ("Don't send").
- **Hint:** optional help under the label.
- **Error:** `Checkbox` and `RadioGroup` take an `error` that says how to fix the problem. The
  control gets a `--danger` border and `aria-invalid`. An empty one counts as no error, as in a
  [Field](field.md).
- **Required:** `Checkbox` and `RadioGroup` take `required`, which puts an asterisk after the label or
  legend and tells screen readers. [Form fields](inputs.md) says when to mark fields and how to explain
  the asterisk. It doesn't check anything: show a missing answer with `error`.
- **A list of checkboxes** goes in a [`FieldSet`](field-set.md) with a small legend, which takes the hint,
  error and `required` for the whole list.
- **No links inside a label or hint:** the whole row is one target, so a link there is easy to miss
  or to press by accident. Put it next to the control.
- **Don't wrap them in a `Field`.** They carry their own label, hint and error. For a settings row, use a
  `Switch`, or a `Checkbox` with `controlPosition="end"`.

## States

- **Checked or on:** an `--accent` fill with an `--on-accent` tick, dash, dot or knob. Chips and the
  segmented control use ink instead; see Selection in the [color guideline](color.md).
- **Off:** an `--input` border on `--card`, so it shows on a card and on the page.
- **Hover:** the border of an off control turns `--foreground`. Hover doesn't show on touch screens.
- **Pressed:** an off control gets a `--foreground` border and a `--pressed` fill; a checked one's
  accent fades toward the surface. Pressing anywhere on the row shows it.
- **Focus:** keyboard focus shows a 2px `--ring` outline, offset 2px.
- **Disabled:** the row shows at 50% opacity and Tab skips it.

## Rules

1. **Never rely on color alone.** The tick, dash, dot and knob position show the state too.
2. **Tap targets:** every row is at least 44px tall on phones and touch screens. Stack rows without
   extra margins; they already have room between them there.
3. **Don't restyle them with raw colors.** Use the tokens.
