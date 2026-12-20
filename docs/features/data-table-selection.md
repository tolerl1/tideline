# DataTable, wide layout: selection (F14d)

Status: building

## Goal

People act on several rows at once: tick them, then use the app's actions (such as Edit or Delete)
from a bar beside search. This adds a checkbox column, a select-all checkbox for the rows you can
see, the selection bar, Space to select a focused row, and controlled selection, so an app can clear
it after an action (D-227, D-231 to D-234, D-254). The table owns no actions (D-221). It also takes
F14c2's two review follow-ups. `DataTable` stays unexported until F15 (D-300).

## Acceptance criteria

- AC-1: Turning selection on (D-356):
  - With `selectionActions` or `onSelectionChange`, the table gets a checkbox column before the first
    column; with neither, it has none.
  - Each row's checkbox is a tideline `Checkbox`, named "Select" plus the row's first column text (the
    ⋯ button's fallback rules, D-317), or `selectLabel(row)` when given.
  - The heading's checkbox is named "Select all on this page" with the pager, "Select all loaded rows"
    with endless scroll, and "Select all rows" with no footer, words the app can replace
    (`selectionText`). It's ticked when every shown row is selected, mixed when some are, empty
    otherwise. With no rows (No results, No data, Error) it's unticked and does nothing
    (`aria-disabled`).

  Test: `DataTable.browser.test.tsx` › selection › shows checkboxes only with selectionActions or
  onSelectionChange; › names each row's checkbox; › names the select-all checkbox for its footer; ›
  ticks or mixes the select-all checkbox

- AC-2: Selecting (D-231, D-254):
  - Ticking a row's checkbox, or Space on a focused row, adds or removes that row; Space doesn't scroll
    the page. Clicking elsewhere on a row never selects it.
  - The select-all checkbox selects every row in `rows` when not all are selected, and clears them
    when all are. It never adds a key that isn't in `rows`.
  - Selected rows have `aria-selected="true"` and a soft accent fill, and in high-contrast mode an
    outline in a system color.

  Test: selection › a checkbox or Space adds and removes a row; › a click on a row doesn't select it;
  › select-all covers only the rows given; › marks selected rows

- AC-3: The selection bar (D-227, D-233):
  - With one or more rows selected, a toolbar named "Selected rows" appears after search: "N selected"
    (`selectionText`, never "All N selected"), a button per `selectionActions` item (label, optional
    icon, `tone: "danger"`), then Clear. Without `searchLabel` the bar shows alone above the table.
  - "N selected" and `onSelect(rows)` cover only selected keys present in `rows`, in table order; a
    controlled key for a row that isn't shown is never counted or passed. The one exception is No
    results (AC-4), where the count shows the kept selection and the actions are off. Clear empties
    the selection.
  - When the bar can't fit beside search, it moves to its own line and spans the toolbar's full
    width. The toolbar's end stays free for F14e's View button.
  - When the bar goes away with focus in it, focus moves to the select-all checkbox, or to search when
    there are no rows, or to the table itself.

  Test: selection › shows the bar with its count, actions and Clear; › an action gets the selected
  rows; › Clear empties the selection and moves focus; › the bar spans the full width when it wraps

- AC-4: What keeps and clears the selection (D-232, D-249 amended by D-357):
  - Sorting keeps it. With endless scroll, loading more keeps it (30 selected plus 10 more is 40).
  - After a new search or filter, once the new rows land, it keeps only the selected rows still in
    `rows`, so "N selected" never counts rows you can't see. With the pager, the jump to page 1 that a
    search or filter makes (D-346) trims like this instead of clearing.
  - No results keeps it unchanged, with the selection actions turned off (`aria-disabled`, they do
    nothing) until rows show again; Clear still works. The trim waits: when a later search or filter
    brings rows back, it keeps the selected rows that are in them (select 3, search to No results,
    clear the search: the 3 are still selected).
  - The first load (placeholder rows), Try again, No data and Error clear it, reporting `[]` to
    `onSelectionChange` when the selection was controlled and not already empty. With the pager,
    Previous, Next, a page change from the app, or a new page size clears it.
  - While the table reloads, the row and select-all checkboxes pause (`aria-disabled`, they do
    nothing), as the ⋯ buttons do (D-311), and so do the bar's actions, as in No results; only Clear
    keeps working.

  Test: selection › sorting keeps the selection; › loading more keeps it; › a new search keeps only
  rows still shown; › a search from page 3 trims instead of clearing; › No results keeps it, turns
  off actions, and the round trip keeps the rows that return; › Try again, No data and Error clear
  it; › the first load clears a controlled selection; › a page or page size change clears it; › paused
  checkboxes do nothing; › an action can't run during a reload

- AC-5: Controlled selection (D-234, D-358):
  - `selected` (row keys) shows that selection; every change goes through
    `onSelectionChange(keys)`, and the table shows only what `selected` says. Without `selected`, the
    table keeps its own, starting empty. There's no `defaultSelected`: the first load would clear it
    (D-357).
  - When the table clears or trims a controlled selection (AC-4), it calls `onSelectionChange`.

  Test: selection › follows a controlled selection; › reports clearing and trimming to the app

- AC-6: Announcements (D-254): a polite live region outside the table says "N selected" after each
  change, the table's own trims and clears included, or "No rows selected" when it empties
  (`selectionText`).

  Test: selection › announces the count, also after a trim or a clear

- AC-7: Touch, hover, high contrast and contrast for this part's pieces (D-254, D-295):
  - The checkboxes and the bar's buttons have 44px tap targets at 760px and narrower and on coarse
    pointers; the bar's buttons have hover only in `@media (hover: hover)` and a pressed look.
  - Row text, muted text and the focus ring on a selected row's fill, at rest, hovered and focused,
    and the bar's text and buttons on its fill, pass AA in both palettes and modes, on `--card`.
  - In right-to-left text the checkbox column is at the start (the right), and the bar wraps the same
    way.

  Test: `touch.browser.test.tsx` › data table checkboxes and selection bar; `test/hover.test.ts`
  (existing rules); `test/token-names.ts` pairs with `color.md`; `forced-colors.browser.test.tsx` ›
  data table selected rows; selection › puts the checkbox column at the start in right-to-left text

- AC-8: F14c2's follow-ups:
  - A range the app sets with a number JavaScript writes with an exponent (`1e21`, `1e-7`) shows in
    the panel as plain decimal text, not "Enter a number".
  - The Search and filters story's sample server is tested for the rows it keeps: date presets, ranges
    and options.

  Test: filters › writes an app's range without an exponent; `test/sample-server.test.ts`

- AC-9: Storybook and docs: a Selection story on DataTable's page (controlled, with Edit and Delete
  actions that only show a note), the catalog check's list updated, and a Selection section in
  `docs/guidelines/data-table.md`.

  Test: `test/catalog.test.ts` (story list and API strings); `pnpm check` Storybook check

