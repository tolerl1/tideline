# DataTable, wide layout: the table itself (F14a)

Status: in review

## Goal

Apps need a table of records that people can sort, scan and open, built to the table decisions
(D-218 to D-255) and the mockup. This is the first of five PRs for the wide layout (D-295). It adds the
table, sorting, long text, opening a row, and the row ⋯ menu. States and footer (F14b), search and
filters (F14c), selection (F14d) and the View menu, resizing and saved settings (F14e) follow.
`DataTable` isn't exported until F15 adds the phone layout (D-300).

## Acceptance criteria

- AC-1: Given `label`, `columns`, `rows` and `rowKey`, the table is a `<table>` named by `label`, with
  one heading cell per column and one row per item in the order given. Each cell shows `cell(row)`, or
  the item's value as text. Number columns, heading included, are aligned to the end edge; others to
  the start. Test: `DataTable.browser.test.tsx` › what it shows (both tests)
- AC-2: Every heading is a button. Pressing an unsorted heading sorts by it in its default direction:
  date columns newest first, others A→Z. Pressing it again reverses the order. The table calls
  `onSortChange` with `{ key, direction }` and never reorders `rows` itself. The sorted heading cell has
  `aria-sort` of `ascending` or `descending`; the others have none. Its icon shows the direction, and
  unsorted headings show the plain sort icon. With `sort` passed in, it shows that. Without it, it
  starts from `defaultSort` (or unsorted) and keeps its own. Number and option columns start low to
  high (A→Z). A `sort` or `defaultSort` naming no column shows every heading unsorted. With `sort` and
  no `onSortChange`, pressing a heading changes nothing. Test: `DataTable.browser.test.tsx` › sorting (all four)
- AC-3: Text too long for its cell ends in "…" and stays on one line.
  - With a mouse, hovering a cut-off cell shows its full text in a tooltip with Tooltip's look and
    timing. Only one shows at a time.
  - When a row gets keyboard focus (`:focus-visible`, not a click), the tooltip shows the full text of
    that row's first cut-off cell, if any. Focus moving to a control in the row, or to another row,
    hides it.
  - On a touch screen, a tap on a cut-off cell in a row that doesn't open shows its tooltip until the
    next tap. A row that opens leaves the full text to what the app opens (D-305).
  - Escape hides it, and so does scrolling the table's box or the page, or resizing the window, with
    or without anchor positioning. Cells that fit get none.
  - Screen readers get the full text from the cell, and the tooltip is hidden from them.

  Test: `DataTable.browser.test.tsx` › long text (all eight); `forced-colors.browser.test.tsx` › a data table keeps its edges…. The tooltip is always placed by script, never by anchor positioning, so one path covers browsers with and without it

- AC-4: The rows are one Tab stop.
  - Tab enters at the row used last (the first row at first), and Up, Down, Home and End move between
    rows.
  - Tab from a row reaches only that row's own controls (its link, its ⋯ button), then leaves the
    table.
  - The focused row shows a 2px `--ring` outline inside its edge.
  - Clicking a row, or a control in it, makes it the row used last.
  - The row used last is tracked by `rowKey(row)`. After a sort or new `rows`, it stays the Tab stop
    if its key is still there; if not, the first row becomes it. So the rows can always be reached
    with Tab, and with no rows nothing in the body is a Tab stop (the headings still are, so the
    scrolling box stays reachable).
  - Up, Down, Home and End move rows only when a row itself has focus. On its link or ⋯ button they do
    nothing, and an open menu keeps its own arrow keys.
  - Two rows with the same key are the app's mistake; the guideline says so.

  Test: `DataTable.browser.test.tsx` › the keyboard (all six); the look › … a ring on the focused row

