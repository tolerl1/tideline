# Choosing a control

This page helps you pick the part that lets people type something or choose a value. Each control's own
page shows how to use it.

| Control                                    | Use it for                                                                                                        |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| [`Input`](input.md)                        | One line of text: names, numbers, email addresses, search.                                                        |
| [`Textarea`](textarea.md)                  | Several lines: notes, messages, descriptions.                                                                     |
| [`Checkbox`](checkbox.md)                  | Yes or no in a form that's saved later, or choosing any number from a list.                                       |
| [`Switch`](switch.md)                      | A setting that applies the moment it's pressed, with no Save button.                                              |
| [`RadioGroup`](radio-group.md)             | One of about two to six options in a form, when people should see them all.                                       |
| [`Select`](select.md)                      | One of about 4 to 15 known options in a form, or where space is tight.                                            |
| [`SegmentedControl`](segmented-control.md) | One of two to four short options that are always in view and switch a view or order, such as Sort by Date / Name. |
| [`ChoiceChip`](choice-chip.md)             | One toggle that changes what's shown, such as a filter that's on or off.                                          |
| [`ChoiceChipGroup`](choice-chip.md)        | One of several or many options, short or long, picked once, usually in a sheet or panel where big targets help.   |
| [`PickerChip`](picker-chip.md)             | A filter in a toolbar that shows its current value, such as "This week ▾". Pressing it opens the choices.         |
| [`PickerSheet`](picker-sheet.md)           | One option from a handful, in a sheet with Apply and Cancel. A `PickerChip` usually opens it.                     |
| [`Calendar`](calendar.md)                  | A day picked from a month that stays on the page, where the pick changes what's beside it.                        |
| [`DateField`](date-field.md)               | A date in a form: people type it or pick it from a calendar, and phones show their own picker.                    |
| [`Menu`](menu.md)                          | Settings that change a view at once, tucked in a menu: checkbox items for columns shown, radio items for density. |

## Close calls

- **`RadioGroup` or `Select`:** for fewer than four options, show them all with a `RadioGroup`. From four
  to six, use it if people should compare the options, and a `Select` if space is tight.
- **`Checkbox` or `Switch`:** a `Checkbox` waits for a Save button, and a `Switch` doesn't.
- **A setting with a few options that applies at once,** such as light or dark mode: a `Select` in a
  [settings row](inputs.md), even for two or three options, since the row shows its label. A `SegmentedControl` also
  fits, where the options explain themselves: its legend isn't shown. A `RadioGroup` is for a form with a Save button.
- **`ChoiceChipGroup` or `PickerSheet`:** a `PickerSheet` has the group built in. Use the group by itself
  in a panel, or in a sheet that asks for more than one thing.
- **`PickerChip` and `PickerSheet`** go together: the chip shows the value, and the sheet changes it.
- **`SegmentedControl` or a `Menu`'s radio items:** keep a view setting in sight with a
  `SegmentedControl` when people change it often. Put it in a View menu with related settings when space
  is tight or it's rarely changed.

## When it isn't one of these

- **Choices that each show different content:** [`Tabs`](tabs.md).
- **A list of actions, not a value:** [`Menu`](menu.md).
- **A few controls in a small panel under a button,** such as a column's filter: put them in a
  [`Popover`](popover.md).
- **Many records to sort, compare and open,** such as reports or files: a
  [`DataTable`](data-table.md). For a handful of items in a card, with nothing to sort, search or
  select, a simple [`List`](list.md) is enough.
- **Information, not a control:** [`Badge`](badge.md). If people can press it, it isn't a badge.

To tell people something, or open something over the page, see
[Choosing feedback and overlays](feedback.md). For anything else that isn't here, see [What tideline doesn't include](not-included.md).

For the advice that several controls share, such as labels, errors and states, see
[Form fields](inputs.md), [Selection controls](selection.md) and [Chips](chips.md).
