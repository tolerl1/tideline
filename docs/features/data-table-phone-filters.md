# DataTable, phone layout: the filter button, chips and the filter sheet

Status: in review

## Goal

On phones the stacked table has no column headings, so today there's no way to sort or filter it.
This adds a filter button inside the search field, with a badge counting the filters that are on,
chips under the search field for each filter (✕ removes it), and a filter sheet with Sort, then each
filter, Clear all and Apply (D-237, D-238). F15c in `docs/PLAN.md`; D-371.

## Acceptance criteria

- AC-1: Given a stacked table with `searchLabel` and `onFiltersChange`, then the search field has a
  filter button at its end: with no filter on it's named "Filter and sort" with no badge; with one,
  "Filter and sort, 1 filter on" and a badge of 1; with two, "…, 2 filters on" and 2. The words come
  from `filterText` (a function of the count). Only filters of shown, filterable columns count. The
  wide layout has no such button. Test: `StackedLayout.browser.test.tsx` › filter button › names and
  badge
- AC-2: Given text in the stacked search field, then the clear button (D-391) and the filter button
  both show, clear first, neither covering the other or the text, at 360px, left to right and right to
  left; the field is as tall as one without buttons. Given an `Input` with two `InputButton`s in its
  `end`, its text stops before both. Test: `InputButton.browser.test.tsx` › two buttons;
  `StackedLayout.browser.test.tsx` › filter button › beside the clear button
- AC-3: Given a stacked table with no `searchLabel`, then a "Filter and sort" button (same name and
  badge) stands alone above the rows, at least 44px tall. Given no `onFiltersChange`, the button
  still shows, named "Sort", with no badge or chips, and its sheet opens straight on Sort: titled
  "Sort", no Back, Cancel and Apply at the foot. Test:
  `StackedLayout.browser.test.tsx` › filter button › without search; › sort only
- AC-4: Given filters on, then the stacked layout shows one chip per counted filter (AC-1) under the
  search field, reading "Region: North" (the label, then the summary the wide filter button uses),
  named "Remove Region: North". A filter for a missing, hidden or `filter: false` column gets no
  chip. Tapping a chip calls `onFiltersChange` at once without that filter and starts over (D-346);
  focus moves to the next chip, else the previous one, else the filter button. No chips in the wide
  layout. Test: `StackedLayout.browser.test.tsx` › chips
- AC-5: Given the filter button, when it's tapped, then a sheet titled "Filter and sort" opens, focus
  on its first row: a "Sort by" row showing the draft's sort ("Last report, newest first", or "None" with no
  sort), then a row per shown, filterable column with its draft summary (or "Any"), each row with a chevron
  that points the other way in right-to-left text. The foot has Clear all, Cancel and Apply. Tab and
  Shift+Tab stay inside the sheet. Test: `StackedLayout.browser.test.tsx` › filter sheet › first page
