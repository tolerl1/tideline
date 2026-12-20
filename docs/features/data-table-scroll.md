# DataTable, wide layout: endless scroll (F14b3)

Status: building

## Goal

A long list of records is easier to skim by scrolling than by paging. This adds the table's second
footer, endless scroll (D-230): the table scrolls inside its own box with its headings stuck at the
top, and asks the app's server for the next 50 rows as people near the end (D-310, D-319). The box
also gets the `--card` fill everywhere, so the stuck headings match on any surface (D-332).
`DataTable` stays unexported until F15 (D-300).

## Acceptance criteria

- AC-1: The box (D-310, D-333):
  - With `footer="scroll"`, the rows scroll inside the table's own box, no taller than `maxHeight`
    (`28rem` by default; a number is px). The page around it doesn't scroll. With fewer rows, the box
    is only as tall as they are.
  - The heading row stays stuck at the box's top, and the line under it stays with it.
  - A row that takes focus scrolls fully into view below the headings, never under them. The room
    kept follows the headings' real height, which is taller at 760px and narrower.

  Test: `DataTable.browser.test.tsx` › endless scroll › scrolls its own box under stuck headings;
  › takes the app's height; › keeps a focused row clear of the headings (at desktop width and at
  760px)

- AC-2: Asking for more (D-319, D-334):
  - When the end of the rows comes within 88px of the box's bottom, the table calls
    `onLoadMore({ offset: rows.length, limit })`, with `limit` from `loadMoreSize` (50 by default).
    The same goes when the first rows don't fill the box.
  - It asks once, then waits: it doesn't ask again until `rows` changes length. That holds whatever
    `onLoadMore` returns; one that throws is treated like a promise that fails (AC-4).
  - A load-more is only `onLoadMore`: the app keeps `loading` off for it, so the rows don't fade.
    `loading` is for a new query (AC-7).
  - It never asks when `rows.length` reaches `total` (without `total`, the table counts the rows it's
    given, as the pager does), while `loading`, or with placeholder rows, No data or an error. A
    `total` below `rows.length` counts as the rows given.
  - If `onLoadMore`'s promise settles with no new rows, it stops asking until the end leaves view and
    comes back, so a wrong `total` can't make it ask forever.

  Test: endless scroll › asks for the next rows near the end; › asks at once when the rows don't fill
  the box; › asks once until the rows arrive; › stops at the total, or the rows given when the total shrinks; › doesn't ask while loading or in
  a state; › doesn't ask again for a load that brought nothing

- AC-3: The end note (D-336), below the rows inside the box, as wide as the box's visible part:
  - "Loading more…" while it waits; "Showing 50 of 240" otherwise; "That's everything · Showing 240
    of 240" when the rows reach the total.
  - Hidden with placeholder rows, No data and an error (D-248). During a later load (faded rows) it
    stays, and asks nothing.

  Test: endless scroll › says what's loaded, and when that's everything; › hides in every state but a
  later load

- AC-4: When loading more fails (D-335): if `onLoadMore` returns a promise that rejects, the note says
  "Couldn't load more rows." with a Try again button, and the rows already there stay. Try again asks
  again with the same offset. The failure note also clears when `rows` changes length. When Try again goes while focused, focus moves to the last row, which
  becomes the Tab stop, never to the page. Test: endless scroll › offers Try again when loading more
  fails, or throws; › keeps focus in the table after Try again

- AC-5: The keyboard: End and Down reach the last loaded row, which scrolls into view and so asks for
  more (AC-2). Test: endless scroll › End reaches the last row and asks for more
