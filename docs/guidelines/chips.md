# Chips

Chips are small, rounded parts for labeling and choosing. This page helps you pick one, and has the
advice they share.

| Component                                  | Use it for                                                                                         |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| [`Badge`](badge.md)                        | A short static label on an item, such as its type ("Weekly") or a count. Not clickable.            |
| [`PickerChip`](picker-chip.md)             | The current value of a filter or picker, such as "This week ▾". Pressing it opens a menu or sheet. |
| [`ChoiceChip`](choice-chip.md)             | One toggle that's on or off.                                                                       |
| [`ChoiceChipGroup`](choice-chip-group.md)  | One choice from a set of chips.                                                                    |
| [`SegmentedControl`](segmented-control.md) | Two to four short, joined options that switch a view or order, such as Sort by Date / Name.        |

## Choosing between them

- **A few options, always visible, switching how something shows:** `SegmentedControl`.
- **Choices that each show different content:** [`Tabs`](tabs.md), not a chip.
- **Many options, or options with longer labels, picked once:** `ChoiceChipGroup`, usually in a
  sheet or panel.
- **A filter in a toolbar that shows the current value and opens the choices:** `PickerChip`.
- **A list of actions, not a value:** [`Menu`](menu.md), not a chip.
- **Information, not a control:** `Badge`. If people can press it, it isn't a badge.

To compare them with checkboxes, radios and selects, see [Selection controls](selection.md).

## Groups

`ChoiceChipGroup` and `SegmentedControl` take an `options` array of `{ value, label, disabled? }`
and a controlled `value` with `onChange`. Labels can be text or text with an icon or badge.

- **Legend:** every group has a `legend`, such as "Category". It names the group for screen
  readers and isn't shown, as the options speak for themselves on screen. If a
  `ChoiceChipGroup` needs a visible heading, put it in a [`FieldSet`](field-set.md).
- **One is always chosen:** pressing the chosen option again keeps it chosen, so a group never
  ends with nothing selected. Start with a sensible default when you can.
- **Disabled options** stay visible at 50% opacity and are skipped by Tab.

## States

- **Selected:** the ink inversion, a `--foreground` fill with `--card` text, as the
  [color guideline](color.md) says. Screen readers hear it as "pressed".
- **Hover:** PickerChip and ChoiceChip borders turn `--foreground`; an unchosen segment gets a
  `--muted` fill. Hover doesn't show on touch screens.
- **Pressed:** a `--pressed` fill, at once; a selected ChoiceChip's ink fades toward the
  surface instead. The chosen segment doesn't react, since pressing it changes nothing.
- **Focus:** keyboard focus shows a 2px `--ring` outline, offset 2px.

## Rules

1. **Tap targets:** ChoiceChips are at least 44px tall everywhere. PickerChips and segments are
   36px on desktop and grow to 44px on phones and touch screens.
2. **Keep labels short.** [`ChoiceChip`](choice-chip.md) and
   [`SegmentedControl`](segmented-control.md) say what happens to long ones.
3. **Don't use a chip to show status.** A status gets text and an icon in the status color, on a
   card (see the [color guideline](color.md)), not a colored chip.
4. **Don't restyle chips with raw colors.** Use the tokens.
