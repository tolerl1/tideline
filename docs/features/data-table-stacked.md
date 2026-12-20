# DataTable, phone layout: stacked rows, groups and the details sheet (F15a)

Status: in review

## Goal

On a phone, or in any box 600px wide or narrower, a table's columns don't fit, and scrolling sideways
to read a row is slow. `DataTable` now switches to stacked rows there: each row shows its name, a
second line and a value, and a tap opens a details sheet with every field and the row's actions
(D-218, D-235, D-236, D-239). This is the first of four phone parts (D-371); `DataTable` stays
unexported until F15d (D-300).

## Acceptance criteria

- AC-1: The switch (D-218, D-374):
  - When the table's own box is 600px wide or narrower, it draws stacked rows instead of the
    `<table>`; from 601px it draws the table. It follows the box as it resizes, whatever the window's
    width. The layout is chosen before the first paint, so the first frame already has the right
    one; while the box has no width yet (such as inside `display: none`), it draws the table.
  - Keyboard focus on a row stays on the same row (by `rowKey`) across a switch; sort, search,
    filters, page and selection are kept. While stacked, a selection made in the wide layout stays
    as it is: the usual rules that clear or trim it (D-357, D-361) still run and report through
    `onSelectionChange`, and the count is announced only when it changes; F15d shows it (D-381).
    The selection bar and its `selectionActions` aren't drawn while stacked, so nothing acts on rows
    people can't see are selected; the guideline says so.
  - The stacked layout shows no View menu, column filters or checkboxes until F15b to F15d add the
    phone's own (D-378); `groupBy` and `stacked` do nothing in the wide layout.

  Test: `StackedLayout.browser.test.tsx` › the switch › switches at 600px of box width; › draws the right layout in the first
  frame; › draws the table while the box has no width; › follows the box, not the window; › keeps
  focus on the row across a switch; › keeps the selection across a switch; › leaves out View, filters
  and checkboxes

