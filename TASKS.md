# Tasks

The live checklist. Each item names the files it lives in. No `TODO` in code without an entry
here.

## Now

### Data table (D-218 to D-263; mockup: `docs/mockups/data-table.html`)

Each PR ticks its own entries. An entry that moves to a later PR keeps its text and moves under that
PR's heading (D-263).

#### F13: Pieces the table needs (F13a to F13d, D-265)

- [x] Menu checkbox items and radio items (F13a), with arrow keys, Escape and focus return (D-229, D-254) —
      `src/components/menu/Menu.tsx`, `menu.css`, `Menu.browser.test.tsx`,
      `stories/components/menu.stories.tsx`, `docs/guidelines/menu.md`
- [x] Sheet side placement: a drawer from the edge, which takes focus, keeps it and returns it
      (D-228, D-254) — `src/components/sheet/Sheet.tsx`, `sheet.css`, `Sheet.browser.test.tsx`,
      `stories/components/sheet.stories.tsx`, `docs/guidelines/sheet.md`
- [x] Input end button: a button inside the end of the field, with an optional count badge (D-237),
      and a start icon (D-279, D-280) (F13c) — `src/components/field/Input.tsx`, `InputButton.tsx`,
      `field.css`, `InputButton.browser.test.tsx`, `stories/components/input.stories.tsx`,
      `docs/guidelines/input.md`
- [x] Popover: a non-modal panel anchored to a button, which takes focus, closes on Escape or a click
      outside and returns focus (D-223, D-254, D-262) — `src/components/popover/` (`Popover.tsx`,
      `popover.css`, `Popover.browser.test.tsx`), `src/index.ts`, `src/components.css`,
      `stories/components/popover.stories.tsx` and `.mdx`, `docs/guidelines/popover.md`,
      `stories/support/guideline-links.ts`, `README.md` (F13d)
- [x] Icons: filter, arrow-up, arrow-down, sort and width; `search` was already in the set, and the
      View button uses `settings` (D-260, D-268) (F13a) — `src/components/icon/Icon.tsx`,
      `Icon.browser.test.tsx`, `docs/guidelines/icon.md`
- [x] Menu's checkbox and radio items: tap areas, hover and pressed looks, high-contrast mode and
      contrast (D-254) (F13a)
- [x] Each other new control's tap areas, hover and pressed looks, high-contrast mode, reduced motion
      and contrast (D-254): InputButton in F13c; Popover adds no tap target of its own, and keeps its
      edge in high-contrast mode (F13d) — `src/components/touch.browser.test.tsx`,
      `src/components/forced-colors.browser.test.tsx`, `test/hover.test.ts`
- [x] Add the new Menu items to the guide to choosing a control (D-213) —
      `docs/guidelines/choosing.md` (F13a)
- [x] Add Popover to the guide to choosing a control, if it counts as a control (D-213); the side
      Sheet isn't a control, so `choosing.md` doesn't list it (F13b). Popover isn't one either, so it's
      under "When it isn't one of these" (D-293) (F13d) — `docs/guidelines/choosing.md`

#### F14: DataTable, wide layout

Files: `src/components/data-table/` (`DataTable.tsx`, `data-table.css`,
`DataTable.browser.test.tsx`), `src/index.ts`, `src/components.css`,
`stories/components/data-table.stories.tsx` and `data-table.mdx` (Data display),
`docs/guidelines/data-table.md`, `stories/support/guideline-links.ts`, `.storybook/main.ts` if the
order changes, and the component table in `README.md`. Sample content: made-up trail reports (Trail,
Region, Difficulty, Status, Last report, Distance in miles).

Each part ticks its own entries; the last two entries in F14e2 are checked again across the whole
table there, after each part has covered its own pieces (D-295).

##### F14a: the table, sort, long text, opening rows and the row ⋯ menu

- [x] No built-in actions: row actions, selection actions and row opening come from the app (D-221)
- [x] Sort on every column, default directions (dates newest first, others A→Z), `aria-sort`
      (D-222, D-254)
