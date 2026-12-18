# PickerChip

A picker chip shows a choice's value and opens whatever the app connects, usually a
[`PickerSheet`](picker-sheet.md).

```tsx
import { PickerChip } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<PickerChip expanded={open} onClick={() => setOpen(true)}>
  This week
</PickerChip>;
```

- **It has no choices of its own:** open the sheet, or anything else, from `onClick`.
- **Open:** pass `expanded` while what it opens is open. The chip has a `--muted` fill then.
- **If it doesn't open a sheet,** set `aria-haspopup` to what it does open, such as `menu` or `listbox`.
  Screen readers say it, and it's `dialog` unless you set it.

To pick a control, see [Choosing a control](choosing.md). For states and the rules chips share, see
[Chips](chips.md).