## Approach

Selection is a set of row keys (`rowKey`, D-304), kept by the table or passed in. The checkbox column
and the bar are drawn only when the app asks for selection. Trimming after a search or filter waits
for the new rows: the table marks a pending trim when the search or filters change, and trims once
`loading` is off and `rows` is a new, non-empty array (so apps that don't set `loading` work too); an
empty one is No results, which keeps the trim pending. Sort never trims. The bar sits in the existing toolbar, which is now drawn when there's search or selection; a
ResizeObserver marks it wrapped when it drops below search, like the reference mockup's behavior. The
alternative, selecting by clicking a row, lost: rows that open would conflict, and text selection
would tick rows by accident.

## Out of scope

- Pinning the checkbox column when the table scrolls sideways, and View (F14e).
- Shift-click ranges, select-all across pages or unloaded rows (D-231).
- Delete and bulk edit flows (F16); phone select mode (F15).

## Decisions

- D-356 Selection is on when the app passes `selectionActions` or `onSelectionChange`. Only a row's
  checkbox or Space selects it, never a click on the row. (agent's call)
- D-357 Sort keeps the selection. After a search or filter, it keeps only selected rows still in the
  results, so "N selected" never counts hidden rows. No results keeps it unchanged but turns off the
  selection actions until rows show again. The first load and Try again clear it. Amends D-249's
  "Loading". (user)
- D-358 `selected` and `onSelectionChange` use row keys; `selectionActions` items are
  `{ label, icon?, tone?, onSelect(rows) }`, like `rowActions`. (agent's call)
- D-359 During a reload the checkboxes and the bar's actions pause (D-311), as the actions do in No
  results; only Clear keeps working. When the bar goes with focus in it, focus moves to select-all.
  (user: the actions pause; agent's call: the rest)
- D-360 Selected rows use an `--accent-soft` fill and `aria-selected`, plus a `Highlight` outline in
  high-contrast mode. The color guideline names it as the one exception to "no selection with
  `--accent-soft`", and focus rings on the tint are `--foreground`, since `--ring` falls below 3:1 on
  it in one palette. (agent's call; user: the exception)
- D-361 With the pager, the jump to page 1 after a search or filter trims the selection rather than
  clearing it, so both footers follow D-357. There's no `defaultSelected`, since the first load clears
  any selection. (agent's call)

## Tasks

- [x] T1: Mark F14c2's doc done; F14c2's follow-ups (exponent, sample server moved to
      `stories/support/sample-server.ts` with a node test) — `Filter.tsx`,
      `DataTable.browser.test.tsx`, `stories/components/data-table.stories.tsx`, `test/`
- [x] T2: Checkbox column, select-all, Space, `aria-selected`, controlled selection, live region —
      `DataTable.tsx`, `data-table.css`, `DataTable.browser.test.tsx`
- [x] T3: Selection bar, actions, Clear, wrapping, focus — same files
- [x] T4: Keep and clear rules (sort, search, filter, No results, states, pager, load more, pause) —
      same files
- [x] T5: Touch, high contrast, contrast pairs — `touch.browser.test.tsx`,
      `forced-colors.browser.test.tsx`, `test/token-names.ts`, `docs/guidelines/color.md`
- [x] T6: Story, catalog list, guideline, `TASKS.md` and `DECISIONS.md` —
      `stories/components/data-table.stories.tsx`, `test/catalog.test.ts`,
      `docs/guidelines/data-table.md`
