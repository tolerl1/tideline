# DataTable, wide layout: search and filters (F14c)

Status: in review

## Goal

People find rows in a long table by searching and by narrowing a column to the values they want.
This adds a search box above the table and a filter button beside each column heading, with the
text ("contains") and checklist filters; date presets and number ranges follow in F14c2 (D-340). The
table never filters rows itself: it reports each change and shows the rows the app's server sends
back (D-219), and says "No results" with Clear filters when nothing matches (D-246). It also fixes
the two endless-scroll follow-ups from F14b3's review. `DataTable` stays unexported until F15
(D-300).

## Acceptance criteria

- AC-1: Search (D-344):
  - With `searchLabel`, a search field shows above the table, at the start of a toolbar row, named and
    with a placeholder from `searchLabel` ("Search trails"), with Input's search icon. Without it,
    there's no toolbar row.
  - Typing calls `onSearchChange(text)` once the typing pauses for 300ms; Enter calls it at once.
    Each settled text is reported once.
  - `search` is controlled (with `onSearchChange`) or kept by the table from `defaultSearch`. A new
    `search` from the app, such as after Back, replaces what the field shows, but only when it differs
    from the last text the table reported: the app echoing that text back after a round trip never
    overwrites what the person has typed since.
  - Enter, Clear filters and unmounting cancel a pending report, so an old text never comes back.
  - The field stays enabled while the rows reload.

  Test: `DataTable.browser.test.tsx` › search › shows a named search field only with searchLabel;
  › reports the text after a pause, or at once on Enter; › follows the app's search; › keeps typing
  made while its last text comes back from the app; › stays enabled while the rows reload

- AC-2: Filter buttons (D-341, D-347):
  - With `onFiltersChange`, each column has a filter button after its sort button, unless the column
    sets `filter: false`, or it's an `options` column with no `options`. `date` and `number`
    columns get theirs in F14c2. Without `onFiltersChange`, there are none.
  - The button is a ghost icon button with the `filter` icon, `aria-haspopup="dialog"`, and a
    tooltip of its name. It's named "Filter Region", or with the filter on, "Filter Region, 3
    selected" / "Filter Region, North Cascades" / "Filter Trail, “gorge”".
  - With the filter on, the button has the `--accent-soft` fill and `--accent-text` icon, plus a
    second mark that isn't color: an options column shows how many choices are ticked beside the
    icon, and a text column a small dot (D-347).
  - In right-to-left text the button comes after the sort button on the reading side, the count stays
    beside the icon, and the panel lines up with the button.
  - It opens a Popover named "Filter Region". The button stays enabled, and an open panel stays
    open, while the rows reload (D-294).

  Test: filters › shows a button per filterable column only with onFiltersChange; › names the button
  with its summary, and marks it when on with a count or a dot; › keeps its order and panel in
  right-to-left text; › keeps the button enabled and its panel open while the rows reload

- AC-3: The text filter (D-342, D-345, D-349): its panel holds one field named "Trail contains",
  focused when it opens, with a placeholder "Contains…". Typing reports
  `onFiltersChange({ ...others, trail: { contains: "gorge" } })` after a 300ms pause; Enter reports
  at once and closes the panel with focus back on its button; closing the panel any other way reports
  pending text at once. Clearing the text removes the column's key. Like search, an echo of the last
  reported text doesn't overwrite newer typing, and Clear filter, Clear filters and unmounting cancel
  a pending report. Test: filters › the text filter reports after a pause, at once on Enter, and on
  close; › an empty text removes the filter; › keeps typing made while its last text comes back;
  › Clear filters inside the pause doesn't bring the old text back

- AC-4: The checklist filter (D-259, D-342, D-348): an `options` column's `options`
  (`{ value, label?, count? }`) show as tideline Checkboxes in the order given, each with its count at
  the end in `--muted-foreground`. Each tick reports `{ values: [...] }` at once, in the options'
  order; unticking the last removes the column's key. Over 6 options, a search field ("Search
  region") at the top narrows the list as you type, case-insensitively, and says "No matches" when
  nothing does; the first control focused is the search field. Test: filters › the checklist reports
  each tick at once; › searches a list of more than 6; › shows counts

- AC-5: Clear filter and the value shape (D-345): a panel whose filter is on ends with a Clear filter
  button that removes the column's key, closes the panel and returns focus to its button. `filters`
  is controlled (with `onFiltersChange`) or kept from `defaultFilters`; the table only reports a new
  object, and drops empty filters from it. Keys naming no column are kept as given. Test: filters ›
  Clear filter removes it and returns focus; › follows the app's filters, and keeps its own without
  them

- AC-6: A new query starts at the top (D-346):
  - With the pager, a new search or filter calls `onPageChange(1)` (or goes to page 1 itself when it
    keeps the page), unless it's already on page 1.
  - With endless scroll, a new search or filter scrolls the box to its top and drops any standing
    request for more, as a finished `loading` does (D-339), even if the app never sets `loading`.

  Test: filters › goes back to page 1 for a new search or filter; › goes back to the top of endless
  scroll for a new search or filter

