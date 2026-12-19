# DataTable, wide layout: the pager, and a steady Storybook page (F14b2)

Status: in review

## Goal

A table of many records needs a way through them. This adds the pager (D-230): Rows per page on the
left, and "Previous · 1–10 of 60 · Next" on the right, with the app's server doing the paging
(D-219). It also fixes the DataTable Storybook page's flaky mode check from PR #41. Endless scroll
follows in F14b3 (D-326). `DataTable` stays unexported until F15 (D-300).

## Acceptance criteria

- AC-1: The flaky check (D-327):
  - **What fails:** with the browser slowed 8×, the DataTable docs page reloads itself after a
    toolbar change, losing the change. It fails 6 runs out of 6 locally on `main`.
  - **The cause:** after a toolbar change, Storybook redraws each story, then rebuilds the whole docs
    page. The check waited only for the stories, so it could send the next change during the
    rebuild, and Storybook reloads a page whose stories it removes mid-draw. The DataTable page is the
    slowest to draw, so it lost the race first.
  - **The fix:** each toolbar change in the docs-page checks waits for the page's rebuild
    (`docsRendered`) before the next. The States story keeps its switch.
  - **A new catalog check** opens the DataTable docs page with the browser slowed 8× and checks that it
    follows the toolbar's palette and mode, with a 15-second wait per look. It's skipped in WebKit,
    which can't be slowed: the reason goes in `test/emulate.ts`'s list.
  - **Proof:** on `main`'s page, slowed 8×, it fails 3 runs out of 3 without the fix and passes 3
    out of 3 with it.
  - On the finished page, with the Pager story in, it passes 3 runs in a row.

  Test: `docs-pages.check.ts` › the data table page on a slow machine › follows the toolbar's
  palette and mode

- AC-2: With no `footer`, the table shows the rows it's given and no footer, as today. Test:
  `DataTable.browser.test.tsx` › the pager › has no footer unless asked
- AC-3: With `footer="pager"`, a footer below the rows, inside the table's edge, is a `role="group"`
  named "Pages" (`footerText.pages`). It shows:
  - At the start edge: "Rows per page" and a button showing the page size. The button opens a `Menu`
    whose radio items are `pageSizes` (10, 20, 50 by default), and is named "Rows per page, 10". A
    `pageSize` that isn't in `pageSizes` shows on the button, with no radio item checked.
  - At the end edge: Previous, with a `chevron-left` icon, named "Previous page". Then the range,
    "1–10 of 60". Then Next, with a `chevron-right` icon, named "Next page". In right-to-left text
    the chevrons point the other way.
  - **The range:** from (page − 1) × size + 1 to the smaller of page × size and `total`, or "0–0 of
    0" when `total` is 0.
  - **`total`:** the number of matching rows on the server. Pass it; without it, the pager counts
    the rows it's given.

  Test: the pager › shows rows per page, the range and Previous and Next; › shows a size that isn't
  offered; › points its chevrons the other way in right-to-left text

- AC-4: Paging (D-321, D-329):
  - `page` (from 1) and `pageSize` are controlled when given, or kept by the table from
    `defaultPage` (1) and `defaultPageSize` (the first of `pageSizes`).
  - Previous and Next call `onPageChange(page ± 1)`. Choosing a size calls `onPageSizeChange(size)`,
    then `onPageChange(1)`.
  - The table never slices `rows` (D-219).
  - Previous is off on page 1. Next is off when page × size reaches `total`. Both are `disabled`
    buttons.
  - **Past the last page** (`total` shrank, such as after a filter): the table calls
    `onPageChange(last)` once, or moves there itself when it keeps the page. Meanwhile the range shows
    the last page's numbers, so people are never left on an empty page with no way back.

  Test: the pager › pages forward and back, and goes back to page 1 for a new size; › kept by the
  app, it changes nothing itself; › turns off Previous on the first page and Next on the last; › goes
  to the last page when the total shrinks

- AC-5: Focus (D-320): when a focused Previous or Next turns off, focus moves to the other one. If
  both are off (everything fits on one page), it moves to the Rows per page button. It never moves
  to the page. Test: the pager › moves focus to the other button at either end; › to Rows per page
  when there's one page
- AC-6: Screen readers (D-331):
  - The range is in a polite, atomic live region.
  - It follows `page` at once, so a press is confirmed while the faded rows load. The loading line
    (D-314) says the rows are on their way.
  - The footer is outside the `<table>`, after the rows in the Tab order.

  Test: the pager › puts the range in a polite live region that changes with the page (its role and
  text, in the accessibility tree)

- AC-7: Wording (D-318): `footerText` replaces any of:
  - `pages` ("Pages"), `rowsPerPage` ("Rows per page");
  - `previous` and `next`, the visible "Previous" and "Next";
  - `previousPage` and `nextPage`, the names "Previous page" and "Next page";
  - `range`, `(from, to, total) => "1–10 of 60"`.

  Test: the pager › takes its words from footerText

