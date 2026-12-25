# Page layouts

How to put tideline's parts together into a whole page. Start with the frame in
[Page navigation](nav.md): the sidebar, the bottom bar and the space around the page. This page covers what
goes inside `<main>`. The [example app](../../examples/basic) uses the
same layouts and styles.

tideline styles its components, not the page around them, so add these styles yourself:

```css
body {
  margin: 0;
  background: var(--background);
  color: var(--foreground);
  font-family: var(--font-sans);
}

main {
  max-width: 72rem;
  min-width: 0;
}

/* The page: its header, then its sections. */
.page {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);
}

/* A page of forms or settings. */
.page-narrow {
  max-width: 40rem;
}

.page-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.page-header h1 {
  margin: 0;
  font-size: var(--text-3xl);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-tight);
}

.page-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.page-cards {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  align-items: start;
}

@media (min-width: 1001px) {
  .page-cards {
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  }
}
```

## Every page

- **One `h1`,** which says what the navigation calls the page. It's 30px (`--text-3xl`) and semibold
  (`--weight-semibold`), and sits on the page, not in a card.
- **The page's actions** share the title's row, at its end, and wrap below it on phones. Put one `primary`
  [`Button`](button.md) last, `ghost` icon buttons before it, and the rest in a [`Menu`](menu.md).
- **A filter for the whole page,** such as a [`PickerChip`](picker-chip.md), goes there too.
- **Where it sits:** beside the sidebar, at its start. On a very wide screen the rest stays empty.
- **Space:** 16px (`--space-4`) at a phone's sides, or its safe area where that's larger. 24px
  (`--space-6`) between sections. See [Spacing and type](spacing.md).
- **Loading, failed and empty** take the content's place, and the title stays. See
  [Skeleton](skeleton.md) for all four states.

## When to use a Card

| Content                                      | Put it                                                             |
| -------------------------------------------- | ------------------------------------------------------------------ |
| A list, a summary, a chart, a form, settings | In a [`Card`](card.md), one topic each.                            |
| Key figures                                  | On the page, in a [`StatRow`](stat.md). Each tile is its own card. |
| A [`DataTable`](data-table.md)               | On the page. It has its own box.                                   |
| An [`Alert`](alert.md)                       | On the page, above what it's about, or inside the card it's about. |

## Overview

What matters now, most important first. Code:
[`Overview.tsx`](../../examples/basic/src/sections/Overview.tsx).

1. The title, with a filter for the whole page if it has one.
2. Key figures, in a `StatRow` of about four.
3. An `Alert`, only while something needs attention.
4. Cards: a [`Meter`](meter.md), a short [`List`](list.md) with a link to the full page, or a
   [`Calendar`](calendar.md) with what's on the picked day.

- **On phones,** the cards stack in one column, in order of importance, and the tiles wrap two to a row.
- **From 1001px,** the cards sit side by side, a narrow one and a wide one. A chart needs the wide one: if it
  comes first, swap the two column widths.
- **The `Alert` is for one thing people should act on,** even if a figure counts it too. Leave it out when a list on
  the page already shows it.

## List

Many items to find, sort and act on. Code:
[`Tasks.tsx`](../../examples/basic/src/sections/Tasks.tsx) and
[`TaskTable.tsx`](../../examples/basic/src/sections/TaskTable.tsx).

1. The title, with the action that adds an item as its `primary` button.
2. An `Alert`, only when a change failed.
3. The `DataTable`, with its own search, filters and pager. Put nothing below it.

- **On phones,** the table stacks its rows by itself. Its capsule pager needs the right space under it: see
  "On phones" in [DataTable](data-table.md).
- **A handful of items** with nothing to sort or search needs only a `List` in a `Card`.

## Form

A short form goes in a [`Sheet`](sheet.md), opened from the page it belongs to. A long one is its own page.
Code: the New task sheet in
[`Tasks.tsx`](../../examples/basic/src/sections/Tasks.tsx), and the
profile form in
[`Settings.tsx`](../../examples/basic/src/sections/Settings.tsx).

1. The title.
2. A `danger` `Alert`, only when saving failed.
3. One `Card` that holds the whole form in a [`FieldGroup`](field-group.md).
4. The `accent` submit button, last in the form and at its start.

- **At most 40rem wide,** lined up at the start, so labels, fields and errors stay close together.
- **With groups, the card has no title:** their legends are the headings. See "Laying out a form" in
  [Form fields](inputs.md).
- **On phones,** fields side by side stack by themselves.

## Settings

Code: [`Settings.tsx`](../../examples/basic/src/sections/Settings.tsx).

1. The title, with no actions.
2. One `Card` for each topic, the ones people change most first.

- **At most 40rem wide,** like a form, so each switch stays near its label.
- **Keep the two kinds apart.** Settings that apply at once, with a [`Switch`](switch.md), go in one card.
  Settings that wait for Save, with a [`Checkbox`](checkbox.md), go in another with their button.
- **On phones,** nothing moves: the cards are already in one column.
