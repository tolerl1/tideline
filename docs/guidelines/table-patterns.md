# Table patterns

[`DataTable`](data-table.md) has no built-in actions: deleting and editing rows are the app's own. This
page shows two patterns built from tideline's parts, a [`Sheet`](sheet.md) and a [`Toast`](toast.md):
delete with a confirmation and Undo, and one edit form for any number of rows. Copy and adapt them.

## Delete, with a confirmation and Undo

Offer Delete as a row action, with `tone: "danger"`, and as a selection action too if people may delete several at
once. Pressing it asks first:

```tsx
// `deleting` holds the rows to delete, or null while the sheet is closed.
const count = deleting?.length ?? 1;

<Sheet
  open={deleting !== null}
  onClose={() => setDeleting(null)}
  role="alertdialog"
  title={count === 1 ? "Delete this trail?" : `Delete ${count} trails?`}
  description="You can undo this right after it's deleted."
  actions={
    <>
      <Button variant="outline" size="lg" onClick={() => setDeleting(null)}>
        Cancel
      </Button>
      <Button variant="danger" size="lg" onClick={confirmDelete}>
        Delete
      </Button>
    </>
  }
/>;
```

- **Ask with the count:** "Delete 2 trails?", or "Delete this trail?" for one, or its name, whether it came from a
  row's ⋯ or the selection bar. Say that Undo follows.
- **Cancel is focused** when it opens, so a stray Enter deletes nothing. Side by side on wide screens,
  Delete stacks above Cancel on phones (the `alertdialog` role does that, see
  [Sheet](sheet.md)). Cancel or Escape changes nothing: the selection stays, and focus goes back to the
  button that asked.
- **Close it first, then remove the rows.** Set `open` to false, and take the rows out on the next task
  or when the server answers, not in the same update. The confirmation gives focus back to its button
  as it closes; then, when the rows go, the table keeps focus on a row or in its toolbar. Removed in the
  same update, the button is already gone and focus falls to the top of the page.
- **Then a toast with Undo:** "2 trails deleted", or "Trail deleted". The rows leave the table at once
  and the selection clears. Undo brings them back in their places, unselected; focus goes back to where
  it was before the toast.
- **When the delete really happens** is the app's choice. Either hold the server call until the toast
  goes without Undo, or delete at once and restore on Undo, if your server can.
- **One toast at a time:** a new message replaces the old, and its Undo with it. Carry out a held
  delete before you show the next message, such as a second delete or an edit's.
- **If Undo can't put a row back in its place,** such as after a new sort or on another page, reload
  the rows rather than guessing where it goes.

## Bulk edit

Offer Edit as a row action and a selection action. It opens one form, titled "Edit", whatever the count,
with the same fields: a drawer (`placement="end"`) on wide screens, and a bottom sheet at 600px and
narrower, where a drawer would cover the whole screen.

```tsx
// Your own hook over matchMedia: tideline has none.
const phone = useMediaQuery("(max-width: 600px)");
// `editing` holds the rows to edit, or null while the form is closed.
const rows = editing ?? [];

<Sheet
  open={editing !== null}
  onClose={() => setEditing(null)}
  placement={phone ? "auto" : "end"}
  title="Edit"
  description={
    rows.length > 1
      ? 'Only the fields you change are saved. "Mixed" means the rows have different values.'
      : undefined
  }
  actions={
    <>
      <Button variant="outline" size="lg" onClick={() => setEditing(null)}>
        Cancel
      </Button>
      <Button variant="accent" size="lg" type="submit" form="edit-rows">
        Save
      </Button>
    </>
  }
>
  <form id="edit-rows" onSubmit={save}>
    …
  </form>
</Sheet>;
```

- **Focus starts on the title,** "Edit", so a dropdown at the top doesn't open its picker on an iPhone.
  To start in a text field instead, mark it as [Sheet](sheet.md) shows.
- **Shared values show; the rest are "Mixed".** A text field the rows differ in is empty, with "Mixed"
  as its placeholder. A select gets a first option, "Mixed", only while the rows differ.
- **The hint** "Only the fields you change are saved. "Mixed" means the rows have different values."
  goes in the description when the form edits two or more rows. For one row it shows that row's values
  and needs no hint.
- **Save only what changed:** compare each field with what the form started with. A field left on
  "Mixed", a "Mixed" field typed in and cleared again, or a text field left empty, saves nothing for
  that field. With nothing changed, save nothing and say "Nothing changed".
- **After Save,** close the form, then clear the selection (`selected` and `onSelectionChange`) once
  the server answers, and say what happened: "3 trails updated", or "1 trail updated". The selection
  bar goes; the table keeps focus.
- **Cancel or Escape** saves nothing and keeps the selection.
- **If the save fails,** keep the selection and say so in an [`Alert`](alert.md), not a toast.

## Not covered

Editing values in cells, grouping on wide screens, arrow keys between cells, a totals row, right-click
menus and swipe actions aren't part of the table.
