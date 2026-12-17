# ChoiceChip

A choice chip is one choice that's on or off, such as a filter. For one choice from a set, use a
[`ChoiceChipGroup`](choice-chip-group.md).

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
- **A label that doesn't fit wraps,** so the chip grows taller.

For choosing a chip, states and the rules chips share, see [Chips](chips.md).
