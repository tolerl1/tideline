# SegmentedControl

A segmented control joins two to four short options in one row, to switch a view or an order.

```tsx
import { SegmentedControl } from "@tolerl1/tideline";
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

- **Segments never wrap their text,** so use one or two words.
- **If each option shows different content,** use [`Tabs`](tabs.md).

For the legend, options and default, and the states and rules chips share, see [Chips](chips.md).