- AC-6: Given the sheet, when a row is tapped, then its page shows with a Back button (its chevron
  mirrored in right-to-left text) and its own heading, which takes focus. Only Back returns to the
  first page, with focus on the row it came from. Escape on any page closes the whole sheet (AC-8). A filter page holds the same text, checklist (with
  search over 6 choices), date and number controls as the wide popovers; its foot has Clear (only
  while that filter is on in the draft; after it, focus goes to the page's heading), Cancel and Apply. The Sort page lists every column as a
  radio choice, then Ascending and Descending, which are off until a column is chosen; a newly chosen
  column takes its default direction (D-222); its foot has Cancel and Apply. Test:
  `StackedLayout.browser.test.tsx` › filter sheet › pages; › sort page
- AC-7: Given changes made on any page, then nothing is reported and the rows don't change until
  Apply. Apply, on any page, closes the sheet and reports the whole draft: the sort with
  `onSortChange` if it differs from what was on when the sheet opened (a column chosen), and the filters with `onFiltersChange` if they
  differ from what was on when it opened, which starts over (D-346); a sort-only change doesn't go back to page 1, as in the wide
  layout. Focus goes back to the filter button. Clear all and Clear change only the draft; Clear all
  leaves the sort and the search alone, and with no filters in the draft it does nothing. Test: `StackedLayout.browser.test.tsx` › filter sheet › apply
- AC-8: Given changes made in the sheet, when it closes with Cancel, Escape or a tap on the backdrop,
  then nothing is reported, focus goes back to the filter button, and opening it again shows what's
  on. If the table turns wide while the sheet is open, the sheet closes the same way. If the app
  changes `sort` or `filters` while it's open, the draft is kept; Apply with no edits reports nothing,
  so the app's change stands. Test:
  `StackedLayout.browser.test.tsx` › filter sheet › cancel; › turns wide
- AC-9: Given typing in a text or number field on a filter page, then Back and Apply take it at once,
  with no wait. Enter in a text or number field applies the whole sheet; on a button it keeps the
  button's own action. A number range that isn't valid keeps Apply (and
  Enter) from closing and shows its message; Back drops that range's edit, as closing a popover does
  (D-353). Test: `StackedLayout.browser.test.tsx` › filter sheet › typing
- AC-10: Given a long checklist (over 6 choices) on a 360×640 screen, then the sheet's body scrolls,
  its search field shows, and the foot stays in view. Test: `StackedLayout.browser.test.tsx` ›
  filter sheet › long list
- AC-11: Given a later load (rows dimmed), then the filter button and chips still work (D-294); with
  the first load's placeholders or the error state, the button shows and opens the sheet, and chips show,
  since the search field shows in those states too.
  Test: `StackedLayout.browser.test.tsx` › filter button › states
- AC-12: Given the button, chips and sheet, then: every chip, row, Back, Clear, Cancel and Apply has a
  44px tap area at 760px and narrower; hover looks are only in `@media (hover: hover)` and each has a
  pressed look; chips and the rows show their edges in high-contrast mode; no animation runs under
  reduced motion; chip text meets 4.5:1 on its fill on `--card` and `--background` in both palettes
  and modes. These tests also pass in WebKit and on the emulated iPhone. Test:
  `touch.browser.test.tsx`, `forced-colors.browser.test.tsx`, `test/hover.test.ts`,
  `test/contrast.test.ts` (through `test/token-names.ts`); `pnpm test:webkit`, `pnpm test:iphone`
- AC-13: The guideline's "On phones" section and the Storybook stacked story show the filter button,
  chips and sheet; `TASKS.md` F15c is ticked. Test: `guidelines.test.ts`, the Storybook check; the
  wording in review.

## Approach

All in `src/components/data-table/`: a new `FilterSheet.tsx` (the sheet and its pages) and
`FilterChips.tsx`, wired into the stacked branch of `DataTable.tsx`. The sheet is the existing
`Sheet` (along the foot on phones), styled so its body scrolls and its foot stays. It keeps a draft
`{ sort, filters }`, copied from what's on when it opens; each page edits the draft, and only Apply
hands it to the same code the wide layout uses (`changeFilters`, the sort change). The filter pages
reuse `Filter.tsx`'s four panels, given a `flush` hook so Back and Apply take pending typing at once
instead of waiting 300ms. The button is an `InputButton` in the search field's `end`, beside the clear
button; `field.css` widens the end padding when the end holds two buttons. Alternative considered: one
scrolling page with every filter on it; the owner chose pages, as in the reference design (D-392).

## Out of scope

- Select mode, its bar and the phone's selection (F15d).
- Chips or a filter sheet in the wide layout.
- A × on the sheet's title row: `Sheet`'s auto placement has none (D-272); Cancel is in the foot.

## Decisions

- D-392 The phone filter sheet has pages, as in the reference design: a first page with Sort and
  each filter's summary, each opening its own page with Back. (user)
- D-393 The phone filter button shows whenever the table is stacked, so phones can always sort: with
  `onFiltersChange` it's "Filter and sort" with a badge counting the filters on; without it, "Sort",
  and the sheet opens straight on Sort, titled "Sort". With no search field it stands alone above the rows. Its words are in
  `filterText`. (agent's call)
- D-394 In the search field the clear button comes first and the filter button last, at the very
  end; an `Input` end with two buttons gets padding for both. (agent's call)
- D-395 Chips are phone only, one per filter on a shown, filterable column, reading "<label>:
  <summary>" and named "Remove <label>: <summary>"; a tap removes the filter at once and focus moves
  to the next chip, the previous one, or the filter button. (agent's call)
- D-396 The sheet's title stays "Filter and sort" on every page (or "Sort" for a sort-only sheet), so the dialog keeps one name; a page
  has a Back button and its own heading, which takes focus so a screen reader hears where it is. A
  deliberate difference from the reference, whose title changes per page (D-082). (agent's call)
- D-397 Every page's foot has Cancel, since a bottom sheet has no × and a touch screen reader needs a
  visible way out: Clear all, Cancel, Apply on the first page; Clear (while on), Cancel, Apply on a
  filter page; Cancel, Apply on Sort. Apply on any page applies the whole sheet; only Back goes back; Escape closes the sheet.
  Clear moves focus to the page's heading.
  A deliberate difference from the reference's × (D-082). (agent's call)
- D-398 Back and Apply take pending typing at once; Enter applies; Apply with an invalid range stays
  open with its message, and Back drops that range's edit, like closing a wide popover (D-353). The
  checklists keep the app's counts, which describe the filters that are on, not the draft. (agent's
  call)
- D-399 The sheet lists filters for shown columns only, since a hidden column never keeps a filter
  (D-363); Sort lists every column, as a hidden column's sort stays. With no sort, Sort by shows
  "None" and the directions are off until a column is chosen. A sort-only Apply doesn't go back to
  page 1. (agent's call)
- D-400 The sheet closes as Cancel does when the table turns wide; while it's open, the app's own
  changes to `sort` or `filters` don't touch the draft, and Apply compares the draft with what was on
  when the sheet opened. The first page shows the draft. (agent's call)

## Tasks

- [x] T1: Doc, decisions, plan tick, mark `data-table-phone-footers.md` done — `docs/features/`,
      `DECISIONS.md`, `docs/PLAN.md`
- [x] T2: An Input end with two buttons — `src/components/field/field.css`,
      `InputButton.browser.test.tsx`
- [x] T3: The filter button, badge and chips — `DataTable.tsx`, `FilterChips.tsx`, `filter-text.ts`,
      `data-table.css`, `StackedLayout.browser.test.tsx`
- [x] T4: The filter sheet: pages, Sort, filters, drafts, Clear all, Cancel, Apply — `FilterSheet.tsx`,
      `Filter.tsx`, `DataTable.tsx`, `filter-text.ts`, `data-table.css`,
      `StackedLayout.browser.test.tsx`
- [x] T5: Tap targets, pressed looks, high contrast, reduced motion, contrast —
      `src/components/touch.browser.test.tsx`, `forced-colors.browser.test.tsx`, `test/hover.test.ts`,
      `test/token-names.ts` and `docs/guidelines/color.md` if a new pair
- [x] T6: Guideline, story, TASKS — `docs/guidelines/data-table.md`,
      `stories/components/data-table.stories.tsx`, `TASKS.md`