- AC-6: Screen readers (D-336, D-338):
  - The note's words are in a polite, atomic live region, so "Loading more…" and the new count are
    heard. Try again is outside it.
  - With `footer="scroll"` or `"pager"`, the table has `aria-rowcount` (`total` + 1 for the heading
    row) and each row its `aria-rowindex`, so a screen reader says "row 52 of 241" (the pager's rows
    count from the page's first).

  Test: endless scroll › puts the note in a polite live region; › tells screen readers the full count;
  the pager › tells screen readers each row's place in the total

- AC-7: A new query (D-339): when a load with `loading` on finishes (`loading` turns off), the rows
  count as replaced, such as after a new sort: the box scrolls back to its top and any wait or failure
  clears. The table never compares row counts or first rows for this. A load-more, which never sets
  `loading`, keeps the scroll position. Test: endless scroll › goes back to the top for a new sort;
  › goes back to the top for a new query that keeps the first row and brings more rows; › keeps its
  place as more rows arrive
- AC-8: Wording (D-318, D-336): `footerText` also replaces `loadingMore` ("Loading more…"),
  `loaded(shown, total)` ("Showing 50 of 240"), `everything(shown, total)` ("That's everything ·
  Showing 240 of 240"), `loadMoreFailed` ("Couldn't load more rows.") and `tryAgain` ("Try again").
  Test: endless scroll › takes its words from footerText
- AC-9: Looks (D-332):
  - The table's box has the `--card` fill in every footer mode, and the stuck heading row too.
  - The note is `--muted-foreground`, centered. Try again is a small outline `Button`, so it keeps
    Button's hover, pressed, focus, 44px tap area at 760px and narrower, high-contrast and
    reduced-motion rules.
  - Contrast uses pairs already listed (`--muted-foreground` and `--foreground` on `--card`).
  - The line under the stuck headings is a real border, so it stays in high-contrast mode, where
    fills and shadows go; there the stuck headings keep the system's Canvas fill, so rows don't show
    through.
  - The Surfaces story and the guideline show and say the card fill.

  Test: the look › fills its box with the card color on either surface, in both palettes and modes;
  endless scroll › keeps the line under its stuck headings; `forced-colors.browser.test.tsx` › keeps
  the data table's line under stuck headings, on a solid fill; tap targets › makes headings, ⋯ and pager buttons 44px tall at 760px
  and narrower (Try again added); the contrast block for each palette and mode

- AC-10: Storybook and docs:
  - An Endless scroll story over 240 made-up trail reports, sorted and loaded 50 at a time by a stand-in
    server.
  - `docs/guidelines/data-table.md` gets an "Endless scroll" section: `footer="scroll"`, `onLoadMore`,
    `total`, `maxHeight`, the promise and Try again, and the wording; and says the table has the card
    fill.

  Test: `test/catalog.test.ts` › the data-table docs page (Endless scroll story, `footer="scroll"`);
  `test/guidelines.test.ts` › the data table guideline › explains endless scroll

- AC-11: Records:
  - `DECISIONS.md` has D-332 to D-339.
  - `docs/PLAN.md` ticks F14b3; `TASKS.md` ticks its F14b3 entry.
  - `docs/features/data-table-pager.md` is marked `done`.

  Test: review

## Approach

`footer="scroll"` turns the scroll box into a vertical scroller too (`overflow: auto`,
`max-block-size`), with `position: sticky` headings and `scroll-padding-block-start` the headings'
height (measured, as it grows at 760px and narrower), so a focused row lands below them. Collapsed
table borders don't stick with a stuck cell, so the table switches to separate borders with no
spacing: each cell keeps its own border, the look doesn't change, and the line still shows in
high-contrast mode, unlike a shadow. The end note sits after the `<table>`
inside the box, stuck to its start edge like the state message. An `IntersectionObserver` on the note,
rooted at the box with an 88px bottom margin, says when the end is near; one effect asks when it's
near and nothing blocks it. The wording moves from `Pager.tsx` into a shared `footer-text.ts`.

Alternative: a `scroll` event comparing `scrollTop` with `scrollHeight`, as the mockup does. It lost
because it doesn't fire when the first rows don't fill the box, and it runs on every scroll.

## Out of scope

- Selection, and keeping it as rows load (F14d, D-232); the phone footer (F15, D-242).
- Dropping rows far above the view (virtual scrolling); a "Load more" button.

## Decisions

- D-332 The table's box always has the `--card` fill, pager or not, so stuck headings match on any
  surface. (user)
- D-333 `footer="scroll"` scrolls the rows in a box no taller than `maxHeight`, 28rem by default; a
  focused row stays clear of the stuck headings. (agent's call)
- D-334 The table asks for more when the end comes within 88px of view, once per new batch, and
  never past `total`, while loading or in a state. A load that brings nothing stops it until the end
  comes back into view. (agent's call)
- D-335 `onLoadMore` may return a promise: if it fails or throws, the note offers Try again and the
  rows stay; `error` still replaces the whole table. (agent's call)
- D-336 The end note says "Loading more…", "Showing 50 of 240" or "That's everything · Showing 240 of
  240", in a polite live region, with words the app can replace. (agent's call)
- D-337 `loadMoreSize` sets how many rows to ask for, 50 by default (D-230). (agent's call)
- D-338 With a footer, the table gives screen readers the full count (`aria-rowcount`,
  `aria-rowindex`). (agent's call)
- D-339 A load-more is `onLoadMore` alone, with `loading` off. When a load with `loading` on
  finishes, the rows count as replaced (a new query): the box scrolls back to its top and a wait or
  failure clears. No comparing row counts or first rows. (user)

## Tasks

- [x] T1: Records — this doc, `DECISIONS.md`, `docs/PLAN.md`, `TASKS.md`,
      `docs/features/data-table-pager.md`
- [x] T2: Card fill, the scrolling box, stuck headings and focus clearance (AC-1, AC-9) —
      `src/components/data-table/`, `src/components/forced-colors.browser.test.tsx`
- [x] T3: Asking, the end note, failure, keyboard, row counts, new queries and wording (AC-2 to AC-8)
      — `src/components/data-table/` (`DataTable.tsx`, `EndNote.tsx`, `footer-text.ts`, `Pager.tsx`)
- [ ] T4: Story and guideline (AC-10) — `stories/components/data-table.stories.tsx`,
      `docs/guidelines/data-table.md`, `test/catalog.test.ts`, `test/guidelines.test.ts`

Expected size: about 900 changed lines, half of them tests.
