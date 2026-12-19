# DataTable, wide layout: loading, empty and error states (F14b)

Status: in review

## Goal

A table whose rows come from a server needs to show that they're on their way, that there are none,
or that they couldn't load. This adds those states to `DataTable` (D-243 to D-247, D-250), an icon for
EmptyState (D-296), and F14a's two review follow-ups. The pager and endless scroll follow in F14b2
(D-309). `DataTable` stays unexported until F15 (D-300).

## Acceptance criteria

- AC-1: Which state shows (D-312):
  - `loading` with no rows, or while `error` is still set (Try again): placeholder rows.
  - `loading` with rows: those rows, faded and paused (a later load).
  - Not loading, with `error`: the error state.
  - Not loading, no error, no rows: the No data state.
  - Otherwise: the rows, as in F14a.
  - The headings are there and usable in every state.
  - A later load that fails drops the rows it had for the error state.

  Test: `DataTable.browser.test.tsx` › states › which state shows

- AC-2: First load (D-243, D-313): six placeholder rows, each cell a `Skeleton` bar of varied width,
  number columns at the end edge. There's no loading bar. The placeholder rows are hidden from screen
  readers and nothing in them is a Tab stop. Test: states › placeholder rows
- AC-3: Later loads (D-244, D-311):
  - The rows fade to 45% opacity, and a 2px `--accent` bar slides along the top of the table's box.
  - In right-to-left text the bar slides the other way. Under reduced motion it's still and full
    width, in both directions, and the fade has no transition.
  - Focus stays where it is.
  - The rows are paused: a click or Enter doesn't open a row, the row link doesn't navigate, and rows
    have no hover or pressed look.
  - The ⋯ buttons have `aria-disabled="true"` and open nothing: not on a click, Enter, Space, Up or
    Down. A ⋯ menu that's open when a load starts closes, with focus back on its button.
  - A tap on a cut-off cell still shows its full text (D-305): reading isn't paused.
  - Up, Down, Home and End still move between rows. Headings still sort.
  - When `loading` ends, rows open and menus work again.

  Test: states › a later load fades and pauses the rows; › the ⋯ button is paused from the keyboard;
  › an open ⋯ menu closes when a load starts; › the loading bar, in right-to-left text and under reduced motion

- AC-4: Screen readers (D-314):
  - While `loading`, the table has `aria-busy="true"`.
  - One hidden status line outside the table, always on the page, says `loadingLabel` 100ms after
    loading starts, and `empty.title` 100ms after No data shows. A hidden alert line beside it says
    `error.title` 100ms after the error shows. As in `Loading`, the delay is so screen readers notice
    the change; text that's there at once is missed. Both go empty when their state ends.
  - The test checks the accessibility tree after the delay.

  Test: states › screen readers hear loading, No data and errors

- AC-5: No data (D-245, D-315): one cell across every column shows an `EmptyState` with a `list`
  icon, the app's `empty.title`, `empty.text` and `empty.action`. It's centered in the part of the box
  you can see, and stays there when the box scrolls sideways: in a 360px container it fits inside the
  box. Placeholder rows scroll with the columns, as rows do. Test: states › No data; › a state stays
  in view in a narrow container
- AC-6: Error (D-247, D-315): the same cell shows an `EmptyState` with an `alert` icon in `--danger`,
  the app's `error.title` and `error.text`, and a Try again button labelled `error.retryLabel` that
  calls `onRetry` once. With no `onRetry` there's no button. Test: states › error and Try again
- AC-7: All state wording comes from the app (D-250): `loadingLabel`, `empty` and `error` have no
  built-in text. `empty` and `loadingLabel` are required props. Test: `test/docgen.test.ts` › the
  data table props table (required props); type check
- AC-8: Focus that loses its place (D-316): when what has focus in the table's body goes away because
  the state changed, focus stays in the table, never the page:
  - The focused row's key is gone after a reload: focus moves to the row that's now the Tab stop.
  - No rows are left (Try again pressed and replaced by placeholder rows, or No data): focus moves to
    the `<table>` itself, which gets `tabIndex=-1` and is already named by `label`.
  - Focus doesn't move again when rows arrive later.

  Test: states › focus stays in the table (both cases)