- [x] "…" with the full value on hover and keyboard focus (D-225)
- [x] Row ⋯ menu from `rowActions` on the hovered or focused row, always visible without hover; no
      right-click menu (D-226, D-257)
- [x] `onRowOpen` (off by default) and `rowHref` (D-228)

##### F14b: states

- [x] From F14a's review: the row link's focus ring may be clipped by the cell's `overflow: hidden`
      (outline offset 1px outside a box that clips); draw it inside and test that it shows
- [x] From F14a's review: the ⋯ button's default name is "Actions for " with nothing after it when the
      first column draws with `cell` and the row has no plain value under its key; fall back to the
      cell's text, and test it
- [x] First load: skeleton rows, no progress bar (D-243)
- [x] Later loads: rows dim and a thin bar slides along the top; still and full width under reduced
      motion (D-244)
- [x] No data: EmptyState with the app's wording and an optional action (D-245)
- [x] Error: a message and Try again, which calls `onRetry` (D-247)
- [x] All state wording from the app (D-250)
- [x] State icons: the mockup shows an icon above each state's message, but EmptyState has no icon
      prop. Add one, or drop the icons (D-270) — `src/components/empty-state/EmptyState.tsx`,
      `docs/guidelines/empty-state.md`

##### F14b2: the pager

- [x] Storybook's DataTable page could fail its mode check on CI (PR #41's `build`): after a toolbar
      change Storybook redraws the stories, then rebuilds the whole docs page, and a change sent
      during the rebuild makes it reload. Each change now waits for the rebuild, and a catalog
      check runs the page slowed 8× (D-327) — `test/catalog/docs-pages.check.ts`
- [x] Pager: Rows per page (10, 20, 50; default 10) and "Previous · 1–10 of 60 · Next", with the
      page and size from the app or kept by the table (D-230, D-329)
- [x] Footer hidden in every state (D-248)

##### F14b3: endless scroll

- [x] Footer: pager with Rows per page (10, 20, 50; default 10) and "Previous · 1–10 of 60 · Next",
      or endless scroll (50 at a time); both counts are props (D-230)
- [x] From F14b3's review: under React's StrictMode in development, the effect that asks for more
      rows runs twice on mount, so `onLoadMore` is called twice for the same offset when the first
      rows don't fill the box; guard it with a ref of the last offset asked for, and test it in
      StrictMode — `src/components/data-table/DataTable.tsx`
- [x] From F14b3's review: when `onLoadMore` settles before the app's new rows land, the note can read
      "Showing 50 of 240" for a moment before the count changes; keep "Loading more…" until then —
      `src/components/data-table/DataTable.tsx`

##### F14c: search, text and checklist filters (D-340)

- [x] Server-driven: callbacks for sort, filters, search and page; rows and total count from props;
      sort, filters, search and page can be passed in (D-219)
- [x] A column's filter button stays enabled while the table reloads (search, filter, sort), so an
      open filter panel stays open while its results load (D-294)
- [x] A filter button per column: text contains, checklist with counts and a search box over 6
      items; accent color and summary when on; named with its summary (D-223, D-254, D-259, D-262,
      D-341, D-347)
- [x] No results: EmptyState with Clear filters, which clears search and filters (D-246)

##### F14c2: date presets and number range (D-340)

- [x] From F14c's CI: endless scroll clears a stall only when the end leaves view while the table is
      stalled, so leaving and coming back during a pending load's half-second landing wait (D-350)
      doesn't count, and it won't ask again until the end leaves once more. Remember the end leaving
      view during a pending load, with its own test — `src/components/data-table/DataTable.tsx`,
      `DataTable.browser.test.tsx`