- AC-7: No results (D-246, D-343):
  - With no rows, nothing loading and no error, the table shows No results when a search or filter is
    on, and No data otherwise.
  - No results is an EmptyState with the `search` icon, "No results", "Try a different search, or
    clear the filters." and a Clear filters button (outline), centered like No data.
  - Clear filters calls `onSearchChange("")` if a search is on and `onFiltersChange({})` if a filter
    is on, empties the search field, cancels any pending report, and moves focus to the search field,
    or the table when there's none.
  - Screen readers hear the title, as with No data. `noResults` (`{ title?, text?, clearLabel? }`)
    replaces the words.
  - The footer (pager or end note) is hidden in No results, as in the other states (D-248).

  Test: states › shows No results when a search matches nothing; › shows No results when a filter
  matches nothing; › shows No data with no rows and no search or filter; › hides the footer in No
  results; › Clear filters clears both and moves focus to the search field, or the table; › takes No
  results words from noResults

- AC-8: Wording (D-343): `filterText` replaces the panels' words, with English defaults:
  `filter(label)` "Filter Region", `contains(label)` "Trail contains", `containsPlaceholder`
  "Contains…", `selected(count)` "3 selected", `searchOptions(label)` "Search region", `noMatches`
  "No matches", `clearFilter` "Clear filter". Test: filters › takes its words from filterText

- AC-9: Looks and access (D-254):
  - The filter button is 28px square, and 44px square at 760px and narrower and on touch screens. Its
    hover look is only in `@media (hover: hover)`, never in the same rule as its on look, and it has a
    `--pressed` look. In high-contrast mode an on button keeps a visible edge.
  - The checklist's rows and Clear filter are 44px tall at 760px and narrower.
  - Contrast: `--accent-text` on `--accent-soft`, `--muted-foreground` and `--foreground` on `--card`
    are already listed pairs; no new pair.

  Test: `touch.browser.test.tsx` (filter button, checklist row, Clear filter); `test/hover.test.ts`;
  `forced-colors.browser.test.tsx` › keeps an on filter button's edge; the look › marks an on filter
  button with the accent colors, in both palettes and modes

- AC-10: Endless scroll follow-ups from F14b3's review:
  - Under React's StrictMode, the first rows that don't fill the box ask `onLoadMore` once.
  - When `onLoadMore`'s promise settles before the new rows land, the note keeps "Loading more…" for
    up to 500ms, until the rows change length; then it stops as before (D-334, D-350).
  - When new rows land, the table asks only once the browser says the new end is near, not at once.
    (Found while testing the point above.)
  - The StrictMode case didn't happen: the end is never near on mount, so the test passes without a
    change and stays to keep it so.

  Test: endless scroll › asks once under StrictMode; › keeps "Loading more…" until the rows land

- AC-11: Storybook and docs:
  - A "Search and filters" story over made-up trail reports, with a stand-in server that searches,
    filters (Trail text, Region with 8 regions, Difficulty, Status) and sorts, and fades the rows
    while it loads; it reaches No results.
  - `docs/guidelines/data-table.md` gets a "Search and filters" section: `searchLabel`, `search`,
    `filters` and their shape, `filter: false`, `options` with counts, the pause, page 1, No results
    and the wording.

  Test: `test/catalog.test.ts` › the data-table docs page (Search and filters story);
  `test/guidelines.test.ts` › the data table guideline › explains search and filters

- AC-12: Records: `DECISIONS.md` has D-340 to D-350; `docs/PLAN.md` gets an F14c2 line ("date
  presets and number range") and ticks F14c; `TASKS.md` ticks its F14c entries and the two F14b3
  follow-ups, moves the date and number parts under a new F14c2 heading, and keeps F14d's entry that
  No results keeps the selection (D-249); `docs/features/data-table-scroll.md` is marked `done`.
  Test: review

## Approach

A toolbar `div` above the box holds an `Input type="search"` with `icon="search"`; F14d puts the
selection bar beside it and F14e the View button at its end. Each heading's content becomes a flex
row of the sort button and, when filterable, a `Popover` whose `renderTrigger` draws a ghost icon
`Button` inside a `Tooltip`. Panel content is a small component per type (text, checklist), with the
Clear filter footer shared. Typed text is kept as a draft in the field and reported after a 300ms
timer, as the mockup does; the draft takes the app's value only when it differs from the last text
reported. The No results state is a third case of the existing state cell. The views decide in the
order loading, error, No results, No data.

Alternative: an Apply button in each panel, like the phone sheet (D-238). It lost (D-342): one more
click for every change, and the wide table already fades its rows while results load.

## Out of scope

- Date presets and number ranges (F14c2, D-340); selection and its bar (F14d); View (F14e); the
  phone's filter sheet and chips (F15).
- Highlighting matched text in cells.

## Decisions

- D-340 to D-350, in `DECISIONS.md`.

## Tasks

- [x] T1: Records — this doc, `DECISIONS.md`, `docs/PLAN.md`, `TASKS.md`,
      `docs/features/data-table-scroll.md`
- [x] T2: Endless scroll follow-ups (AC-10) — `src/components/data-table/DataTable.tsx`, tests
- [x] T3: Search and the toolbar (AC-1) — `DataTable.tsx`, `data-table.css`, tests
- [x] T4: Filter buttons, text and checklist panels, Clear filter, wording, a new query's start
      (AC-2 to AC-6, AC-8, AC-9) — `DataTable.tsx`, new `Filter.tsx`, `filter-text.ts`,
      `data-table.css`, `touch.browser.test.tsx`, `forced-colors.browser.test.tsx`,
      `test/hover.test.ts`
- [x] T5: No results (AC-7) — `DataTable.tsx`, tests
- [x] T6: Story and guideline (AC-11) — `stories/components/data-table.stories.tsx`,
      `docs/guidelines/data-table.md`, `test/catalog.test.ts`, `test/guidelines.test.ts`
