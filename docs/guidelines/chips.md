# Chips

Chips are small, rounded parts for labeling and choosing: [`Badge`](badge.md),
[`PickerChip`](picker-chip.md), [`ChoiceChip` and `ChoiceChipGroup`](choice-chip.md), and
[`SegmentedControl`](segmented-control.md). This page has the advice they share. To pick one, or compare
them with checkboxes, radios and selects, see [Choosing a control](choosing.md).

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

- **Selected:** the ink inversion, a `--foreground` fill with `--card` text, as
  [Using color](color.md) says. Screen readers hear it as "pressed".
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
3. **Never color a chip to show status.** A status that's good or bad, such as Overdue, gets text and an icon in
   the status color, on a card (see [Using color](color.md)). In a table, only the icon gets the color, since
   colored text is too faint on a selected row. One that's neither, such as In progress, is plain
   text in a table, and plain text or a [`Badge`](badge.md) in a list.
4. **Don't restyle chips with raw colors.** Use the tokens.