- [x] A filter button per column, continued: date presets and number range with unit (D-223)
- [x] From F14c2's review: a range the app sets with a number JavaScript writes with an exponent
      (`1e21`, `1e-7`) shows as "Enter a number" in the panel. Write the fields without an exponent —
      `src/components/data-table/Filter.tsx`, `filter-text.ts` (F14d)
- [x] From F14c2's review: the Search and filters story's sample server (date presets, ranges) is only
      drawn by the catalog check, not checked for the rows it keeps: moved to
      `stories/support/sample-server.ts` and tested in `test/sample-server.test.ts` (F14d)

##### F14d: selection

- [x] Selection bar beside search ("N selected", `selectionActions`, Clear), full width when it
      wraps, View at the right (D-227); the toolbar's end stays free for View, which F14e adds
- [x] Select-all covers only rows you can see, never unloaded rows or other pages (D-231)
- [x] Pager page change clears the selection; endless scroll keeps it as rows load (D-232)
- [x] "N selected" wording, never "All N selected" (D-233)
- [x] Controlled selection: `selected`, `onSelectionChange` (D-234)
- [x] Loading, No data and Error clear the selection; No results keeps it (D-249; "Loading" is the
      first load and Try again, and a search or filter trims it, D-357)
- [x] Focusable rows: Space selects, Enter opens with `onRowOpen` or `rowHref`; a live region
      announces the selection count and state changes (D-254)

##### F14e: View menu and saved settings (D-362)

- [x] Hidden columns and density saved per person under an app's key, or kept by the app (D-220,
      D-365)
- [x] View menu: columns (checkbox items), density (radio items); Compact keeps 44px tap areas
      (D-229, D-258, D-363, D-364)
- [x] The View menu is taller than a menu's usual limit (just under half the screen): density stays
      in view and only the column list scrolls (D-297) — `src/components/data-table/`,
      `src/components/menu/menu.css`

##### F14e2: resizing, the pinned column and the whole-table check (D-362)

- [x] Column widths saved with the other settings; View → Reset column widths, between density and the
      columns (D-220, D-297)
- [x] Column resize by drag and arrow keys; pinned checkbox and first column (D-224, D-366)
- [x] View, row-action and filter menus and popovers: arrow keys, Escape, focus returned to their
      button (D-254)
- [x] 44px tap targets at 760px and narrower, hover only in `@media (hover: hover)` with a pressed
      look, high-contrast mode, reduced motion, contrast on `--card` and `--background` in both
      palettes and modes (D-254) — also `src/components/touch.browser.test.tsx`,
      `src/components/forced-colors.browser.test.tsx`, `test/hover.test.ts`, and
      `test/token-names.ts` with `docs/guidelines/color.md` for new contrast pairs

#### F15: DataTable, phone layout (D-371, D-401)

Files: as F14, plus the phone parts in `src/components/data-table/`.

##### F15a: the switch, stacked rows, groups, the details sheet and states

- [x] One component; its layout follows its container's width, with 600px as the switch (D-218,
      D-374)
- [x] Stacked rows: primary line, secondary line (date · region), trailing value, optional `icon`
      (D-235, D-372)
- [x] `groupBy` date or status with headings; date grouping keeps date order (D-236, D-376, D-384)
- [x] Tapping a row opens a details sheet with its fields and row actions (D-239, D-373)
- [x] Phone states (D-243 to D-250)
- [x] Details sheet: Escape, focus taken, kept and returned (D-254, D-383)
- [x] Phone rows: tap targets, pressed looks, high-contrast mode, reduced motion, contrast (D-254)

##### F15b: the phone footers and search's clear button

- [x] The `groupBy` column leaves the default second line only while groups show, and returns when
      another sort hides them, with a test in `StackedLayout.browser.test.tsx` › groups (D-385)
- [x] Footer: pager row, capsule or endless scroll (the default) (D-242)
- [x] tideline's own 44px clear button in the search field, the same in every browser, in place of the
      browser's own (D-281)

##### F15c: the filter button, chips and the filter sheet

