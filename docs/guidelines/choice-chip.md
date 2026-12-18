# ChoiceChip

A choice chip is one choice that's on or off, such as a filter. A `ChoiceChipGroup` shows a set of them
and lets people pick one.

## One chip

```tsx
import { ChoiceChip } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<ChoiceChip pressed={onlyUnread} onPressedChange={setOnlyUnread}>
  Only unread
</ChoiceChip>;
```

- **The app holds the state:** pass `pressed` to say whether it's on, and change it in
  `onPressedChange`, which gets the new state.
- **A label that doesn't fit wraps,** so the chip grows taller, in a group too.

## One choice from a set

```tsx
import { ChoiceChipGroup } from "@tolerl1/tideline";

<ChoiceChipGroup
  legend="Category"
  options={[
    { value: "gear", label: "Gear" },
    { value: "food", label: "Food and water" },
  ]}
  value={category}
  onChange={setCategory}
/>;
```

- **It suits a sheet or panel,** where there's room for big targets.
- **To ask in a sheet,** use a [`PickerSheet`](picker-sheet.md), which has the group built in.

To pick a control, see [Choosing a control](choosing.md). For a group's legend, options and default, and
the states and rules chips share, see [Chips](chips.md).
