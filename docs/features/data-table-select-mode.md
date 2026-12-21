# DataTable, phone layout: select mode

Status: in review

## Goal

On phones, people can't select rows yet: a selection made in the wide layout stays hidden in the
stacked one (D-381). This adds select mode (D-240, D-241): a Select button beside search or a long
press on a row starts it, square checkboxes appear on the rows, and a bar takes the search row's place
with a checkbox for the rows you can see, the count, Actions ▾ and ✕. F15d in `docs/PLAN.md`; the
export and the whole phone check move to a new F15e (D-401).

## Acceptance criteria

- AC-1: Given a stacked table with `selectionActions` or `onSelectionChange`, then a "Select" button
  (`selectionText.start`) at least 44px tall follows the search field on its row, or the standalone
  filter button without `searchLabel`. A table that can't select, and the wide layout, have none.
  Tapping it starts select mode with nothing selected, and focus moves to the bar's checkbox. While no
  rows show (the first load, Try again, No data, Error, No results) Select is off (`aria-disabled`,
  does nothing); during a later load it still works. Test: `StackedLayout.browser.test.tsx` › select
  mode › Select button; › Select is off with no rows
- AC-2: Given a stacked, selectable table, when a row is held 500ms, then select mode starts with that
  row selected and focus on it; the release selects nothing more and opens no sheet. Released sooner,
  the row opens its details sheet as a tap does. Moving more than 8px, a scroll, or a second pointer
  cancels the long press. Rows have no long-press callout or text selection
  (`-webkit-touch-callout: none`, `user-select: none`); a touch long press shows no context menu, while
  a mouse's right-click keeps the browser's. Long press in WebKit and on the emulated iPhone is left
  out: neither can hold a touch (named in `test/emulate.ts`). Test: › select mode › long press
- AC-3: Given select mode, then each row shows a square checkbox at its start (on the right in
  right-to-left text) and is a checkbox for screen readers (`role="checkbox"`, `aria-checked`), named by
  its text. A tap or Space ticks or unticks it; Enter opens its details sheet (D-254). A selected row
  has the selected fill (D-360). Outside select mode, a tap still opens the details sheet, and Space
  starts select mode with that row selected (replaces D-382). The live region says "N selected" or "No
  rows selected" after each change, as in the wide layout. Test: › select mode › rows
- AC-4: Given select mode, then the search field, filter button and chips aren't drawn (D-241); in
  their place a toolbar named "Selected rows" holds, in order: a checkbox for the rows you can see
  (named, ticked, mixed and off as the wide select-all, D-231); "Select all" while none are selected,
  else "N selected" (D-233); Actions ▾ (only with `selectionActions`); and ✕ named "Stop selecting"
  (`selectionText.stop`). Arrow keys, Home and End move between its controls; it's one Tab stop. ✕
  clears the selection, ends select mode and gives focus to Select. Test: › select mode › bar
- AC-5: Given a bar that can't fit "N selected" and Actions ▾ on one line (such as 320px with longer
  `selected` words), then Actions becomes an icon-only ⋯ button still named "Actions", opening the same
  menu; with room again it goes back. A menu open when Actions swaps, or when the table turns wide,
  closes, and focus goes to the button now in its place (or as AC-8 says). Test: › select mode ›
  crowded bar
- AC-6: Given Actions, when it's tapped, then a `Menu` of `selectionActions` opens (label, icon,
  danger tone); arrow keys and Escape work, and focus goes back to Actions. An item calls `onSelect`
  with the selected rows shown, in table order, once focus is back. With nothing selected, in No
  results, or during a reload, Actions is off (`aria-disabled`, opens nothing) (D-357, D-359). A tap
  outside the open menu, on a row or the bar's checkbox, only closes it: the selection doesn't change.
  Test: › select mode › actions menu
- AC-7: Given select mode (D-402), then: when the selection empties by anything other than the
  person's own ticks, the bar's checkbox or a page change (such as the app clearing a controlled
  selection after an action), select mode ends, the search row comes back, and focus that was in the
  bar goes to Select; an open Actions menu closes with the bar. An app that leaves the selection alone
  after an action keeps select mode on: ✕ is the way out. Unticking every row keeps select mode. The first load, Try again, No data and
  Error end it. With the pager, Previous and Next clear the ticks and keep select mode; endless scroll
  keeps them as more rows load (D-232). No results keeps the bar and the selection, with Actions off.
  During a reload, the rows and the bar's checkbox pause; ✕ still works. Test: › select mode › ending
  and keeping
- AC-8: Given rows selected in the wide layout, when the table turns stacked, then select mode is on
  and shows them; given a non-empty `selected` from the app while stacked, select mode starts. When a
  stacked table in select mode turns wide, select mode ends and the selection shows in the checkbox
  column, kept. When the app starts select mode, focus stays where it is and an open details sheet
  stays open. Test: › select mode › layout switch
