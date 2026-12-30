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

To pick one option from a handful, use a [`PickerSheet`](picker-sheet.md). To choose between a sheet, a
[`Popover`](popover.md) and a menu, see [Choosing feedback and overlays](feedback.md).

## Opening and closing

- **The app owns `open`.** Escape and a click on the dimmed backdrop call `onClose`; set `open`
  to false there. A click inside the panel, or a drag that starts inside and ends outside,
  doesn't close it. With a menu, popover or calendar open in the sheet, the first Escape or backdrop click
  closes only that. A centred or bottom sheet has no × button: Cancel, Escape and the backdrop are
  enough. (The navigation's More sheet has a Close button, because it has no Cancel.) A drawer has
  a × of its own.
- **Focus** moves to the sheet's title when it opens and goes back to the button that opened it when
  it closes. Tab and Shift+Tab never reach the page behind it. After a tap or a click that button shows no
  focus ring; for someone using a keyboard it does. Focus your own code moves is up to the browser:
  after a tap, `focus({ focusVisible: false })` asks for no ring.
- **`title`** is required: it names the dialog for screen readers. `description` is read as the
  dialog's description.

## Where focus starts

Focus starts on the title, so a screen reader reads it first, no control looks chosen, and a
dropdown at the top of a form doesn't open its picker on an iPhone. The title shows no focus ring, and
Tab goes on to the first control. A confirmation (below) starts on Cancel instead.

A form that people open to type in can start in its text field. Mark the field with the browser's
`autofocus` attribute, through a `ref`:

```tsx
// Outside the component, so it stays the same function.
const startHere = (field: HTMLInputElement | null) => field?.setAttribute("autofocus", "");

<Sheet open={open} onClose={close} title="Rename file">
  <Field label="Name">
    <Input ref={startHere} />
  </Field>
</Sheet>;
```

- **React's `autoFocus` doesn't work here.** It never sets the browser's `autofocus` attribute: it
  focuses the field once, when React first draws it, before the sheet is open. Focus then starts on the
  title, with no warning. It works only on a field that first appears while the sheet is already open.
- **The mark counts every time** the sheet opens, not only the first.
- **Mark one text field,** never a dropdown or an action. On phones it brings up the keyboard, so leave
  it out when people may want to read first.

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
  601px it fills the screen. Its content stays clear of a phone's safe areas (the status bar, the camera
  and the home indicator), and the drawer gets wider by the one beside it, so its fields don't shrink.
- **The ×** sits at the end of the title row, named "Close", or `closeLabel`, with a tooltip. It calls
  `onClose`. On phones, where the drawer covers the backdrop, it's the only way to close it by tap.
- **Scrolling:** as in every sheet, only what's between the title row, with its ×, and the actions scrolls.
- **Focus** starts on the title, as in any sheet, never on the ×, so Escape closes it at once; Tab then
  reaches the ×. If the × has focus, the first Escape hides its tooltip, and the next closes the drawer.
- **Motion:** it slides in from its edge over 200ms, with no motion when the device asks for reduced
  motion.
- **It's modal.** Like every sheet, the page behind can't be used while it's open: close it before
  opening another row.

A [`PickerSheet`](picker-sheet.md) has no side placement.

## Long content

Content taller than the screen scrolls inside the sheet. The title and the buttons stay in view, and
everything between them scrolls, the description included. That's the same in a plain sheet, a confirmation,
a [`PickerSheet`](picker-sheet.md) and a drawer, and there's nothing to set.

- **It opens at the top,** or at the field you mark as its starting place.
- **A focused field stops clear** of the title and the buttons, with its whole focus ring in view. Don't put
  the content in a scrolling box of your own: it cuts off the rings at its sides.
- **Once it's scrolled,** 12px of the sheet's own fill stays between the title and what scrolls under it.
- **The arrow and Page keys** scroll it from the title or a button, also when it holds only text.
- **In a very short window,** such as a phone on its side with large text, the title scrolls away too when
  less than 6rem (96px) would be left for the content. If that isn't enough, so do the buttons. They stay put
  again as soon as there's room.
- **A phone's keyboard** can cover the buttons while someone types. They're back when it closes.
- **Without `actions`** only the title stays. Put the buttons in `actions`, not in the content, or they scroll
  away with it. A form's Save goes there too, with `type="submit"` and the form's `id` in `form`.

- **Don't set the sheet's padding.** The title and the buttons reach across it to the sheet's edges, and with
  another padding they'd no longer line up.

## Buttons

`actions` sit at the foot, at the end, 8px apart, and 20px (`--space-5`) below the content: as far
as a form's fields are from each other, so the buttons don't look attached to the last field. That's
the same in every sheet, a drawer and a confirmation included, at every width; buttons that wrap or
stack stay 8px from each other. Don't add space of your own under the content. Cancel comes first
(`outline`), then the action that saves or applies (`accent`, per the [button
guideline](button.md)), both `size="lg"`. Label the action with what it does ("Save", "Move"), not
"OK".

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
phones the panel sits 12px from the sides and bottom, or at the phone's safe areas where they're larger,
and is never taller than the screen; from 601px it's 420px wide. The backdrop is `--overlay`. Sheets fade and rise in over 150ms,
without motion when the device asks for reduced motion.

## Rules

1. **One task per sheet.** If it needs tabs or a second sheet, it's a page. A drawer holds one record,
   or one edit form, which may be for [several records](table-patterns.md).
2. **Don't stack sheets.** Close one before opening another.
3. **Keep it short.** A sheet that scrolls on a desktop screen is too long.
4. **Toasts wait for the sheet.** A toast raised while a sheet is open sits behind it; show it
   after the sheet closes.
