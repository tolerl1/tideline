# ChoiceChipGroup

A choice chip group shows a set of chips and lets people pick one. It suits a sheet or panel, where
there's room for big targets.

```tsx
import { ChoiceChipGroup } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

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

- **Its chips are [`ChoiceChip`](choice-chip.md)s,** so long labels wrap in the same way.
- **To ask in a sheet,** use a [`PickerSheet`](picker-sheet.md), which has the group built in.

For the legend, options and default, and the states and rules chips share, see [Chips](chips.md).