- [x] Search field with a filter button and a badge counting filters (`Input` `icon` and `end` with
      `InputButton`, D-279); active filters as chips whose ✕ removes them (D-237)
- [x] The filter button shares the search field's `end` with F15b's clear button (D-391): Input's end
      padding must fit both — `src/components/field/field.css`
- [x] Filter sheet: Sort first, then each filter, search in long lists, Clear all, Apply; changes wait
      for Apply, then the loading look runs; closing without Apply drops them (D-238)
- [x] Filter sheet: arrow keys, Escape, focus taken, kept and returned (D-254)

##### F15d: select mode (D-401)

- [x] Select mode: Select button or long press (500ms, cancelled past 8px), square checkboxes, a bar
      in place of search (visible-rows checkbox, "Select all" or "N selected", Actions ▾, ✕ ends and
      clears), Actions as a ⋯ named "Actions" when the count crowds it, and a tap outside the menu
      only closes it (D-240)
- [x] Search and filter first, then select: the bar covers search and filters (D-241)
- [x] Selection rules on phones (D-231 to D-234)
- [x] A selection kept from the wide layout must show in select mode or be cleared, never stay
      hidden (D-381): it shows (D-403)
- [x] Actions menu: arrow keys, Escape, focus taken, kept and returned (D-254)
- [x] Phone bar: tap targets, pressed looks, high-contrast mode, reduced motion, contrast (D-254)

##### F15e: the export and the whole phone check (D-401)

- [x] The phone layout and behavior below 600px, checked whole (D-218, D-408)
- [x] Export `DataTable` and its types from `src/index.ts`, bundle `data-table.css` in
      `components.css`, add it to the README's component table, and drop the Storybook page's "In
      progress" note, the guideline's "isn't in the package yet" line and the checks' exceptions
      (D-300)

#### F16a: Confirmation sheet and Undo focus (D-423)

- [x] A confirmation (`role="alertdialog"`) stacks its buttons full width on phones, Delete on top
      (D-424) — `src/components/sheet/sheet.css`, `docs/guidelines/sheet.md`
- [x] A toast's action gives focus back to where it came from (D-425) —
      `src/components/toast/Toast.tsx`, `docs/guidelines/toast.md`
- [x] The table keeps focus when the app removes rows after a sheet opened from it closes —
      `src/components/data-table/SheetThenRemove.browser.test.tsx`

#### F16b: Patterns (docs only, D-423)

Files: `docs/guidelines/table-patterns.md`, `stories/support/guideline-links.ts`, stories on
DataTable's page (`stories/components/data-table.stories.tsx`), a link from
`docs/guidelines/data-table.md`, and the example app (`examples/basic`).

- [x] Delete: a confirmation ("Delete 2 trails?", Cancel focused), then a Toast with Undo; side by
      side on wide screens, Delete above Cancel on phones; the confirmation takes focus, keeps it and
      returns it (D-251, D-254, D-261)
- [x] Bulk edit: one form titled "Edit" whatever the count, "Mixed" where rows differ, only changed
      fields saved, a "Save" button; the selection clears after saving (D-252, D-234)
- [x] Keep D-253's list (cell editing, wide grouping, arrow keys between cells, totals row,
      right-click menus, swipe actions) out of every PR (D-253)

### Table toolbar strip (D-515 to D-524)

- [x] The wide table's toolbar is a strip inside the table's frame: search on a fill, plain actions, an ✕ named
      "Clear selection", a plain View, 36px with a mouse and 44px on touch (D-515, D-516) —
      `src/components/data-table/` (`DataTable.tsx`, `SelectionBar.tsx`, `ViewMenu.tsx`, `data-table.css`,
      `ToolbarRow.browser.test.tsx`)
- [x] Actions that don't fit go in a ⋯ menu, and a table with rows to select always has its strip, so no row
      moves with a selection (D-517, D-518) — `SelectionBar.tsx`, `selection-text.ts`
