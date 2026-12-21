# DataTable, phone layout: the export and the whole phone check (F15e)

Status: in review

## Goal

`DataTable` is built but not in the package (D-300). This checks the phone layout as a whole, with
every phone part on at once, the way F14e2 checked the wide table (D-295), and then ships it: apps
can import `DataTable` and its types from `@tolerl1/tideline`, and its styles come with
`components.css`. F15e in `docs/PLAN.md` (D-401).

## Acceptance criteria

- AC-1: The whole phone table, keyboard (D-254): in one stacked table with search, the filter button
  and its badge, chips, Select, groups, row icons, Open and row actions, and the phone pager row:
  - the details sheet, the filter sheet (first page and a filter's page) and select mode's Actions
    menu each take focus when they open, keep it (Tab stays inside the sheets), move with the arrow
    keys where they hold a list or menu, close on Escape, and give focus back to what opened them;
  - Tab order is: search field, its clear button, the filter button, Select, the chips, then the rows
    (one Tab stop), then the pager. In select mode the bar takes the search row's place as one Tab
    stop (a toolbar, D-406) whose Left and Right arrows move between its checkbox, Actions and ✕,
    then the rows, then the pager;
  - all of the above also in right-to-left text, where Left and Right swap in the bar.

  Test: `StackedLayout.browser.test.tsx` › whole phone table › sheets and menus take, keep and give
  back focus; › tabs through the parts in order; › tabs through select mode in order; each run left to
  right and right to left

- AC-2: Reduced motion: with that table loading again, a sheet open and in select mode, something
  moves to begin with (the loading bar), and under `prefers-reduced-motion: reduce` no element in the
  table or its open sheet, nor their `::before` / `::after`, has a transition or an animation left.
  Test: › whole phone table › stops every transition under reduced motion

- AC-3: The narrowest phone: in a 320px box, in both text directions, with a search typed, two
  filters on (so the badge and chips show), and then in select mode with 3 rows selected, nothing
  overflows sideways: the table's box, its toolbar, the chips row and the select-mode bar each have
  `scrollWidth <= clientWidth`. Test: › whole phone table › fits a 320px box, left to right and right
  to left

- AC-4: Touch, high contrast and contrast (D-254): a "whole phone table" scene in
  `touch.browser.test.tsx` (400px, on `--card` and `--background`), naming as its controls the search
  clear button, the filter button, Select, a chip, a row and the pager's Next, joins every hover and
  press check in both palettes and modes, and a test checks every control in it, outside and in select mode, has
  a 44px tap area on a coarse pointer. `forced-colors.browser.test.tsx` checks the same table, in
  select mode with chips, keeps the focus ring and the edges of the search field, filter button,
  chips, checkboxes and bar. No new color pairs are expected; any new one goes in `test/token-names.ts`
  and `docs/guidelines/color.md`. Test: `touch.browser.test.tsx` › the "whole phone table" scene; ›
  the whole data table › the whole phone table has 44px tap areas, in and out of select mode;
  `forced-colors.browser.test.tsx` › the whole phone table keeps its edges and ring

- AC-5: Every engine: `pnpm test:webkit`, `pnpm test:iphone` and `pnpm test:catalog:webkit` pass,
  each run alone, one after another (D-124); what an engine can't do stays named in
  `test/emulate.ts`. The PR reports each run. Test: those three commands.

- AC-6: The export (D-300):
  - `src/index.ts` exports `DataTable` and exactly these 29 types, every type `DataTable.tsx` declares
    or re-exports: `DataTableProps`, `DataTableColumn`, `DataTableColumnType`, `DataTableSort`,
    `DataTableRowAction`, `DataTableSelectionAction`, `DataTableLinkProps`, `DataTableEmpty`,
    `DataTableError`, `DataTableLoadMore`, `DataTableLoading`, `DataTableFooter`,
    `DataTableFooterText`, `DataTableSelectionText`, `DataTableDensity`, `DataTableView`,
    `DataTableViewText`, `DataTableFilterText`, `DataTableNoResults`, `DataTableStacked`,
    `DataTableStackedText`, `DataTableDateFilter`, `DataTableDatePreset`, `DataTableFilter`,
    `DataTableFilters`, `DataTableNumberFilter`, `DataTableOption`, `DataTableOptionsFilter`,
    `DataTableTextFilter`. Nothing internal (the sub-parts, constants and helpers) is exported.
  - `src/components.css` imports `data-table.css`; tests and stories import the table from the
    package entry and the bundle, not the file directly.
  - The README's component table has a `DataTable` row linking to its guideline.
  - The Storybook page's "In progress" note, the guideline's "It isn't in the package yet" line,
    the catalog check's `notYetExported` exception and the D-300 test that the table is kept out
    are gone (a deliberate change this doc makes).
  - Its Storybook page is "DataTable" in the Data display folder (D-180), as each exported
    component's page is.
  - `docs/guidelines/choosing.md`'s DataTable entry says when to use it instead of a simple `List`
    (D-213).
  - The PR title is `feat(components): export DataTable with its phone layout`, so the next
    release is a minor version (D-157); the F15 PRs before it were `chore`.

  Test: `test/package.test.ts` › exports DataTable (added to the `it.each` list); › bundles every
  component's stylesheet (a data-table.css line added); › exports DataTable's types and none of its
  parts (new: compares the names `src/index.ts` takes from `data-table/` with the list above);
  `test/readme.test.ts` › lists every exported component once; `test/catalog/docs-pages.check.ts` ›
  names each page as its component is exported (`notYetExported` removed); in `test/catalog.test.ts`
  the D-300 test "says it's in progress and isn't in the package yet" is removed and replaced by ›
  the data table's page is no longer marked in progress; `docs-pages.check.ts` › names each page
  as its component is exported, and the folder list with DataTable under Data display;
  `test/guidelines.test.ts` › the choosing guideline › sends many records to DataTable and a few to
  List

- AC-7: Docs: the guideline says to give the table a width (a block item, or a flex or grid item
  with a width), since it picks its layout from its own width and a box that sizes to its content
  could flip between layouts. Test: `test/guidelines.test.ts`, in the existing data-table block
  (around line 359) › asks apps to give the table a width

## Approach

The whole-phone tests build one `WholePhone` fixture in `StackedLayout.browser.test.tsx` with every
phone prop on, and the touch and high-contrast files gain a matching scene, so each earlier piece is
checked again alongside the others (crowding and focus moves between parts are the new risks). The
export follows the existing pattern: named exports from `DataTable.tsx`, an `@import` in
`components.css`, a README row. A failure the whole check finds is fixed in this PR if it's in the
table; anything bigger goes to `TASKS.md`. Alternative considered: exporting first and checking
after, in a later PR; it lost because it ships a layout that hasn't been checked whole, against D-401.

## Out of scope

- The other table items under "Later" in `TASKS.md` (the select bar's pointer cancel, a chip's pending
  focus move, the details sheet's Ctrl-click): they stay there.
- Measuring the parent box instead of the table's own width (only the guideline note).
- F16's patterns.
- Publishing: the next release, started by the owner, will be a minor version that adds `DataTable`.

## Decisions

- D-408 The whole phone check is one fixture with every phone part on, checked for focus, motion,
  fit at 320px, touch and high contrast, and run in Chromium, WebKit and the emulated iPhone.
  (agent's call)
- D-409 The package exports `DataTable` and its prop and value types only; its sub-parts, defaults
  and helpers stay internal. (agent's call)
- D-410 The guideline asks apps to give the table a width rather than measuring its parent; closes
  the TASKS.md "Later" entry. (agent's call)
- D-411 DataTable's page stays in Data display, and the guide to choosing names when to use it
  instead of a `List`. (user)

## Tasks

- [x] T1: Mark F15d's doc done, tick F15e in `docs/PLAN.md`, decisions in `DECISIONS.md`, and close
      the TASKS.md "Later" entry on the table's width (with T5)
- [x] T2: The whole phone table: keyboard, motion, 320px fit — `StackedLayout.browser.test.tsx`, and
      fixes in `src/components/data-table/` if they fail
- [x] T3: Touch and high contrast — `touch.browser.test.tsx`, `forced-colors.browser.test.tsx`,
      `test/hover.test.ts` if new rules
- [x] T4: WebKit, iPhone and catalog WebKit runs, one at a time; fixes if needed
- [x] T5: The export — `src/index.ts`, `src/components.css`, `README.md`,
      `stories/components/data-table.mdx`, `stories/components/data-table.stories.tsx`,
      `docs/guidelines/data-table.md`, `test/package.test.ts`, `test/catalog.test.ts`,
      `test/catalog/docs-pages.check.ts`, the test files' imports, `TASKS.md`
