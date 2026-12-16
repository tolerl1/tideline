# Chips

Chips are small, rounded controls for labeling and choosing. tideline has four:

| Component          | Use it for                                                                                         |
| ------------------ | -------------------------------------------------------------------------------------------------- |
| `Badge`            | A short static label on an item, such as its type ("Weekly") or a count. Not clickable.            |
| `MenuChip`         | The current value of a filter or picker, such as "This week ▾". Pressing it opens a menu or sheet. |
| `ChoiceChip`       | One choice that's on or off. Alone it's a toggle; in a `ChoiceChipGroup`, one of a set.            |
| `SegmentedControl` | Two to four short, joined options that switch a view or order, such as Sort by Date / Name.        |

```tsx
import { ChoiceChipGroup, MenuChip, SegmentedControl } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<SegmentedControl
  legend="Sort by"
  options={[
    { value: "date", label: "Date" },
    { value: "name", label: "Name" },
  ]}
  value={sort}
  onChange={setSort}
/>;
```

## Choosing between them

- **A few options, always visible, switching how something shows:** `SegmentedControl`.
- **Choices that each show different content:** `Tabs`, not a chip. See the tabs guideline
  (`docs/guidelines/tabs.md`).
- **Many options, or options with longer labels, picked once:** `ChoiceChipGroup`, usually in a
  sheet or panel.
- **A filter in a toolbar that shows the current value and opens the choices:** `MenuChip`. It
  only triggers: open your own menu or sheet from `onClick`, and pass `expanded` while it's
  open.
- **A list of actions, not a value:** `Menu`, not a chip. See the menu guideline
  (`docs/guidelines/menu.md`).
- **Information, not a control:** `Badge`. If people can press it, it isn't a badge.

## A ChoiceChip alone

Pass `pressed` to say whether it's on, and change it in `onPressedChange`, which gets the new state:

```tsx
<ChoiceChip pressed={onlyUnread} onPressedChange={setOnlyUnread}>
  Only unread
</ChoiceChip>
```

## Groups

`ChoiceChipGroup` and `SegmentedControl` take an `options` array of `{ value, label, disabled? }`
and a controlled `value` with `onChange`. Labels can be text or text with an icon or badge.

- **Legend:** every group has a `legend`, such as "Category". It names the group for screen
  readers and isn't shown, as the options speak for themselves on screen. Put a visible heading
  nearby if the group needs one.
- **One is always chosen:** pressing the chosen option again keeps it chosen, so a group never
  ends with nothing selected. Start with a sensible default when you can.
- **Disabled options** stay visible at 50% opacity and are skipped by Tab.

## States

- **Selected:** the ink inversion, a `--foreground` fill with `--card` text, as the color
  guideline says. Screen readers hear it as "pressed".
- **Hover:** MenuChip and ChoiceChip borders turn `--foreground`; an unchosen segment gets a
  `--muted` fill. Hover doesn't show on touch screens.
- **Pressed:** a `--pressed` fill, at once; a selected ChoiceChip's ink fades toward the
  surface instead. The chosen segment doesn't react, since pressing it changes nothing.
- **Open:** a MenuChip with `expanded` has a `--muted` fill while its menu or sheet is open.
- **Focus:** keyboard focus shows a 2px `--ring` outline, offset 2px.

## Rules

1. **Tap targets:** ChoiceChips are at least 44px tall everywhere. MenuChips and segments are
   36px on desktop and grow to 44px on phones and touch screens.
2. **Keep labels short.** A ChoiceChip label that doesn't fit wraps, so the chip grows taller;
   segments never wrap their text, so use one or two words.
3. **Don't use a chip to show status.** A status gets text and an icon in the status color, on a
   card (see the color guideline), not a colored chip.
4. **Don't restyle chips with raw colors.** Use the tokens.