- AC-2: Stacked rows (D-235, D-372):
  - Each row shows a primary line, a secondary line, a trailing value at the end, and an optional
    decorative icon before them. The stacked layout uses every column in `columns`, including ones
    hidden through the View menu, since it has no View menu to show them again (D-380). By default
    the primary line is the first column, the trailing value is the first `number` column other than
    the primary (none when there isn't one), and the secondary line is the next two columns that are
    neither of those, joined by " · " (fewer when there are fewer). When `groupBy` is set, its
    column is left out of the default secondary line, since its heading already shows it, as in the
    reference design. `stacked={{ primary, secondary, trailing,
    icon }}` sets any of them: column keys, and `icon(row)` returning a node. A key that isn't in
    `columns` is skipped: an unknown `primary` or `trailing` falls back to its default, and unknown
    `secondary` keys are left out.
  - Values are drawn with each column's `cell`, as in the table, or its plain value. Each line is
    one line, ending in "…" when it doesn't fit; empty secondary parts are skipped.

  Test: `StackedLayout.browser.test.tsx` › stacked rows › shows the default lines; › uses hidden columns too; › has no trailing
  value without a number column; › takes the lines from `stacked`, with each column's cell; › shows an
  icon, hidden from screen readers; › cuts long lines with an ellipsis; › skips empty parts; ›
  ignores unknown keys in `stacked`

- AC-3: Groups (D-236, D-376):
  - Groups show only while the table is sorted by the `groupBy` column or has no sort; sorted by
    another column, the rows show without groups or headings (D-384).
  - `groupBy` takes a column key. A heading shows before the first row and each time that column's
    value changes from the row before; the table never reorders rows (D-219).
  - A `date` column groups by the local day: "Today", "Yesterday", else the weekday and date (with
    the year when it isn't this year), from a `Date`, a time in ms or an ISO date string. Other
    columns group by their plain value; an empty value's heading is "Other". Words in
    `stackedText`.
  - A `groupBy` key that isn't in `columns` draws no groups. A date that can't be read (an invalid
    `Date`, `NaN`, a string that isn't a date) goes under "Other".
  - Date order is kept by the server (D-219): the app sorts by the `groupBy` column first, as the
    guideline says, and a heading repeats if rows come out of order.
  - With groups, the list named by `label` holds one item per group: the heading, then a nested list
    of that group's rows named by the heading. The heading sticks to the top of the
    scrolling box while its group is in view.

  Test: `StackedLayout.browser.test.tsx` › groups › groups by a column's value, each a list named by its heading; › leaves the
  group's column out of the default second line; › repeats a heading for rows out of order; › shows
  no groups while sorted by another column (D-384); › groups dates by day: a Date, a time in ms and an
  ISO string, either side of midnight (clock fixed with `vi.setSystemTime`); › puts unreadable dates
  and empty values under Other; › ignores an unknown groupBy key; › sticks the heading while its
  group scrolls

- AC-4: The details sheet (D-239, D-373, D-377):
  - A tap or click on a row, or Enter or Space on it (Space as on any button, until F15d's select
    mode, D-382), opens a `Sheet` titled with the primary value,
    with the trailing value large under it, then the label and value of every column except the primary and trailing ones (hidden columns
    included),
    then the buttons: Open first when the row opens (`onRowOpen`, or a link to `rowHref(row)` drawn
    with `renderLink`), each of `rowActions` (danger tone kept), and Close. Words in `stackedText`.
  - Escape, the backdrop or Close closes it, and focus goes back to the row. Open or an action
    closes it, focus goes back to the row, and then the action runs.
  - Rows don't open during a later load (D-311). A sheet already open stays open and shows the row's
    newest values; its Open and action buttons are `aria-disabled` and do nothing until the load
    ends, and Close still works.
  - When the row the sheet shows is no longer in `rows` (another page, a search, or a deletion), the
    sheet closes and focus goes to the Tab-stop row, or the list when there are no rows (D-316). When
    the box widens past 600px while it's open, the sheet closes and focus goes to the same row in
    the table (D-383).

  Test: `StackedLayout.browser.test.tsx` › the details sheet › opens on a click, Enter and Space; › shows every other field,
  and the trailing value large; › Open calls onRowOpen after the sheet closes, with focus back on the
  row; › Open is a link with rowHref, drawn by renderLink; › runs a row action after closing, keeping
  its tone; › Escape and Close give focus back to the row; › paused rows don't open; › pauses an open
  sheet's buttons during a load, and shows the row's newest values; › closes the sheet when its row
  goes, with focus on the Tab-stop row; › closes the sheet on a switch to the table, with focus on the
  same row

- AC-5: Keyboard and screen readers (D-254, D-298, D-307, D-375):
  - The rows are in a list named by `label` (with nested group lists, AC-3); each row's Tab stop is a
    button inside its list item. The rows are one Tab stop that enters at
    the row used last, and Up, Down, Home and End move between rows across groups. The row hint
    (`rowKeysHint`) works as in the table.
  - With a footer and no groups, the rows carry the full count (`aria-setsize`, `aria-posinset`),
    as D-338 does for the table. With groups, each nested list gives its own count, since a count
    across groups would tell screen readers the wrong position in the list they're in. During a later load the list is `aria-busy` and rows are
    `aria-disabled`.

  Test: `StackedLayout.browser.test.tsx` › keyboard and screen readers › rows are one Tab stop, with arrow keys and the hint; ›
  moves across groups; › gives the full count with a footer, and each group's own with groups; ›
  names the list and its rows, and marks a later load

- AC-6: States in the stacked layout (D-243 to D-250):
  - A first load shows six placeholder rows (two `Skeleton` bars and an end bar), hidden from screen
    readers; a later load dims the rows and runs the progress bar along the top, still and full width
    under reduced motion. No data, No results (with Clear filters) and Error (with Try again) show
    the same centered states as the table, and the hidden status and alert lines speak as before.
  - The pager and endless scroll work as in the table until F15b gives them their phone looks:
    endless scroll asks for more as the end of the rows' box nears.

  Test: `StackedLayout.browser.test.tsx` › states › shows placeholder rows on a first load, hidden from screen readers; › dims
  rows during a later load, with the progress bar; › shows No data, No results and Error; › loads
  more as the end nears; › pages with the pager

- AC-7: Touch, looks and contrast (D-042, D-089, D-145, D-254):
  - Rows are at least 62px tall and full width, and the sheet's buttons are `Button`s at the large
    size, at least 44px tall; a pressed look (`--pressed`) shows on press, the hover
    fill only inside `@media (hover: hover)`, and only rows turn off the tap flash.
  - Focus rings show on rows and the sheet's buttons in both palettes and modes; in high-contrast
    mode a row's focus and pressed state, the group heading's edge and the sheet's buttons still
    show. Transitions stop under reduced
    motion.
  - The secondary line and the group heading's text are `--muted-foreground` on `--card` and on the
    heading's `--secondary` fill: pairs already checked at 4.5:1.

  Test: `touch.browser.test.tsx` › the whole data table › stacked rows and the details sheet have
  44px tap areas, and the "data table stacked rows" and "data table details sheet" scenes (hover,
  press, tap flash, press contrast in both palettes and modes); `forced-colors.browser.test.tsx` › a
  data table's stacked rows mark hover and press, and keep their ring and group heading's edge;
  `StackedLayout.browser.test.tsx` › looks in each palette and mode › focus rings and contrast; `test/hover.test.ts`
  (existing rules)

- AC-8: Docs: DataTable's Storybook page has a "Stacked layout" story in a narrow box, with
  `groupBy` and `icon` choices, and `docs/guidelines/data-table.md` has a "On phones" section on the
  switch, `stacked`, `groupBy` and the details sheet.

  Test: `test/guidelines.test.ts` and the Storybook catalog checks (existing)

## Approach

The table already measures its box with a `ResizeObserver`; a layout effect reads the box's width
before the first paint and picks the layout, so all state (sort, search, selection, loading, footer)
stays in one component and only what it draws changes. The stacked rows go in a new
`StackedRows.tsx` and the sheet in `DetailsSheet.tsx`; effects that watch the table's elements re-run
when the layout changes. Tests that check the wide layout at a narrow window now put the table in a
640px box, so they keep testing what they did (D-379). The alternative, CSS container queries alone,
lost: the phone layout isn't the table restyled, it's other elements (a list, a sheet), and
restyling `<tr>`s as cards leaves screen readers announcing a one-column table.

## Out of scope

- F15b: the phone footers (pager row, capsule, endless scroll looks) and the search field's own
  clear button. F15c: the filter button with its badge, filter chips and the filter sheet with Sort.
  F15d: select mode and its bar, then the export, README and the whole phone check (D-371).
- Grouping in the wide layout, swipe actions (D-253).

## Decisions

- D-371 F15 is four PRs: F15a stacked rows, groups, details sheet and states; F15b phone footers and
  search's clear button; F15c filter button, chips and filter sheet; F15d select mode, then the
  export and the whole phone check. (user)
- D-372 An optional `stacked` prop (`primary`, `secondary`, `trailing` keys, `icon(row)`) sets what a
  phone row shows, with defaults from the columns. (user)
- D-373 A tap on a phone row always opens the details sheet; when the row opens, the sheet's first
  button is Open. Keeps D-239. (user)
- D-374 The switch is at 600px of the table's box and narrower, the same line as the 601px media
  queries; measured before the first paint, with no prop to force a layout. (agent's call)
- D-375 Phone rows are a list of buttons, one Tab stop with arrow keys (D-298); no full-text tooltip,
  since the details sheet shows every value in full. (agent's call)
- D-376 `groupBy` takes any column's key: a date column groups by local day, any other by its value.
  The app's server sorts by that column first, so date groups keep date order. Amends D-236. (user)
- D-384 Groups show only while the table is sorted by the `groupBy` column or has no sort; sorted by
  another column, rows show without groups. (user)
- D-377 The details sheet is a `Sheet` (along the foot on phones): title, large trailing value, each
  other field, then Open, the row actions and Close; an action runs after it closes. Words in
  `stackedText` with English defaults (D-318). (agent's call)
- D-378 Until F15b to F15d, the stacked layout keeps the current search field, pager and end note,
  and shows no View menu, filters or checkboxes. (agent's call)
- D-379 Tests of the wide layout at narrow windows put the table in a 640px box; D-301 ends.
  (agent's call)
- D-380 The stacked layout uses every column, hidden ones included, since it has no View menu.
  (agent's call)
- D-381 While stacked, the selection is kept but not shown until F15d. (agent's call)
- D-382 Space on a phone row opens the details sheet, as on any button, until F15d's select mode
  decides what it does there. (agent's call)
- D-383 The details sheet closes when its row leaves `rows` or the table switches to the wide layout,
  and focus goes to that row, the Tab-stop row or the list. (agent's call)

## Tasks

Size: about 1,600 to 2,000 lines with tests, like F14's parts. If it runs well past that, T3 (the
details sheet) and its tests move to their own PR, F15a2.

- [x] T1: The switch and stacked rows, with `stacked`, keyboard and states — `DataTable.tsx`,
      `StackedRows.tsx`, `stacked-text.ts`, `data-table.css`, `DataTable.browser.test.tsx`
- [x] T2: Groups — `StackedRows.tsx`, `data-table.css`, tests
- [x] T3: The details sheet — `DetailsSheet.tsx`, `DataTable.tsx`, tests
- [x] T4: Touch, high contrast, motion, and existing narrow tests moved into a 640px box —
      `touch.browser.test.tsx`, `forced-colors.browser.test.tsx`, `DataTable.browser.test.tsx`
- [x] T5: Story, guideline, `TASKS.md` (entries moved to F15b to F15d per D-263), `DECISIONS.md` —
      `stories/components/data-table.stories.tsx`, `docs/guidelines/data-table.md`
