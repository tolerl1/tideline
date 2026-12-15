# Sheet

A sheet is a modal panel for a short task: a small form, a choice, a confirmation. On phones it
floats along the foot of the screen; from 601px wide it's centred. While it's open the page
behind is dimmed, can't be reached with the keyboard or the pointer, and doesn't scroll.

```tsx
import { Button, Field, Input, Sheet } from "@tolerl1/tideline";

const [open, setOpen] = useState(false);

<Button onClick={() => setOpen(true)}>Rename</Button>
<Sheet
  open={open}
  onClose={() => setOpen(false)}
  title="Rename file"
  description="The new name shows everywhere the file is shared."
  actions={
    <>
      <Button variant="outline" size="lg" onClick={() => setOpen(false)}>Cancel</Button>
      <Button variant="accent" size="lg" type="submit" form="rename">Save</Button>
    </>
  }
>
  <form id="rename">
    <Field label="Name"><Input /></Field>
  </form>
</Sheet>;
```

## Opening and closing

- **The app owns `open`.** Escape and a click on the dimmed backdrop call `onClose`; set `open`
  to false there. A click inside the panel, or a drag that starts inside and ends outside,
  doesn't close it. There's no × button: Cancel, Escape and the backdrop are enough. (The
  navigation's More sheet has a Close button, because it has no Cancel.)
- **Focus** moves into the sheet when it opens and goes back to the button that opened it when
  it closes. Tab and Shift+Tab never reach the page behind it.
- **`title`** is required: it names the dialog for screen readers. `description` is read as the
  dialog's description.

## Buttons

`actions` sit at the foot, at the end, 8px apart. Cancel comes first (`outline`), then the
action that saves or applies (`accent`, per the button guideline), both `size="lg"`. Label the
action with what it does ("Save", "Move"), not "OK".

## PickerSheet

A PickerSheet is a sheet with a grid of choice chips, for picking one option from a handful:

```tsx
import { MenuChip, PickerSheet } from "@tolerl1/tideline";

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

- **Pressing a chip only marks it.** Apply reports the marked choice through `onApply` (even if
  it didn't change); set `open` to false there. Cancel calls `onClose` and drops the mark; the
  next time the sheet opens it starts from `value` again.
- Apply is disabled until a chip is marked. `applyLabel` and `cancelLabel` change the labels.
- `children` go between the chips and the buttons, such as a checkbox that changes what Apply
  does.
- Open it from a `MenuChip` with `aria-haspopup="dialog"` and `expanded` while it's open.

## Look

14px corners, a 1px `--border`, a `--card` fill, the large shadow and 16px padding (20px for a
PickerSheet). On phones the panel sits 12px from the sides and bottom and scrolls inside when
its content is taller than the screen; from 601px it's 420px wide (400px for a PickerSheet).
The backdrop is `--overlay`. Sheets fade and rise in over 150ms, without motion when the device
asks for reduced motion.

## Rules

1. **One task per sheet.** If it needs tabs or a second sheet, it's a page.
2. **Don't stack sheets.** Close one before opening another.
3. **Keep it short.** A sheet that scrolls on a desktop screen is too long.
4. **Toasts wait for the sheet.** A toast raised while a sheet is open sits behind it; show it
   after the sheet closes.
