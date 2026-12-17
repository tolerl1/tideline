# PickerSheet

A picker sheet is a [`Sheet`](sheet.md) with a grid of choice chips, for picking one option from a
handful.

```tsx
import { MenuChip, PickerSheet } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<MenuChip aria-haspopup="dialog" expanded={open} onClick={() => setOpen(true)}>
  {folderName}
</MenuChip>
<PickerSheet
  open={open}
  onClose={() => setOpen(false)}
  title="Move to folder"
  legend="Folder"
  options={folders}
  value={folder}
  onApply={(next) => {
    setFolder(next);
    setOpen(false);
  }}
/>;
```

How it opens and closes, its rules and, apart from its size, its look are the same as any
other [sheet's](sheet.md). For the
chips, see [ChoiceChipGroup](choice-chip-group.md).

- **Pressing a chip only marks it.** Apply reports the marked choice through `onApply` (even if
  it didn't change); set `open` to false there. Cancel calls `onClose` and drops the mark; the
  next time the sheet opens it starts from `value` again.
- Apply is disabled until a chip is marked. `applyLabel` and `cancelLabel` change the labels.
- `children` go between the chips and the buttons, such as a checkbox that changes what Apply
  does.
- Open it from a [`MenuChip`](menu-chip.md) with `aria-haspopup="dialog"` and `expanded` while it's open.
- It has 20px padding and is 400px wide from 601px.
