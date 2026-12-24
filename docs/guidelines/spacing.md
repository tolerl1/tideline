# Spacing and type

Which size tokens to use in your own layout. Components already have their own spacing and type, so you only
set what's between and around them.

| Token               | Size  | Use it for                                                                                          |
| ------------------- | ----- | --------------------------------------------------------------------------------------------------- |
| `--space-1`         | 4px   | A label and its control, or a line and the hint below it.                                           |
| `--space-2`         | 8px   | Buttons side by side, or an icon and its text.                                                      |
| `--space-3`         | 12px  | Stat tiles, a name and its amount, a title and the actions that wrap below it.                      |
| `--space-4`         | 16px  | Between cards in a grid, above a table, fields side by side, and a phone page's sides.              |
| `--space-5`         | 20px  | Between fields, a sheet's content and its buttons, the sidebar and the page, and at the page's top. |
| `--space-6`         | 24px  | Between a page's title and its sections, stacked cards included.                                    |
| `--space-8`         | 32px  | Around a group of fields in a form.                                                                 |
| `--text-xs`         | 12px  | Badges, tooltips, and small headings over a group.                                                  |
| `--text-sm`         | 14px  | Labels, hints, captions, buttons, tabs and menus.                                                   |
| `--text-base`       | 16px  | Body text, what people type, and card and sheet titles.                                             |
| `--text-lg`         | 18px  | The app's name in the sidebar.                                                                      |
| `--text-2xl`        | 24px  | A key figure.                                                                                       |
| `--text-3xl`        | 30px  | The page's title.                                                                                   |
| `--weight-regular`  | 400   | Body text, labels and hints.                                                                        |
| `--weight-medium`   | 500   | Buttons, tabs, navigation, and an alert's or empty state's title.                                   |
| `--weight-semibold` | 600   | Page, card and sheet titles, legends and key figures.                                               |
| `--radius-sm`       | 6px   | Checkboxes and other very small parts.                                                              |
| `--radius-md`       | 8px   | Parts inside another: menu items, tabs, small buttons. Tooltips too.                                |
| `--radius-lg`       | 10px  | Buttons, fields, menus and popovers.                                                                |
| `--radius-xl`       | 14px  | Cards, stat tiles, sheets, alerts, toasts and the sidebar.                                          |
| `--radius-full`     | round | Badges and pills.                                                                                   |

A figure with its label shows how they go together:

```css
.figure {
  display: grid;
  gap: var(--space-1);
  color: var(--muted-foreground);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.figure strong {
  color: var(--foreground);
  font-size: var(--text-2xl);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-tight);
}
```

## Rules

1. **Use a token, never a number.** The page's structure has a few sizes of its own, such as its widths and
   the room for the bottom bar: see [Page layouts](layouts.md) and [Page navigation](nav.md).
2. **Closer means related.** Inside a group, use less space than around it.
3. **Set space with `gap` on the parent,** not with margins on each part, and set `margin: 0` on your
   headings and paragraphs.
4. **Every size comes from the table.** An unstyled `h1` or `h2` gets the browser's own size, which isn't in
   the scale.
5. **Line height:** `--leading-tight` for titles, figures and buttons, and `--leading-normal` for everything
   people read.
6. **Emphasize with weight, not size,** and stop at semibold: nothing in tideline uses `--weight-bold`.

`--text-xl`, `--radius-2xl` and the spaces from `--space-10` up have no set use on a page.

## Sizes not to copy

Some components use sizes of their own that aren't tokens. They're right where they are, but don't use them
in your layout:

- **18px** of padding in a [`Card`](card.md) or [`StatTile`](stat.md). For a box of your own, use
  `--space-4`.
- **11px, 13px and 15px** text, in the [`BottomNav`](bottom-nav.md), in a [`PickerChip`](picker-chip.md) and
  a compact [`DataTable`](data-table.md), and in the [`Sidebar`](sidebar.md).
- **2px, 6px, 10px and 14px** of space inside small parts, such as buttons, chips and list rows.
