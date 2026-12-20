# DataTable, wide layout: column widths, the pinned columns and the whole-table check (F14e2)

Status: in review

## Goal

People make a column wider to read it, or narrower to fit more, by dragging its edge or with the
arrow keys, and the table remembers it with the other View settings; View → Reset column widths puts
the defaults back (D-220, D-224, D-297). When the table scrolls sideways, the checkboxes and the row's
name stay in view. Last, the whole wide table is checked at once, with every part on: menus, popovers,
tap areas, hover, high contrast, motion and contrast (D-254, D-295). `DataTable` stays unexported
until F15 (D-300).

## Acceptance criteria

- AC-1: Dragging a column's edge (D-224, D-369):
  - Each shown data column's heading has a resize handle on its end edge; the checkbox and ⋯
    columns keep their fixed widths. A press, click or double-click on the handle never sorts or
    opens a filter. Dragging it changes that
    column's width by the pointer's move (mirrored in right-to-left text), between 80px (120px for the
    first column) and 960px.
  - The first resize fixes every shown column at the width it has then, so only the dragged column
    changes. When the columns then add up to less than the box, an empty filler column, hidden from
    screen readers, takes the rest, so row lines and fills still reach the edge; when they add up to
    more, the table scrolls sideways. A column that shows again, or is new, after a resize takes
    its own width or its `width`, else 120px, and the filler gives up the room.
  - A cancelled drag (`pointercancel`) puts the width back and reports nothing.
  - The handle's 2px line shows in `--input` while the heading row is hovered, and in `--accent` on
    the handle's own hover, while dragging (its pressed look) and on keyboard focus, with the usual
    focus ring; hover only inside `@media (hover: hover)`.

  Test: `DataTable.browser.test.tsx` › resizing › drags a column wider and narrower; › keeps other
  columns as they were; › stops at the least and most width; › fills the rest after a resize; ›
  mirrors the drag in right-to-left text; › a column shown again after a resize; › a cancelled drag
  puts the width back; › the handle never sorts

- AC-2: Resizing with the keyboard (D-224, D-370):
  - The handle is a focusable `separator` after the heading's sort and filter buttons, named "Resize
    <label> column" (words in `viewText`), with its width as its value (`aria-valuenow`, with
    `aria-valuemin` and `aria-valuemax`).
  - Right and Left arrows widen and narrow by 16px (swapped in right-to-left text); Enter, or a
    double-click on the handle, fits the column to its widest shown text and its heading.

  Test: resizing › resizes with the arrow keys; › swaps the arrows in right-to-left text; › Enter and a
  double-click fit the content; › names the handle with its width

- AC-3: Saved with the other settings (D-220, D-365, D-370):
  - Widths are part of the view, `widths` (column key to px). They're saved under `settingsKey`, or
    kept by the app through `view` and `onViewChange`, as density and hidden columns are (F14e). A
    drag reports once, on release; each arrow key or fit reports at once.
  - A saved width that isn't a finite number, or is for an unknown column, is ignored; one outside
    80–960px (120–960px for the first column) is brought inside. Settings saved before F14e2, with no
    `widths`, still load.
  - Hiding a column keeps its width for when it shows again.

  Test: resizing › saves widths under its key and restores them; › reports a drag once on release; ›
  follows widths in a controlled view; › ignores bad saved widths; › keeps a hidden column's width

- AC-4: Reset column widths (D-229, D-297):
  - The View menu has a "Reset column widths" item with the `width` icon between the density set and
    the column list, each set apart by a line. It's disabled while no column has a width of its own.
  - Choosing it drops every saved width, so columns go back to their `width` or shared space, closes
    the menu and gives focus back to View.

  Test: view › resets column widths; › Reset is off with nothing to reset

- AC-5: Pinned columns (D-224, D-366):
  - When the table scrolls sideways, the checkbox column and the first column stay at the start
    edge (the right in right-to-left text), with a line along the pinned area's end while the table
    is wider than its box. With no checkboxes, the first column stays alone.
  - The first column stops being pinned when it and the checkbox column would take more than 40% of
    the box's visible width; the checkbox column stays. This follows the box's width and the column's
    width as they change. With no checkboxes, the first column unpins when it alone would take more
    than 40%.
  - Keyboard focus moving to a cell scrolls it clear of the pinned area
    (`scroll-padding-inline-start`), as stuck headings already do for rows (D-333).
  - Pinned cells keep the row's look: hover fill, selected tint, pressed and focus, and the stuck
    headings stay above the rows when the box scrolls both ways.

  Test: pinned columns › pins the checkbox and first column; › pins the first column alone without
  checkboxes; › unpins the first column past 40% of the box; › pins to the right in right-to-left
  text; › pinned cells match their row; › focus scrolls clear of the pinned area; › the corner
  heading stays above both ways in endless scroll

- AC-6: Touch screens (D-367): on `pointer: coarse` there is no drag handle: its line doesn't show
  and it takes no touch (`pointer-events: none`), and columns keep their saved or default widths.
  It stays in the Tab order, showing its line and focus ring when focused, so a keyboard still
  resizes, and Reset still works. With a fine pointer, windows 760px and narrower keep the thin
  handle: it's the one control there without a 44px area, since it's a mouse-only edge and the
  keyboard has the arrows.

  Test: resizing › no drag handle on a touch screen; › a keyboard still resizes on a touch screen; ›
  a narrow window with a mouse keeps the handle

