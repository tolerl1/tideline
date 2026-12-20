# DataTable, wide layout: View menu and saved settings (F14e)

Status: in review

## Goal

People shape a table to how they work: hide columns they don't need, and pick shorter rows to see
more at once. A View button at the end of the toolbar opens a menu with row density and a list of
columns (D-229, D-297), and the table remembers each person's choices, in the browser under a key
the app gives or in the app's own storage through a callback (D-220). Column resizing, the pinned
checkbox column, Reset column widths and the whole-table check move to F14e2 (D-362). `DataTable`
stays unexported until F15 (D-300).

## Acceptance criteria

- AC-1: The View button and menu (D-229, D-297):
  - The toolbar ends with a button named "View", with the `settings` icon, which opens a menu: a
    "Row density" set (Comfortable, Compact), a line, then a "Show columns" group with a checkbox
    item for each column in `columns` order. F14e2 puts Reset column widths between the two.
  - The toolbar now shows whenever View does, also with no search and no selection. View sits at the
    end of the toolbar's first line (the left in right-to-left text), and stays there when the
    selection bar wraps to its own line (D-227).
  - `viewMenu={false}` leaves View out. Every word is in `viewText` with English defaults.

  Test: `DataTable.browser.test.tsx` › view › shows a View menu with density and columns; › puts View
  at the end of the first line; › leaves View out with viewMenu false; › takes the app's words

- AC-2: Showing and hiding columns (D-229, D-363):
  - Unticking a column hides its heading, its cells and its placeholder cells; ticking it brings it
    back in its place. A click or Space keeps the menu open; Enter closes it and gives focus back to
    View, as Menu's checkbox items do (D-266). Empty, error and No results states span the shown
    columns. The table's least width counts only shown columns.
  - The first column names the row, so its item is ticked and disabled, and a saved or passed hidden
    key for it is ignored.
  - A filter is never on for a hidden column, since nothing would show it: whichever way the column
    is hidden (the menu, a saved setting, the app's `view`), the table reports `onFiltersChange`
    without it. A sort on a hidden column stays as it is.

  Test: view › hides and shows a column; › Enter on a column item closes the menu; › keeps the first
  column; › hiding a filtered column turns its filter off; › a saved or passed hidden column drops
  its filter; › states span the shown columns

- AC-2b: A long column list fits (D-297): with 12 columns on a screen 800px tall, the menu opens with
  the density set in view, only the column list scrolls, and arrow keys reach every column's item and
  scroll it into view.

  Test: view › a long column list scrolls on its own

- AC-3: Density (D-258, D-364):
  - Comfortable is the default. Compact makes rows 34px tall in place of 44px, and cell text 13px
    (0.8125rem) in place of 14px, as in the reference design; headings, toolbar and footer stay as
    they are.
  - Choosing a density closes the menu and gives focus back to View, as Menu's radio items do.
  - At 760px and narrower and on coarse pointers, Compact rows keep their 44px height, so their
    checkboxes, ⋯ buttons and links keep 44px tap areas; only the text is smaller (D-258).

  Test: view › compact rows are shorter with smaller text; › keeps 44px tap areas in compact rows at
  760px and narrower; › keeps 44px tap areas in compact rows on a touch screen

- AC-4: Saved in the browser (D-220, D-365):
  - With `settingsKey`, the density and hidden columns are saved in `localStorage` under
    `tideline.data-table.` plus the key after each change, and the next table with that key starts
    from them, with no frame drawn in the defaults first.
  - Unreadable JSON, wrong shapes, unknown column keys and a browser that blocks storage all fall back
    to the defaults without an error; unknown keys aren't shown or counted.
  - A saved density other than `comfortable` or `compact` counts as Comfortable. When `settingsKey`
    changes, the table starts from what's saved under the new key.
  - Without `settingsKey`, the table saves nothing.

  Test: view › saves and restores settings under its key; › ignores bad or blocked storage; › an
  unknown density counts as Comfortable; › a new key loads its own settings; › saves nothing without
  a key

- AC-5: Kept by the app (D-365):
  - `view` (`{ density?, hidden? }`) shows those settings; every change goes through
    `onViewChange(view)`, and the table shows only what `view` says. With `view`, the table neither
    reads nor writes storage.
  - Without `view`, the table keeps its own, starting from storage, else `defaultView`, else
    Comfortable with every column shown, and still calls `onViewChange` on each change.

  Test: view › follows a controlled view; › starts from defaultView; › reports changes it keeps
  itself

- AC-6: Touch, hover, high contrast and contrast for this part's pieces (D-254, D-295):
  - View is a tideline `Button`: a 44px tap target at 760px and narrower and on coarse pointers, hover
    only in `@media (hover: hover)`, a pressed look, and its edge in high-contrast mode.
  - Compact rows use the same colors as Comfortable ones, so the contrast pairs stay as they are.

  Test: `touch.browser.test.tsx` › the "data table View button and compact rows" scene (hover
  changes nothing, a press shows, on `--card` and `--background` in both palettes and modes);
  `test/hover.test.ts` (existing rules); `forced-colors.browser.test.tsx` › a data table's View
  button keeps its edge

- AC-7: Storybook and docs: a "View and saved settings" story on DataTable's page (with
  `settingsKey`), the catalog check's list updated, a "View and saved settings" section in
  `docs/guidelines/data-table.md`, and F14d's doc marked done.

  Test: `test/catalog.test.ts` (story list and API strings); `pnpm check` Storybook check