- [x] Guidelines, stories and tests for the strip — `docs/guidelines/data-table.md`, `inputs.md`, `button.md`,
      `stories/components/data-table.stories.tsx` and `.mdx`, `src/components/forced-colors.browser.test.tsx`,
      `touch.browser.test.tsx`
- [ ] The bar still remembers a focused action whose label the app changes while rows stay selected: a
      resize with focus on the page can then move focus into the bar. Forget it when its button is replaced —
      `src/components/data-table/SelectionBar.tsx`

## Later

- [ ] Sheet: a drawer (`placement="end"`) clips the focus ring of a field as wide as its content, at both
      sides, and at the bottom for a last field at the scroll's end: its content's scrolling box ends at the
      field's own edge (measured in Chromium). Give the box 4px of room, as "Filter and sort" has —
      `src/components/sheet/sheet.css`
- [ ] Sheet: a plain sheet, a confirmation and a `PickerSheet` scroll as one piece, so their buttons scroll out
      of view under content taller than the screen (D-556). Decide whether to pin them, as a drawer does —
      `src/components/sheet/sheet.css`
- [ ] Input: a date field (`type="date"`) gets no focus ring in WebKit, which doesn't match `:focus-visible` on it
      even after Tab and marks only the part being typed. Check in Safari, and decide whether the field needs
      its own ring there — `src/components/field/field.css`
- [ ] Input: check `type="time"`, `"datetime-local"` and `"month"` on a real iPhone (only `date` was tried
      there, D-538), and a date field with no `Field` around it (its natural width, empty and filled) —
      `src/components/field/field.css`
- [ ] Input: the iPhone picker's Reset now empties a controlled field (D-547), tried on a real iPhone only for
      `date` in a page drawn in the browser. Still to try there: the other three types, a page a server drew,
      a form's own reset, and Reset on a field with `defaultValue` (expected: back to the default, D-548) —
      `src/components/field/Input.tsx`
- [ ] Input: from the Reset fix's review: `value={null}`, which only plain JavaScript or a cast can pass, counts as
      controlled, so on an iPhone its `defaultValue`'s attribute is emptied too. Treat null as React does —
      `src/components/field/Input.tsx`
- [x] Input: the state that holds the field's element (for the picker listeners) is no longer needed now that
      the field keeps its place, and costs every Input one more draw after it mounts: read the ref in the effect
      instead — `src/components/field/Input.tsx`
- [ ] DataTable: test a date filter's Enter inside an app's `<form>` (it must not send the form, D-537), and
      try Enter on a date field's calendar button in Safari and Firefox, which may lack `:open` there.
- [ ] Decide on a server snapshot for `useTheme` if an app renders on the server —
      `src/theme/react.ts`
- [ ] Before upgrading to Storybook 12: its react-docgen props tables (D-041) go away, so move
      to TypeScript 6 alongside 7 or another docgen — `.storybook/main.ts`, `package.json`
- [ ] Make "release only from main" a hard limit (D-324): a `release` environment whose deployment
      branches are only `main`, named on the publish job and in npm's trusted-publisher settings
      (owner-only steps in GitHub and npm) — `.github/workflows/release.yml`, `AGENTS.md`
- [ ] On phones, a row that takes keyboard focus near the foot of the screen can sit under the capsule pager or
      `BottomNav`: keep it clear when it scrolls into view — `src/components/data-table/data-table.css`,
      `StackedRows.tsx`
- [ ] On a very slow machine, WebKit's scroll to a focused row can come more than 100ms after its tooltip
      shows, which hides the tooltip (seen at 101 to 120ms with 24 busy processes). Tell the focus scroll
      from the person's own another way than by time — `src/components/data-table/DataTable.tsx`
- [x] A scroll event that comes after the mouse has settled on cut-off text cancelled its tooltip until the
      mouse left and returned. It now comes back once the mouse has rested again (D-472) —
      `src/components/data-table/DataTable.tsx`
