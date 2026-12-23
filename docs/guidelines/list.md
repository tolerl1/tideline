# List

`List` and `ListRow` show a short set of items inside a card: files, tasks, messages, devices.
Each row has a title, optional quiet detail, and an optional value at the end. Rows are divided
by thin lines, with none under the last.

```tsx
import { Card, List, ListRow } from "@tolerl1/tideline";

<Card title="Recent files">
  <List>
    <ListRow title={<a href="/files/notes">Trip notes</a>} meta="Documents" trailing="12 KB" />
    <ListRow title="Water the plants" meta="Tue" trailing="Due today" />
  </List>
</Card>;
```

## Parts

| Prop           | Use it for                                                                                      |
| -------------- | ----------------------------------------------------------------------------------------------- |
| `title`        | What the item is. Long titles wrap. Put a link here to open the item.                           |
| `meta`         | Quiet detail after the title, or below it if there's no room, such as a date. 14px muted text.  |
| `trailing`     | A short value at the end, such as a size or a status. It never wraps and uses tabular numbers.  |
| `trailingTone` | `positive`, `warning`, `danger` or `info`: colors the trailing text by status. See Rules below. |
| `children`     | Content under the row's top line, such as a `Meter` showing the item's progress.                |

## Links

A link in the title reads as ink, not as a blue browser link: it has a thin underline, thicker
on hover (except on touch screens), gets a `--pressed` fill while pressed, and shows the 2px `--ring` focus outline. On phones and touch screens its tap area is
at least 44px tall, so linked rows are a little taller there. Link the title only, not the
whole row, so the row's other parts stay selectable and screen readers hear one clear link.

## Rules

1. **Toned rows go on cards.** Status text is tested against `--card` only, so a row with a
   `trailingTone` must sit inside a `Card`. Rows without a tone may also sit on `--background`.
2. **Color is never the only signal.** The trailing text must say what the tone means ("Failed",
   "Due today", "+3"), so it still reads without the color.
3. **Use `danger` sparingly.** It's for real problems, not for every value that goes down.
4. **Keep `meta` to one short detail.** It follows the title on the same line, or takes the next one when
   there's no room. One too long for a line by itself wraps, and could break in the middle of a date.
5. **Keep it short.** A list in a card shows a handful of rows, then a link to the full set.
   Large, sortable sets of data aren't lists: use a [`DataTable`](data-table.md).