## Approach

The settings are one object, `{ density, hidden }`; F14e2 adds `widths`, which old saved data simply
lacks. A small hook owns them: controlled through `view`, else table state read from storage in a
layout effect (so a server render matches, and the browser never paints the defaults), written back
after each change in a try/catch. The table draws `shown = columns` minus `hidden`, and every place
that walks columns (heading, cells, placeholders, span, least width, the long-text tooltip) uses
`shown`. View is a `Menu` with `renderTrigger` drawing a secondary `Button`; the toolbar becomes a
row with View pushed to its end, and the selection bar's wrapped line sits under it. Density is a
`data-density` attribute on the table's root. The alternative, a View popover with real checkboxes as
in the mockup, lost: Menu already has checkbox and radio items with arrow keys and focus return
(D-229).

## Out of scope

- Column resizing, Reset column widths, the pinned checkbox column, and the whole-table check of
  menus, popovers, tap areas, hover, high contrast and contrast (F14e2, D-362).
- Syncing settings between tabs open at once, and moving or reordering columns.
- The phone layout's use of these settings (F15).

## Decisions

- D-362 F14e is two PRs: F14e the View menu (density, columns) and saved settings; F14e2 column
  resizing, the pinned checkbox column, Reset column widths and the whole-table check. Amends D-295.
  (user)
- D-363 The first column can't be hidden, since it names the row. A hidden column never keeps a
  filter, however it was hidden; a sort on a hidden column stays. The View menu's column list scrolls
  on its own, below density (D-297). (agent's call)
- D-364 Compact rows are 34px with 13px text, as in the reference design; on phones and touch
  screens they keep their 44px height and only the text is smaller, so every tap target in them stays
  44px. View shows by default and `viewMenu={false}` leaves it out. (agent's call)
- D-365 Settings are saved in the browser under `tideline.data-table.<settingsKey>`, or kept by the
  app through `view` and `onViewChange` so they can follow a person's account; with `view`, the table
  doesn't touch storage. (user: both ways; agent's call: the names)

## Tasks

- [x] T1: Mark F14d's doc done; `DECISIONS.md`, `TASKS.md` (split F14e's entries into F14e and
      F14e2), `docs/PLAN.md`
- [x] T2: Settings hook, storage, controlled `view` — `src/components/data-table/view.ts`,
      `DataTable.tsx`, `DataTable.browser.test.tsx`
- [x] T3: View button and menu, hidden columns, filter clearing, the scrolling column list —
      `DataTable.tsx`, `ViewMenu.tsx`, `data-table.css`, `src/components/menu/menu.css` if the list
      needs it, `DataTable.browser.test.tsx`
- [x] T4: Compact density and its tap areas — `data-table.css`, `DataTable.browser.test.tsx`,
      `touch.browser.test.tsx`, `forced-colors.browser.test.tsx`
- [x] T5: Story, catalog list, guideline — `stories/components/data-table.stories.tsx`,
      `test/catalog.test.ts`, `docs/guidelines/data-table.md`