- AC-9: EmptyState `icon` (D-296):
  - It's optional, decorative (`aria-hidden`), shown above the title at 2rem in
    `--muted-foreground`.
  - Without it, EmptyState renders as before.
  - The icon set gains `list` and `alert`.

  Test: `EmptyState.browser.test.tsx` › an icon; `Icon.browser.test.tsx` (every name renders)

- AC-10: F14a follow-ups (D-317):
  - The row link's focus ring is drawn inside its box, so the cell's `overflow: hidden` can't clip
    it.
  - When the first column draws with `cell` and the row has no plain value under its key, the ⋯
    button's name (and its Tooltip and menu label) is "Actions for" plus the first cell's text. It's
    read again after every render whose cell text changed, such as a sort or reload.

  Test: the look › the row link's ring isn't clipped; row actions › the name falls back to the cell's
  text, and follows it after new rows

- AC-11: Looks:
  - High-contrast mode: the bar shows, in `Highlight`; the placeholder bars keep Skeleton's outline;
    the state icons show in `CanvasText`.
  - Contrast: the bar (`--accent`) is 3:1 on `--card` and `--background` in both palettes and modes;
    the pairs go in `test/token-names.ts` and `color.md`. Faded rows are paused, so they count as
    switched off, like disabled controls (D-311). The error icon is `--danger` on `--card` and
    `--background`, which are already listed pairs.

  Test: `forced-colors.browser.test.tsx` › a data table's loading bar, placeholders and state icons;
  `tokens.browser.test.ts` contrast pairs; `test/guidelines.test.ts` (pairs match `color.md`)

- AC-12: Storybook and docs:
  - The DataTable page gains a States story with a control for first load, later load, No data and
    Error, using the trail sample data.
  - EmptyState's page gains a story with an icon.
  - `docs/guidelines/data-table.md` covers the states and what paused rows mean.
  - `docs/guidelines/empty-state.md` covers `icon`.

  Test: `test/catalog.test.ts` › the data-table docs page; `test/guidelines.test.ts` › the data table
  guideline, the empty state guideline

- AC-13: Records:
  - `DECISIONS.md` has D-309 to D-321.
  - `docs/PLAN.md` renames F14b to the states and adds F14b2, "DataTable, wide layout: the pager or
    endless scroll", ticking F14b.
  - `TASKS.md` ticks F14b's entries and moves the footer entries ("Footer: pager…" and "Footer hidden
    in every state") under a new F14b2 heading, keeping their text (D-263).
  - `docs/features/data-table-basics.md` is marked `done`.

  Test: review (text only)

## Approach

Three new props carry the states, and the body draws one of: rows, placeholder rows, or one state row
whose cell spans every column. Keeping the states inside the `<table>` keeps its headings, edge and
box, as the mockup does. The alternative, drawing states outside the table, lost because the headings
would have to be drawn twice.

Paused rows aren't `inert`, since that would drop focus to the page. Instead, while `loading`, a
capture-phase click handler on the body cancels clicks (links, row opening, the ⋯ button), and Enter
on a row does nothing. The paused ⋯ button also loses its `popoverTarget` and Menu's key handler,
which opens the menu on Up and Down, so no key opens it, and Tab still leaves it. Arrow keys between
rows still work. A ⋯ menu open when loading starts is closed by calling `hidePopover()` on its open
list; Menu's own toggle handling puts focus back on its button. Screen readers learn of the pause
from the table's `aria-busy` and the ⋯ buttons' `aria-disabled`.

The state cell's content is `position: sticky` at the start edge and as wide as the scroll box, so it
stays in view when the columns are wider. A `ResizeObserver` sets the box's width as
`--tl-data-table-box`. The plan was `container-type: inline-size` and `100cqi`, but a size container
collapses in a flex row, so it lost. The state cell overrides the cells' `overflow: hidden`,
`white-space: nowrap` and fixed height, which would stop it sticking and wrapping.

