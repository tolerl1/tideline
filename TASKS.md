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

## Later

- [ ] Chromium warns that `position-visibility: anchors-visible` is deprecated (use `anchor-visible`):
      check which engines support the new value before switching — `src/components/tooltip/tooltip.css`
- [ ] The patterns story carries out a held delete as soon as an edit is saved, but the edit's toast
      replaces the delete's 300ms later: for that moment Undo does nothing. Dismiss the delete's toast
      when it's carried out — `stories/support/table-patterns.tsx`
- [ ] Flaky on CI: Toast's "styles the action: 40px…" read 44px (the phone size) at desktop width once
      (PR #57's `ci`, passed on a rerun); the test before it sets a phone viewport, so wait for the
      desktop width to apply before measuring — `src/components/toast/Toast.browser.test.tsx`
- [ ] Flaky under load: DataTable's "endless scroll › asks for the next rows near the end" failed once in
      a full `pnpm check` ("Showing 50 of 240" where "Loading more…" was expected) and passed 5 of 5
      alone. Two List look tests ("match the reference rows…", "show a title link in ink…") failed
      once the same way in another full run. Find what they race —
      `src/components/data-table/DataTable.browser.test.tsx`, `src/components/list/`
- [ ] The select-mode bar clears its swallowed outside tap on any pointer's cancel; clear it only
      for the pointer that pressed — `src/components/data-table/DataTable.tsx`
- [ ] A chip's pending focus move stays set when the app doesn't drop that filter; clear it when the
      chip keys change and the chip is still there, or focus leaves the chips —
      `src/components/data-table/FilterChips.tsx`
- [ ] `Input` counts two end buttons only in a fragment: say so in `end`'s doc comment or the input
      guideline — `src/components/field/Input.tsx`, `docs/guidelines/input.md`
- [ ] The high-contrast chips test falls back to `document.body` for a missing chip or row: throw
      instead — `src/components/forced-colors.browser.test.tsx`

- [ ] The details sheet's Open link closes the sheet on a Ctrl/⌘ or middle click too, which opens a new
      tab: keep the sheet open then — `src/components/data-table/DetailsSheet.tsx`

- [ ] InputButton's "no transition under reduced motion" test can't fail while the button has no
      transition: give the fill a short one with a reduced-motion rule, or drop the test —
      `src/components/field/field.css`, `InputButton.browser.test.tsx`
- [ ] `Input end={true}` adds the end padding with nothing in it: treat `true` as empty —
      `src/components/field/Input.tsx`

- [ ] Reword the comment on an end sheet's focus move: it runs only when focus is on the × (or there's
      no header) — `src/components/sheet/Sheet.tsx`

- [ ] Make the high-contrast menu test fail when a box or check mark is missing, instead of reading the
      row, and check the radio check mark's color at rest too —
      `src/components/forced-colors.browser.test.tsx`

- [ ] Cover the "✗ Fail" path on Storybook's contrast page with a known failing pair —
      `stories/tokens/token-pages.browser.test.tsx`
- [ ] Give the theme tests' "nothing changed" checks a positive control instead of a fixed
      50 ms wait — `src/theme/theme.browser.test.ts`
- [ ] Decide on a server snapshot for `useTheme` if an app renders on the server —
      `src/theme/react.ts`
- [ ] Test that the breakpoint literals in `src/tailwind.css` match `src/tokens/base.css`, and
      export the breakpoints to JS if the theme runtime needs them — `test/tailwind.test.ts`
- [ ] Derive the Tailwind scale-mapping test's names from `base.css` / `semantic.css` instead of
      a sample — `test/tailwind.test.ts`
- [ ] Before upgrading to Storybook 12: its react-docgen props tables (D-041) go away, so move
      to TypeScript 6 alongside 7 or another docgen — `.storybook/main.ts`, `package.json`
- [ ] Clear forced states with `whileForced` in the button's focus and pressed tests —
      `src/components/button/Button.browser.test.tsx`
- [ ] Drop or rename the runtime "requires a name for icon-only buttons" test; `tsc` is the real
      check — `src/components/button/Button.browser.test.tsx`
- [ ] Render `ThemedDocsContainer` in a browser test and check the docs theme switches, instead
      of string-matching `preview.tsx` — `stories/support/docs-theme.browser.test.ts`
- [ ] Add a standalone ChoiceChip to the chips' phone and touch tap-target test —
      `src/components/chips/chips.browser.test.tsx`
- [ ] Stop with an error, not quietly, if the publish script can't read the tip of `main`, and test
      its message when a command can't start — `scripts/release-publish.mjs`, `test/release.test.ts`
- [ ] Make "release only from main" a hard limit (D-324): a `release` environment whose deployment
      branches are only `main`, named on the publish job and in npm's trusted-publisher settings
      (owner-only steps in GitHub and npm) — `.github/workflows/release.yml`, `AGENTS.md`
- [ ] Reword "main has moved on" now that nothing runs on a push (D-322): "start a new run to release
      its newer commit", not "the newer commit's run covers this one", and assert the full text —
      `scripts/release-plan.mjs`, `scripts/release-publish.mjs`, `test/release.test.ts`