- [x] "focus scrolls clear of the pinned area" passes in Chromium and WebKit even without the scroll padding
      it's about: make it scroll to a control that would end up under the pinned column —
      `src/components/data-table/DataTable.browser.test.tsx`
- [x] "links between guidelines all go to a page that exists" opens all 40 docs pages in one test, inside one
      60-second limit. With 24 busy processes it ran out of time in WebKit in 6 of 6 runs, and took 48 seconds
      in Chromium. Give each page its own test — `test/catalog/docs-pages.check.ts`

- [x] Give charts colors of their own: teal, purple and wine for `--chart-3` to `--chart-5`, which were the positive,
      warning and muted colors (D-496) — `src/tokens/palettes/`, `src/tokens/semantic.css`,
      `docs/guidelines/charts.md`, `stories/support/chart-sample.tsx`

### Found by the agent guide's tests (D-503)

Two fresh coding agents each built an app from the packed package alone. These are tideline's, not the guides'.

- [x] DataTable: the View button is 36px tall beside a 44px search field, and lines up with its top, so it sits 4px
      too high — `src/components/data-table/data-table.css`
- [x] DataTable: a date column's filter only looks back (Last 7 days, Last 14 days, This month), so a column of due
      dates can't be filtered by what's ahead or overdue — `src/components/data-table/Filter.tsx`, `filter-text.ts`
- [x] DataTable: a date column always sorts newest first on the first press, and an app can't change that, though
      soonest first suits due dates — `src/components/data-table/DataTable.tsx`
- [x] ListRow: `meta` follows the title on the same line, so in a narrow card it breaks in the middle, such as
      "Tue, Dec" and "22". Let it take its own line when the two don't fit — `src/components/list/list.css`

### Safe areas components get wrong (D-476)

Measured with an iPhone's safe areas set in Chromium. All six are fixed (D-482); the last two were found since.

- [x] A Sheet and a PickerSheet sit 12px above the screen's foot whatever the safe area, so upright on a phone
      (34px) their last buttons go 1 to 5px into the home indicator's space. A very tall sheet would also start
      12px from the top, under the status bar — `src/components/sheet/sheet.css`
- [x] A Sheet at the end edge has a plain 16px padding at 601px and wider: on a phone's side (59px) its fields and
      Close go 43 to 51px into the camera area, and its buttons 5px into the foot's. On a tablet (32px) Close goes
      16px under the status bar and the title 6px — `src/components/sheet/sheet.css`
- [x] With no `BottomNav`, the capsule pager floats 12px above the screen's foot, 9px into a phone's 21px on its
      side — `src/components/data-table/data-table.css`, `CapsuleDock.tsx`
- [x] A Menu opens up to the screen's edge: on a phone's side the ⋯ menu goes 53px into the camera area. Popover is
      placed the same way, though the example's stays clear — `src/components/menu/menu.css`,
      `src/components/popover/popover.css`
- [x] Sidebar sticks 20px from the top, so once a tablet's page scrolls, 12px of its empty top edge is under a 32px
      status bar (D-481). Its height limit leaves out the safe areas too — `src/components/nav/nav.css`
- [x] BottomNav's More sheet has no side safe areas, so on a zoomed phone's side (47px) its links would start in
      the camera area (from its CSS, not measured: the example has no More) — `src/components/nav/nav.css`
- [ ] Tooltip and the table's full-text tooltip keep 8px from the screen's edge, not from the safe areas. Tooltip
      never shows on touch; the full text also shows on a tap in a wide table whose rows don't open —
      `src/components/tooltip/tooltip.css`, `Tooltip.tsx`, `src/components/data-table/DataTable.tsx`
- [ ] A capsule pager in a table's own scrolling box: with a page of a fixed height, it follows content that loads
      above the box only at the next scroll or resize. And where the box ends just below the screen, the capsule can
      sit partly in the home indicator's space, as it sits partly off the screen without one —
      `src/components/data-table/CapsuleDock.tsx`
