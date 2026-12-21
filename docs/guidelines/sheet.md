# Sheet

A sheet is a modal panel for a short task: a small form, a choice, a confirmation. On phones it
floats along the foot of the screen; from 601px wide it's centred. With `placement="end"` it's a
drawer at the side of the screen instead. While it's open the page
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

To pick one option from a handful, use a [`PickerSheet`](picker-sheet.md). For a few controls that apply
at once under a button, such as a table column's filter on a wide screen, use a [`Popover`](popover.md):
it isn't modal, and closes when people move on.

## Opening and closing

- **The app owns `open`.** Escape and a click on the dimmed backdrop call `onClose`; set `open`
  to false there. A click inside the panel, or a drag that starts inside and ends outside,
  doesn't close it. A centred or bottom sheet has no × button: Cancel, Escape and the backdrop are
  enough. (The navigation's More sheet has a Close button, because it has no Cancel.) A drawer has
  a × of its own.
- **Focus** moves into the sheet when it opens and goes back to the button that opened it when
  it closes. Tab and Shift+Tab never reach the page behind it.
- **`title`** is required: it names the dialog for screen readers. `description` is read as the
  dialog's description.

## Drawer

`placement="end"` puts the sheet at the end edge, where lines end: the right in English, the left in
right-to-left text. Use it for a record's details or an edit form that people open from a list or a
table, and that's too long for a centred sheet.

```tsx
<Sheet
  open={open}
  onClose={() => setOpen(false)}
  placement="end"
  title="Cedar Hollow Trail"
  closeLabel="Close details"
  actions={
    <>
      <Button variant="outline" size="lg" onClick={edit}>
        Edit
      </Button>
      <Button variant="danger" size="lg" onClick={remove}>
        Delete
      </Button>
    </>
  }
>
  <TrailDetails trail={trail} />
</Sheet>
```

- **Size:** from 601px wide it's the full height of the screen and 380px wide (at most 90% of the
  screen), flush with the edge, with square corners and a `--border` line on its inner side. Below
  601px it fills the screen, and its content stays clear of the notch and home bar.
- **The ×** sits at the end of the title row, named "Close", or `closeLabel`, with a tooltip. It calls
  `onClose`. On phones, where the drawer covers the backdrop, it's the only way to close it by tap.
- **Scrolling:** the title row and the actions stay put; only the content between them scrolls.
- **Focus** starts on the first control in the content or actions, such as an edit form's first field,
  never on the ×. With nothing to press, it starts on the drawer itself, so Escape closes it at once;
  Tab then reaches the ×. If the × has focus, the first Escape hides its tooltip, and the next closes
  the drawer.
- **Motion:** it slides in from its edge over 200ms, with no motion when the device asks for reduced
  motion.
- **It's modal.** Like every sheet, the page behind can't be used while it's open: close it before
  opening another row.

A [`PickerSheet`](picker-sheet.md) has no side placement.

## Buttons

`actions` sit at the foot, at the end, 8px apart. Cancel comes first (`outline`), then the
action that saves or applies (`accent`, per the [button guideline](button.md)), both `size="lg"`. Label
the action with what it does ("Save", "Move"), not "OK".

## Confirmation

Before something that's hard to take back, such as deleting, ask in a sheet with `role="alertdialog"`:
a question for the title ("Delete 2 trails?"), what happens next as the description, then Cancel
(`outline`) and the action itself (`danger` when it destroys something), both `size="lg"`.

```tsx
<Sheet
  open={open}
  onClose={() => setOpen(false)}
  role="alertdialog"
  title="Delete 2 trails?"
  description="You can undo this right after it's deleted."
  actions={
    <>
      <Button variant="outline" size="lg" onClick={() => setOpen(false)}>
        Cancel
      </Button>
      <Button variant="danger" size="lg" onClick={remove}>
        Delete
      </Button>
    </>
  }
/>
```

- **Focus starts on Cancel**, the first button, so a stray Enter doesn't destroy anything.
- **On phones** (600px and narrower) the buttons stack full width, the last one, the action, on top.
  Tab still goes Cancel then Delete, so on a phone it moves up: the order of the code decides it, and
  keeps Cancel first. From 601px they sit side by side at the end, Cancel first. A drawer
  (`placement="end"`) keeps its buttons side by side.
- **Close it before you change the page.** If the action removes the button that opened the sheet,
  such as a table row's ⋯, close the sheet first and remove the row after, so focus can go back to the
  page; a [`DataTable`](data-table.md) then keeps focus in the table.

## Look

14px corners, a 1px `--border`, a `--card` fill, the large shadow and 16px padding. On
phones the panel sits 12px from the sides and bottom and scrolls inside when its content is taller than
the screen; from 601px it's 420px wide. The backdrop is `--overlay`. Sheets fade and rise in over 150ms,
without motion when the device asks for reduced motion.

## Rules

1. **One task per sheet.** If it needs tabs or a second sheet, it's a page. A drawer holds one record.
2. **Don't stack sheets.** Close one before opening another.
3. **Keep it short.** A sheet that scrolls on a desktop screen is too long.
4. **Toasts wait for the sheet.** A toast raised while a sheet is open sits behind it; show it
   after the sheet closes.