The status and alert lines copy `Loading`'s 100ms delay. The ⋯ name fallback reads the first cell's
text after each render, only for rows whose plain value is empty, and draws again only when a name
changed.

## Out of scope

- The pager, endless scroll, its scrolling box and sticky headings, and hiding the footer in states
  (F14b2).
- No results and Clear filters (F14c, D-246); selection and clearing it in states (F14d, D-249).

## Decisions

- D-309 F14b is two PRs: F14b the loading, No data and Error states with F14a's follow-ups; F14b2 the
  pager or endless scroll. Amends D-295. (user)
- D-310 Endless scroll scrolls the table's own box, at a height the app can change, with the heading
  row stuck at its top; the page around it stays put (F14b2). (user)
- D-311 During a later load the rows fade and pause: focus stays, arrow keys move between rows, but
  rows don't open and their ⋯ menus and links don't work until the load ends. Like disabled controls,
  faded rows are exempt from the contrast rules. (user)
- D-312 The states come from `loading`, `loadingLabel` (required), `empty` (`{ title, text?, action? }`,
  required), `error` (`{ title, text?, retryLabel }`) and `onRetry`. Loading wins: placeholders with no
  rows or with `error` still set (a retry), faded rows otherwise; then error, which drops any rows;
  then No data with no rows. (agent's call)
- D-313 A first load shows six placeholder rows, a `Skeleton` bar per cell. (agent's call)
- D-314 The table is `aria-busy` while loading. A hidden status line outside it says `loadingLabel`, or
  No data's title, after 100ms, as `Loading` does; a hidden alert line says the error's title. Paused
  ⋯ buttons are `aria-disabled`. (agent's call)
- D-315 The table centers its state, with an icon above: `list` for No data, `alert` in `--danger` for
  Error. EmptyState stays start-aligned elsewhere. (agent's call)
- D-316 When the focused element in the body goes away with a state change, focus moves to the Tab-stop
  row, or the `<table>` itself if there are no rows. (agent's call)
- D-317 The row link's ring is drawn inside it. The ⋯ name falls back to the first cell's rendered
  text. (agent's call)
- D-318 (F14b2) The pager's and end note's wording has English defaults the app can replace, like
  `rowKeysHint`. (agent's call)
- D-319 (F14b2) Endless scroll asks for more with `onLoadMore({ offset, limit })`, 50 at a time by
  default, and waits for new rows before asking again. (agent's call)
- D-320 (F14b2) When Previous or Next turns off while focused, focus moves to the other button.
  (agent's call)
- D-321 (F14b2) The page props (`page`, `onPageChange`) come with the pager; F14c's server-driven entry
  keeps the search and filter parts. (agent's call)

## Tasks

- [x] T1: Records — `DECISIONS.md`, `docs/PLAN.md`, `TASKS.md`, `docs/features/data-table-basics.md`,
      this doc
- [x] T2: EmptyState icon and the `list` and `alert` icons (AC-9) — `src/components/empty-state/`,
      `src/components/icon/Icon.tsx`, `test/docgen.test.ts`
- [x] T3: States, paused rows, screen readers and focus (AC-1 to AC-8) —
      `src/components/data-table/` (`DataTable.tsx`, `data-table.css`, `DataTable.browser.test.tsx`)
- [x] T4: F14a follow-ups (AC-10) — the same files
- [x] T5: High contrast, reduced motion and contrast (AC-11) —
      `src/components/forced-colors.browser.test.tsx`, `test/token-names.ts`,
      `docs/guidelines/color.md`
- [x] T6: Stories and guidelines (AC-12) — `stories/components/data-table.stories.tsx`,
      `stories/components/empty-state.stories.tsx`, `docs/guidelines/data-table.md`,
      `docs/guidelines/empty-state.md`, `test/catalog.test.ts`, `test/guidelines.test.ts`

Expected size: about 800 changed lines, half of them tests.