- AC-8: Hidden in every state (D-248): no footer with placeholder rows, No data or Error. A later
  load (faded rows) keeps it, and its buttons still work. Test: the pager › hides in every state but
  a later load
- AC-9: Looks (D-330):
  - The footer sits inside the table's `--input` edge, below a `--border` line, with
    `--muted-foreground` text.
  - In a narrow container it wraps to two lines, with nothing past the edge at 360px.
  - Its buttons are `Button`s, outline for the size and ghost for Previous and Next. So they keep
    Button's hover, pressed, focus, 44px tap areas at 760px and narrower, high-contrast and
    reduced-motion rules.
  - Contrast uses pairs already listed.

  Test: the pager › wraps in a narrow container; tap targets › makes headings, ⋯ and pager buttons
  44px tall at 760px and narrower; the contrast block for each palette and mode

- AC-10: Storybook and docs:
  - A Pager story over 60 made-up trail reports, sorted and paged by a stand-in server.
  - `docs/guidelines/data-table.md` gets a "Pager" section: `total`, controlled pages, that the
    server pages, going back to the last page, and the wording.

  Test: `test/catalog.test.ts` › the data-table docs page (Pager story, `footer="pager"`);
  `test/guidelines.test.ts` › the data table guideline

- AC-11: Records:
  - `DECISIONS.md` has D-326 to D-331.
  - `docs/PLAN.md` ticks F14b2 as "the pager" and adds F14b3, "DataTable, wide layout: endless
    scroll".
  - `TASKS.md`:
    - the flaky-check entry is rewritten to what was found, then ticked;
    - "Footer hidden in every state" is ticked under F14b2;
    - "Footer: pager … or endless scroll" moves under a new F14b3 heading, keeping its text
      (D-263), with a ticked pager entry under F14b2.
  - `docs/features/release-on-demand.md` is marked `done`.

  Test: review

## Approach

The footer is a `div` after the scroll box, inside `.tl-data-table`. The scroll box keeps its edge
but loses its bottom corners, and the footer carries the edge's sides and bottom. That way it doesn't
scroll sideways with wide columns. Its parts are `Button` and `Menu` radio items, which are already
tested.

A disabled button that had focus drops it to the page. A layout effect sees that and moves focus as
AC-5 says.

The flaky check is fixed in the check, not the page: each toolbar change waits for Storybook's
rebuild of the docs page before the next. This replaces the "make the page finish drawing first"
guess in `TASKS.md`.

Alternative: the footer as a `<tfoot>` row. It lost because it would scroll sideways with the columns
and sit inside the table's semantics.

## Out of scope

- Endless scroll, its scrolling box and stuck headings (F14b3, D-310, D-319).
- Page numbers or jumping to a page; clearing selection on a page change (F14d, D-232); the phone
  pager row and capsule (F15).

## Decisions

- D-326 F14b2 is the pager and the flaky check's fix; endless scroll is F14b3, so D-310 and D-319
  now belong to F14b3. Amends D-309. (user)
- D-327 Each toolbar change in the docs-page checks waits for Storybook's rebuild of the page, and a
  catalog check runs the DataTable page with the browser slowed 8×. Replaces the "finish drawing
  first" guess; the States story keeps its switch. (user, amending the approved AC-1)
- D-328 With no `footer`, the table shows all its rows and no footer. (agent's call)
- D-329 The pager's `page` and `pageSize` are controlled or kept, and a new size goes back to page
  1. `total` is the number of matching rows on the server. Past the last page, the table asks for
     the last page. (agent's call)
- D-330 The footer is a group named "Pages", inside the table's edge below a light line, and wraps
  in a narrow container. Previous and Next show those words and are named "Previous page" and "Next
  page"; their chevrons flip in right-to-left text. (agent's call)
- D-331 The range is in a polite live region that follows `page` at once. When Previous or Next turns
  off with focus, focus moves to the other one, or to Rows per page. (agent's call)

## Tasks

- [x] T1: Records — this doc, `DECISIONS.md`, `docs/PLAN.md`, `TASKS.md`,
      `docs/features/release-on-demand.md`
- [x] T2: The flaky check: wait for the rebuild, and the slow-machine check (AC-1) —
      `test/catalog/docs-pages.check.ts`, `test/emulate.ts`
- [x] T3: Pager, paging, focus, wording and states (AC-2 to AC-8) — `src/components/data-table/`
- [x] T4: Looks and tap targets (AC-9) — the same files
- [x] T5: Story and guideline (AC-10) — `stories/components/data-table.stories.tsx`,
      `docs/guidelines/data-table.md`, `test/catalog.test.ts`, `test/guidelines.test.ts`

Expected size: about 800 changed lines, half of them tests.