- AC-7: The whole-table check (D-254, D-295), in one table with search, selection, filters, row
  actions, View and a pager:
  - The View menu, a row's ⋯ menu and a filter popover each move with the arrow keys, close on
    Escape and give focus back to their button.
  - `touch.browser.test.tsx` › a "whole data table" scene: every control has a 44px tap area at
    760px and narrower and on coarse pointers, apart from the resize handle with a fine pointer
    (D-367), which the scene checks is gone on a coarse pointer and present at 760px with a fine one; hover changes nothing on a touch screen, and every
    control with a hover look has a pressed look, on `--card` and `--background` in both palettes
    and modes.
  - `forced-colors.browser.test.tsx`: the resize handle's line and focus, the pinned area's line and
    a selected pinned cell show in high-contrast mode.
  - Reduced motion: the handle's fade and every other transition in the table stop.
  - Contrast: headings sit only on `--card`, so the handle's lines are checked there, in both
    palettes and modes: `--input` and `--accent` on `--card` at 3:1, in `test/token-names.ts` and
    `docs/guidelines/color.md` if not there yet. The pinned area's line is decoration in `--border`,
    as between rows (D-308).

  Test: `DataTable.browser.test.tsx` › whole table › menus and popovers move, close and give focus
  back; › stops every transition under reduced motion; `touch.browser.test.tsx` › the "whole data
  table" scene in every hover and press check, and › the whole data table › has 44px tap areas at
  760px, apart from the mouse's resize handles (D-367); › has 44px tap areas and no drag handle on a
  touch screen; › a resize handle shows its line on hover and in the accent when pressed;
  `forced-colors.browser.test.tsx` › a data table's resize handle and pinned area;
  `test/hover.test.ts`; the existing `--input` and `--accent` on `--card` pairs in
  `test/token-names.ts`

- AC-8: Storybook and docs: the "View and saved settings" story gains wide columns, so it resizes,
  pins and scrolls sideways; the catalog check's list updated; a "Column widths and pinned columns"
  section in `docs/guidelines/data-table.md`; F14e's doc marked done.

  Test: `test/catalog.test.ts` (story list and API strings); `pnpm check` Storybook check

## Approach

`DataTableView` gains `widths?: Record<string, number>`, cleaned and clamped in `cleanView`, so the
F14e settings hook saves and reports it with no new path. During a drag the table keeps a live width
in local state and reports once on `pointerup` (pointer capture keeps the drag when the pointer leaves
the handle). The first resize reads every shown `<col>`'s width and saves them all, as the reference design
does; with custom widths, the `<table>` is the sum of its columns at least the box's width, and a
trailing `aria-hidden` filler column takes any slack. The alternative, setting only the dragged
column's width and letting the others share, lost: in a fixed-layout table the browser spreads extra
space over every column, so the dragged edge doesn't follow the pointer. Pinning is `position: sticky`
on the checkbox and first cells, offset by the checkbox column's width; the cap and the "wider than
its box" line come from the box's width, which the table already measures. Pinned cells get the row's
fill from their own background, as a sticky cell would otherwise show the rows sliding under it.

## Out of scope

- Moving or reordering columns, pinning other columns, and Escape cancelling a drag.
- Resizing by touch (D-367).
- The phone layout (F15).

## Decisions

- D-366 When the table scrolls sideways, the checkbox column and the first column stay in place; with
  no checkboxes, the first column alone. The first column stops being pinned when the two would take
  more than 40% of the box's visible width (or it alone, with no checkboxes); the checkbox column
  stays. The checkbox and ⋯ columns don't resize. Amends D-224. (user; agent's call: no checkboxes,
  fixed columns)
- D-367 On touch screens (`pointer: coarse`) there's no drag handle; columns keep their saved or
  default widths, and Reset and the keyboard still work. Narrow windows with a mouse keep the thin
  handle, the one control there without a 44px area (an exception to D-042). (user; agent's call:
  the exception's wording)
- D-368 F14e2 is one PR: resizing, the pinned columns, Reset and the whole-table check. (user)
- D-369 As in the reference design, the first resize fixes every shown column at its width, and a
  filler takes the rest. A column is 80px to 960px wide (the first at least 120px), so its sort and
  filter buttons always fit, a deliberate difference (D-082). (agent's call)
- D-370 The handle is a focusable separator named "Resize <label> column", with its width as its
  value; the arrows move it 16px, and Enter or a double-click fits the content. A drag reports once,
  on release. Reset column widths is off while nothing is resized. (agent's call)

## Tasks

- [x] T1: Mark F14e's doc done; `DECISIONS.md`, `TASKS.md` (the pinned entry becomes "checkbox and
      first column (D-366)"), `docs/PLAN.md`
- [x] T2: `widths` in the view: clean, clamp, save, report; Reset column widths in the View menu —
      `view.ts`, `ViewMenu.tsx`, `DataTable.tsx`, `DataTable.browser.test.tsx`
- [x] T3: The resize handle: drag, keys, fit, filler column, touch screens —
      `DataTable.tsx`, `ColumnResize.tsx` (new), `data-table.css`, `DataTable.browser.test.tsx`
- [x] T4: Pinned columns and the 40% cap — `DataTable.tsx`, `data-table.css`,
      `DataTable.browser.test.tsx`
- [x] T5: The whole-table check — `DataTable.browser.test.tsx`, `touch.browser.test.tsx`,
      `forced-colors.browser.test.tsx`, `test/hover.test.ts`, `test/token-names.ts`,
      `docs/guidelines/color.md`
- [x] T6: Story, catalog list, guideline — `stories/components/data-table.stories.tsx`,
      `test/catalog.test.ts`, `docs/guidelines/data-table.md`