- AC-5: Opening rows:
  - With `onRowOpen`, Enter on a focused row, or a click on the row anywhere but a control, calls
    `onRowOpen(row)` once.
  - With `rowHref`, the first column's content is a link to that address, drawn by `renderLink` when
    given (for an app's router). Enter on the row, or a click anywhere but a control, clicks that link,
    so a router's link works too.
  - With both, the row opens with `onRowOpen`. The link still does its own thing, once, when it's
    clicked itself.
  - Enter or a click on a control inside the row (the link, the ⋯ button) does only that control's own
    thing. A click with Ctrl, Cmd, Shift or Alt held, or one that ends a text selection, doesn't open
    the row.
  - With neither, rows don't open and have no pressed look.

  Test: `DataTable.browser.test.tsx` › opening rows (all five)

- AC-6: With `rowActions`, each row ends with a ⋯ button that opens a `Menu` of those actions.
  - Each action's `onSelect` gets the row.
  - The button is named "Actions for" followed by the first column's text, or `rowActionsLabel(row)`.
    It's in a Tooltip with the same text.
  - On a device that can hover, it's visible only on the row under the pointer, the focused row, or
    while its menu is open. On a device that can't hover, it's always visible (D-257).
  - There's no right-click menu.

  Test: `DataTable.browser.test.tsx` › row actions (all four)

- AC-7: Columns can set `width` in px. The others share what's left, each at least 120px (D-304). Long
  text is cut off rather than widening the table. When the columns don't fit, even with no widths set,
  the table scrolls sideways inside its own box and the page doesn't. Until F15, this wide layout shows
  at every width (D-301). Test: `DataTable.browser.test.tsx` › widths (both)
- AC-8: Hover, pressed and focus:
  - Rows get a `--muted` fill on hover, only under `@media (hover: hover)`.
  - Rows that open get a `--pressed` look on `:active` and turn off the phone's tap flash. Other rows
    keep it.
  - Headings get a hover and a pressed look like a ghost button's.
  - Headings and ⋯ buttons are 44px tap targets at 760px and narrower and on `pointer: coarse`.
  - In high-contrast mode, a hovered or pressed row and the focus ring stay visible.
  - Transitions stop under reduced motion.
  - Contrast, at rest, hovered and pressed, on `--card` and `--background`, in both palettes and both
    modes: cell text is 4.5:1; heading text, icons, the ring, the table's outer edge and the line under
    the headings are 3:1 (`--input`). The lines between rows are decoration in `--border`, as in List
    and the mockup (D-308). New pairs
    go in `test/token-names.ts` and `color.md`.

  Test: `DataTable.browser.test.tsx` › the look, tap targets, and the contrast block for each palette and mode; `touch.browser.test.tsx` › data table scenes, fades and rings; `forced-colors.browser.test.tsx` › a data table keeps its edges…; `test/hover.test.ts`. No new color pairs: row hover is `--secondary`, already listed

- AC-9: Storybook and docs:
  - Storybook has "Data display/DataTable", with an "In progress" note saying the table isn't exported
    yet, and a props table.
  - Its stories use made-up trail reports (Trail, Region, Difficulty, Status, Last report, Distance in
    miles): Playground, sorting, long text, opening rows (`onRowOpen` and `rowHref`), row actions, a
    narrow container, and both surfaces.
  - `docs/guidelines/data-table.md` covers what's built so far and is listed in `guideline-links.ts`.
  - `DataTable` isn't in `src/index.ts`, `components.css` or the README. The Storybook check that
    pages match exports names it as the one page not yet exported.

  Test: `test/catalog.test.ts` › the data-table docs page, the data table's page before it ships; `test/docgen.test.ts` › the data table props table; `test/guidelines.test.ts` › the data table guideline; `docs-pages.check.ts` › the sidebar (with the not-yet-exported exception) and the page's phone-width check

- AC-10: Roles, and how screen readers learn the row keys (D-307):
  - It's a plain table, not a grid: the accessibility tree has a `table` named by `label`, with
    `columnheader` cells and `row`s, and no `grid` role anywhere. A grid promises arrow keys between
    cells, which D-253 rules out, and switches screen readers into a mode where their own table keys
    stop working.
  - Rows are focusable, and the row that's the Tab stop is described by a visually hidden hint, "Up and
    Down move between rows." (`rowKeysHint` changes the wording). A screen reader hears it when Tab
    lands on the rows. The first Up, Down, Home or End drops it until focus leaves the rows and comes
    back, so it isn't repeated on every row.
  - A test checks this in Chromium's accessibility tree: the roles and name, the hint as the Tab-stop
    row's description on entry, and no description after an arrow key.

  Test: `DataTable.browser.test.tsx` › the accessibility tree (all three)

- AC-11: `DECISIONS.md` records D-295 to D-308. `docs/PLAN.md` lists F14a to F14e in place of F14, with
  F14a ticked. `TASKS.md` moves F14's entries under F14a to F14e headings, keeping their text (D-263),
  and ticks F14a's. `docs/features/popover.md` is marked `done`. Test: review (text only).

## Approach

`src/components/data-table/DataTable.tsx` is a generic component, `DataTable<Row>`.

- **Layout:** a `<table>` with `table-layout: fixed` inside a box that scrolls sideways. That keeps
  widths stable and lets long text cut off with `text-overflow: ellipsis`. The table's minimum width is
  the sum of its columns' widths, at least 120px each.
- **Headings:** buttons with the sort icons. Sort is controlled or kept inside, like other controlled
  props in tideline.
- **Row focus:** a roving tab stop, keyed by `rowKey`. One row has `tabIndex=0`; the other rows and
  their controls have `-1`. Up, Down, Home and End move it (D-298). This is rows only: D-253 rules out
  arrow keys between cells.
- **Long text:** one table-wide tooltip with Tooltip's classes, timing and Escape handling, attached
  to whichever cut-off cell is hovered or first in the focused row, and `aria-hidden`. A Tooltip per
  cell was the alternative. It lost because it would add a description to every cell, which screen
  readers would read twice, and it couldn't keep to one at a time.
- **Row actions:** a `Menu` with `renderTrigger`.

Stories and tests import the component and its CSS directly, since the package doesn't export it yet.
Expected size: about 1,500 changed lines, half of them tests, over the usual 1,000. The owner chooses
between one PR and splitting off the Storybook page and guideline (T6) as a follow-up docs PR.

## Out of scope

- States, skeleton, loading bar and footer (F14b); search and filters (F14c); selection, Space and the
  live region (F14d); View menu, density, resizing, pinned column and saved settings (F14e); the phone
  layout and the 600px switch (F15); delete and bulk edit (F16).
- A sticky header (it comes with endless scroll's scrolling box in F14b).

## Decisions

- D-295 F14 is five PRs: F14a the table, sort, long text, opening rows and the row ⋯ menu; F14b states
  and footer; F14c search and column filters; F14d selection, with its bar beside search (D-227); F14e
  View menu, resizing and saved settings. (user)
- D-296 EmptyState gets an optional decorative `icon`, and the icon set gains `list` and `alert`, for
  the table's No data and Error states (F14b). Settles D-270. (user)
- D-297 The View menu's order is density, then Reset column widths, then the column list last, so only
  the column checkboxes scroll (F14e). Amends D-229's order. (user)
- D-298 Rows are one Tab stop: Tab enters at the row used last; Up, Down, Home and End move between
  rows; Tab then reaches only that row's controls. (user)
- D-299 Full text shows in one tooltip at a time: the hovered cut-off cell, or the keyboard-focused
  row's first cut-off cell. Screen readers already get the full text, so the tooltip is hidden from
  them. (user)
- D-300 `DataTable` isn't exported, bundled in `components.css` or in the README until F15. Its
  Storybook page says it's in progress. (user: not exported; agent's call: the CSS and README)
- D-301 Until F15, the wide layout shows at every width and scrolls sideways when its columns don't
  fit. (agent's call)
- D-302 A column is `{ key, label, type, unit, width, cell }`. `type` is `text` (default), `date`,
  `number` or `options`: it sets the default sort direction and, in F14c, the filter. Number columns
  align to the end. (agent's call)
- D-303 Sort is controlled (`sort`, `onSortChange`) or starts from `defaultSort`. The table always shows
  `rows` in the order given (D-219). (agent's call)
- D-304 `rowKey(row)` is required and gives each row a stable key. The keyboard's place follows it
  across sorts and reloads, and F14d's selection will use it. A column without a `width` is at least
  120px wide, so a narrow container scrolls sideways rather than squeezing columns. (agent's call)
- D-305 Every row gets a hover fill, to follow a wide row across; only rows that open have a pressed
  look. A row opens on Enter, or on a click anywhere but a control. With `rowHref`, the first column is
  a link (`renderLink` for routers), and opening the row clicks it; with `onRowOpen` too, that wins. On
  a touch screen, a tap on a cut-off cell in a row that doesn't open shows its full text; a row that
  opens leaves that to what it opens. (agent's call)
- D-308 The table's outer edge and the line under its headings are `--input`, at 3:1; the lines
  between rows are `--border`, decoration as in List. (user)
- D-306 The ⋯ button is named "Actions for" plus the row's first column text, unless
  `rowActionsLabel(row)` is given. A Tooltip repeats the name. (agent's call)
- D-307 The table is a plain `table` with focusable rows, not a `grid`, so screen readers keep their
  own table keys and nothing promises arrow keys between cells. The Tab-stop row is described by a
  hidden hint, "Up and Down move between rows.", heard when Tab lands on the rows and dropped after
  the first arrow key until focus comes back. Checked in the accessibility tree. (user asked for it;
  agent's call: the approach)

## Tasks

- [x] T1: Records — `DECISIONS.md`, `docs/PLAN.md`, `TASKS.md`, `docs/features/popover.md`, this doc
- [x] T2: Table, columns, sort and widths (AC-1, AC-2, AC-7) — `src/components/data-table/`
      (`DataTable.tsx`, `data-table.css`, `DataTable.browser.test.tsx`)
- [x] T3: Row focus, roles and key hint, opening and row actions (AC-4 to AC-6, AC-10) — the same files
- [x] T4: Long text tooltip (AC-3) — the same files
- [x] T5: Looks, touch, high contrast, motion and contrast (AC-8) — the same files,
      `src/components/touch.browser.test.tsx`, `src/components/forced-colors.browser.test.tsx`,
      `test/hover.test.ts`, `test/token-names.ts`, `docs/guidelines/color.md`
- [x] T6: Storybook page and guideline (AC-9) — `stories/components/data-table.stories.tsx` and `.mdx`,
      `docs/guidelines/data-table.md`, `stories/support/guideline-links.ts`, `test/catalog.test.ts`,
      `test/catalog/docs-pages.check.ts`, `test/docgen.test.ts`, `test/guidelines.test.ts`