- AC-9: Given the Select button, the bar's controls and select-mode rows, then: each has a 44px tap
  area at 760px and narrower; hover looks are only in `@media (hover: hover)` and each has a pressed
  look; in high-contrast mode the row checkboxes and selected rows show (a `Highlight` outline, as in
  the wide layout); no animation runs under reduced motion; the bar's text, and row text on the
  selected fill, meet 4.5:1 on `--card` and `--background` in both palettes and modes. These pass in
  WebKit and on the emulated iPhone too. Test: `touch.browser.test.tsx`,
  `forced-colors.browser.test.tsx`, `test/hover.test.ts`, `test/contrast.test.ts` (through
  `test/token-names.ts`); `pnpm test:webkit`, `pnpm test:iphone`
- AC-10: The guideline's Selection and "On phones" sections describe select mode and the new words
  (`start`, `stop`, `actions`, `selectAllShort`), with the "aren't drawn yet" line gone; the Storybook
  stacked story can select; `TASKS.md` ticks F15d's entries and moves the export and the phone check
  under F15e. Test: `guidelines.test.ts`, `test/catalog.test.ts`, the Storybook check; the wording in
  review.

## Approach

Select mode is one state in `DataTable.tsx`, used only while stacked. A new `SelectModeBar.tsx` draws
the bar in the toolbar's place, with tideline's `Checkbox`, `Menu` and an icon `Button`; a
ResizeObserver swaps Actions for ⋯ when the bar overflows, as the wide bar measures its wrap.
`StackedRows.tsx` gains the checkbox look, `role="checkbox"` in select mode, and the long press
(pointer events and a 500ms timer). `Menu` closes on an outside tap but lets that tap through
(`popover="auto"`), so while Actions is open the table swallows the tap that closes it. To tell the
app's clear from the table's own, the table remembers the keys it last reported. Alternative
considered: a phone variant of the wide `SelectionBar`; it lost because the two share only the count
(no checkbox, menu or ✕ in the wide bar). About 1,500 to 2,000 lines, most of it tests, like F15c;
the long press stays in, since D-240 makes it one of the two ways to start and splitting it off would
leave a half select mode.

## Out of scope

- The export, bundling and README row, and the whole phone check (F15e, D-401).
- Swipe actions (D-253), range selection, select-all across pages (D-231).
- Delete and bulk edit flows (F16).

## Decisions

- D-401 F15d is select mode only; F15e is the export and the whole phone check. Amends D-371. (user)
- D-402 Select mode ends when the selection empties by anything other than the person's own ticks,
  the bar's checkbox or a page change, such as the app clearing it after an action; the first load,
  Try again, No data and Error end it too. A page change clears the ticks and keeps select mode, so
  someone can keep picking on the next page. ✕ ends it and clears; if the app leaves the selection
  after an action, select mode stays. (user: the action end and the pager keep; agent's call: the
  rest)
- D-403 A selection carried into the stacked layout, or a non-empty `selected` from the app there,
  starts select mode so it shows; turning wide ends select mode and keeps the selection. Settles
  D-381. (agent's call)
- D-404 Select is a button after the search field (or the standalone filter button). A long press is
  500ms with any pointer's main button, cancelled past 8px, by a scroll or a second pointer; no
  vibration; a touch long press's context menu is suppressed, a mouse's right-click isn't. (agent's
  call)
- D-405 In select mode rows are checkboxes: a tap or Space ticks, Enter opens the details sheet.
  Outside it, Space starts select mode with that row, the keyboard's long press. Replaces D-382.
  (agent's call)
- D-406 The bar is a toolbar: the rows-you-can-see checkbox, "Select all" or "N selected", Actions ▾
  (off with nothing selected, in No results and during a reload), and ✕ "Stop selecting". With
  `onSelectionChange` and no `selectionActions` it has no Actions. Select gives focus to the bar's
  checkbox; ✕, or the bar going with focus in it, gives it to Select. New words in `selectionText`:
  `start`, `stop`, `actions`, `selectAllShort`. (agent's call)
- D-407 While Actions is open, a tap outside it only closes it: the table swallows that tap (D-240).
  (agent's call)

## Tasks

- [x] T1: Doc, decisions, plan (tick F15d, add F15e), TASKS (move the export and phone check under
      F15e), mark `data-table-phone-filters.md` done — `docs/features/`, `DECISIONS.md`,
      `docs/PLAN.md`, `TASKS.md`
- [x] T2: Select mode, the Select button, the bar (checkbox, count, ✕), rows as checkboxes, Space —
      `DataTable.tsx`, `SelectModeBar.tsx`, `StackedRows.tsx`, `selection-text.ts`, `data-table.css`,
      `StackedLayout.browser.test.tsx`
- [x] T3: Actions menu, the ⋯ swap, the swallowed outside tap — same files
- [x] T4: Long press — `StackedRows.tsx`, `data-table.css`, `test/browser-commands.ts` if a finger
      move is needed, `test/emulate.ts`, `StackedLayout.browser.test.tsx`
- [x] T5: Ending and keeping rules, layout switch — `DataTable.tsx`, `StackedLayout.browser.test.tsx`
- [x] T6: Tap targets, pressed looks, high contrast, reduced motion, contrast —
      `touch.browser.test.tsx`, `forced-colors.browser.test.tsx`, `test/hover.test.ts`,
      `test/token-names.ts` and `docs/guidelines/color.md` if a new pair
- [x] T7: Guideline, story, catalog, TASKS — `docs/guidelines/data-table.md`,
      `stories/components/data-table.stories.tsx`, `test/catalog.test.ts`, `TASKS.md`
