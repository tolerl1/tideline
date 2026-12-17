# MenuChip

A menu chip shows the current value of a filter or picker, and opens the choices when it's pressed.

```tsx
import { MenuChip } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<MenuChip expanded={open} onClick={() => setOpen(!open)}>
  This week
</MenuChip>;
```

- **It only triggers:** open your own menu or sheet from `onClick`, such as a
  [`PickerSheet`](picker-sheet.md).
- **Open:** pass `expanded` while the menu or sheet is open. The chip has a `--muted` fill then.

For choosing a chip, states and the rules chips share, see [Chips](chips.md).
