# DataTable date ranges

Status: in review

## Goal

A date column's filter only looks back, and date columns always sort newest first, which doesn't suit
dates that are mostly ahead, such as due dates. An app can now say whether a date column's dates are
past or future. That one setting picks the filter's choices, adds "Custom dates" with From and To fields,
and decides which way the column sorts first. Columns that don't say are unchanged.

## Acceptance criteria

"Panel" is the popover from a column heading's filter button. "Sheet" is the phone's "Filter and sort".
Tests are in `src/components/data-table/DateFilter.browser.test.tsx` unless named otherwise; they run in
Chromium, WebKit and the emulated iPhone, and pin today's date.

- AC-1 The setting: `DataTableColumn` gains `dates?: "past" | "future"`, read only on `type: "date"`.
  A date column without it has exactly today's choices (Any time, Last 7 days, Last 14 days, This
  month), words, filter values and first sort. Test: "leaves a column that doesn't say with its choices, values, words and first sort"
- AC-2 Choices: a `future` column's panel and sheet page list Any time, Next 7 days, Next 30 days,
  Custom dates; a `past` column's list Any time, Last 7 days, Last 30 days, Custom dates, in that
  order. A preset applies at once as `{ preset: "next7" | "next30" | "last7" | "last30" }`, the panel
  stays open, and Any time removes the column's key. Test: "lists a future and a past column's choices, each applied at once with the panel open"
- AC-3 First sort: pressing the heading of an unsorted `future` column sorts ascending (soonest
  first); `past` and unset sort descending. Choosing the column on the sheet's Sort page does the same.
  The sheet's Sort row says "soonest first" or "latest first" for a `future` column, and "newest
  first" or "oldest first" for the others. Test: "sorts a future column soonest first on the first press, …"; "starts a future column soonest first on the sheet's Sort page, and its row says so"
- AC-4 Custom dates, fields: choosing Custom dates shows a From and a To field (`<input type="date">`
  in tideline's `Field` and `Input`) below the choices, and only while it's chosen; focus stays on the
  choice. Choosing it while a preset is on turns the preset off. Test: "shows From and To only while Custom dates is chosen, with focus on the choice"
- AC-5 Following the filter: a valid custom filter, from the app or on reopening, ticks Custom dates
  and fills the fields. Clear filter, a chip's ✕, No results' Clear filters, another choice, or the app
  changing `filters` hides or refills the fields, drops pending typing and empties half-typed parts. A
  date typed just before a preset is picked never replaces the preset. Test: "follows the filter, whoever sets or clears it"; "the app's new value empties a half-typed field"; "Clear filter hides the fields and drops what's typed"; "a chip's ✕ and No results' Clear filters hide the fields too"; "a date typed just before a preset is picked never replaces the preset"
- AC-6 Custom dates, values: the filter is `{ preset: "custom", from?, to? }`, each end plain
  `YYYY-MM-DD` text and an empty end left out; both days are in the range. Both ends empty is no filter
  (no key), and the fields stay shown. In the panel a full date applies once typing pauses (300ms, as
  the number filter), at once when the panel closes, and on Enter, which also closes the panel. Test: "reports whole dates as plain days after a pause, …"; "reports at once on Enter, which closes the panel, and when the panel closes"; "forgets Custom dates left empty when the panel closes"
- AC-7 Half-typed dates: while a field has a part missing, or a year outside 1000 to 9999, nothing is
  reported, the filter that's on stays on, the typed parts stay in the field, and focus stays in it.
  Tested by typing with the keyboard, and by a whole date arriving in one step, as from the calendar.
  Closing the panel then puts back the filter that's on. In the sheet, Apply or Enter stays on the page
  with "Enter a full date"; Back drops the edit. Test: "a half-typed date reports nothing, keeps the filter, its parts and focus"; "a date finished with the keyboard is reported once it's whole"; "a year outside 1000 to 9999 is not a whole date"; "Apply with a half-typed date or a From after To stays with a message; Back drops the edit"
- AC-8 From after To: once typing pauses, a message ("From is after To") shows under the fields in a
  live region, both fields are `aria-invalid` and described by it, and nothing is reported until it's
  fixed; Enter stays put. Closing the panel drops the edit; the sheet's Apply stays on the page; Back
  drops it. Test: "says From is after To, marks both fields and reports nothing until it's fixed"
- AC-9 Summaries: the filter button's name, the sheet's row and the chip say "Dec 28 to Jan 31,
  2027", "From Dec 28" or "Until Jan 31, 2027": the year shows whenever a date isn't in the current
  year. Each of the three shapes is tested with a this-year and another-year date. Presets are
  summarized by their names. Test: "summarizes %o on the button, the sheet's row and the chip" (six cases)
- AC-10 Words: `filterText` gains, all optional with English defaults, `datePresets.last30`, `.next7`,
  `.next30` and `.custom`; `dateFrom` and `dateTo` (the fields' labels); `datesBetween(from, to)`,
  `datesFrom(from)` and `datesUntil(to)` (summaries, given the `YYYY-MM-DD` text); `fromAfterTo` and
  `dateIncomplete`; and `sortSummary` gets the column's `dates` as a fourth argument. Test: "takes every new word from filterText"
- AC-11 Old apps compile: a test file compiles, and shows the app's words, with an inline four-name
  `datePresets`, a constant typed `DataTableFilterText["datePresets"]`, a whole object typed
  `DataTableFilterText` with only today's members, and a three-argument `sortSummary`. Test: "an app's older words still compile, and show beside the new English ones"
- AC-12 Saved filters: a preset the column doesn't list (unknown, or another setting's) stays on
  until cleared, is named by its words if the table knows them and by its own text otherwise, and ticks
  no choice. A custom filter on a column without `dates` is summarized, stays on until cleared, and
  ticks no choice. A custom end that isn't a real `YYYY-MM-DD` date is ignored (its field is empty, the
  summary leaves it out); with no real end the filter is off. A saved From after To shows its message
  at once. Nothing throws. Test: "a preset the column doesn't list stays on, ticks nothing and can be cleared"; "ignores a custom end that is %s"; "custom dates with %s are off"
- AC-13 Phones: the sheet's column page has the same choices and fields; nothing is reported until
  Apply; Apply or Back inside the typing pause keeps a full date just typed; Clear on the page turns
  the column's draft off and hides the fields. Test: "has the same choices and fields, and reports only on Apply"; "Apply and Back inside the typing pause keep a whole date just typed"; "Enter in a field applies the sheet"; "Clear on the page turns the draft off and hides the fields"
- AC-14 Screen readers: the choices are a radio group named by the column; From and To are named by
  their visible labels, inside a group named "Custom dates"; the messages are announced. Checked in the
  accessibility tree. Test: "names the choices by the column, and From and To in a group named Custom dates"
- AC-15 Looks: on touch and at 760px and narrower, each field and choice is at least 44px tall. In both
  palettes, light and dark, the field's text is at least 4.5:1 and its edge 3:1 against the panel. The
  field's `color-scheme` follows its own mode, also in a dark section of a light page, so the browser's
  calendar icon is light on dark. In high-contrast mode the fields have a system-color edge. Test: "has 44px choices and fields at 760px and narrower"; "has 44px choices and fields on a touch screen, in the sheet too"; "draws the fields at 4.5:1 text and a 3:1 edge on the panel, in %s %s"; "gives the fields their own mode's scheme in a section of the other mode"; "the fields keep an edge in a system color"
- AC-16 Fit: in a window 360px tall, the panel with both fields open stays inside the window and
  scrolls inside, and a focused field is scrolled into view. In a 390 by 420px window (the room above
  a phone's keyboard) the sheet's page scrolls, its buttons stay visible, and a focused field is in
  view. Test: "the panel stays inside a short window and scrolls to a focused field"; "the sheet's page scrolls above a phone's keyboard, with its buttons in view"
- AC-17 Sample servers: the stories' server and the example's server work out every preset from their
  made-up today (Last 7 days is today and the 6 days before; Next 7 days is today and the 6 after;
  30 likewise) and custom ranges with both ends included; an unreal end is ignored and an unknown
  preset matches no rows. A story shows a past and a future column. The example's Due column is
  `dates: "future"`. Test: `test/sample-server.test.ts` "counts Last 30 days back and the Next presets
  ahead, …", "keeps custom dates' ends, and either end alone", "ignores an end that isn't a real day, …";
  `test/example.test.ts` "the example server's date filter" ("%s keeps %s to %s, today included, and
  nothing outside", "keeps custom dates' two ends, and either end alone", "ignores an end that isn't a
  real day, …"); `test/catalog/example.check.ts` "loads, searches, filters, selects and switches footers, wide".
- AC-18 Docs: `docs/guidelines/data-table.md` covers the setting, the choices, custom dates, the new
  words and what a server must do, tells servers to check saved values, and no longer says to turn the
  filter off for dates that are mostly ahead; `docs/agent-guide.md` is updated if it mentions date
  filters. `DECISIONS.md` has D-525 to D-537, with D-222 and D-351 marked as amended. `TASKS.md` ticks
  the two date items. `docs/features/data-table-toolbar-strip.md` is `done`. Test:
  `test/guidelines.test.ts` "explains date and number filters: …", `test/package.test.ts`.
- AC-19 The browser's calendar (added by the user after "go"): from the Popover's code, opening the
  calendar, picking a day and moving between months can't count as a press or focus leaving the panel;
  the PR says what Escape does with the calendar open; a press on the field's calendar button leaves
  the panel open, in the same place and at the same scroll. The PR gives steps to try the calendar by
  hand in Chrome and Safari on a Mac and on an iPhone. Test (Chromium, with its real calendar): "opening it, moving through days and months and picking a day keep the panel open"; "Escape closes the calendar alone, and a second Escape the panel"; "Enter and Space on the calendar button open the calendar, not close the panel"; "the calendar opens from the sheet's page too, and the sheet stays". Test (every engine): "a press on a field's calendar button leaves the panel open, in place and unscrolled"; "focus that goes to no element of the page, as to the calendar, keeps the panel open"

## Approach

`Filter.tsx`'s `DatePanel` picks its list from the column's `dates`, and keeps "Custom dates is open"
as its own state, since an empty custom filter is no filter. The two fields share one draft through the
existing `useTyped` (the number filter's pause, commit and reset), with a validity check that reads the
field's own "bad input" flag to tell half-typed from emptied. `DataTable.tsx` and `FilterSheet.tsx` take
the first sort from one shared helper. `datePresets` is merged name by name with the English defaults.
The alternative, applying a typed date only when the field loses focus, lost: a calendar pick wouldn't
apply while the panel is open, and it would differ from the number filter. A date picker of our own is
out (D-126).

## Engine limits

- Only Chromium lets a test open the browser's calendar and says when it's showing (`:open`): the
  calendar's own tests run there. WebKit and the emulated iPhone can't open it, so there a whole date
  set in one step stands in for a pick, and focus leaving for no element of the page for its opening.
  Safari's calendar and the iPhone's wheel are checked by hand (steps in the PR).
- Enter on the field's calendar button opens the calendar (D-537). The table tells by `:open`, which
  only Chromium is known to have on a date field: elsewhere, Enter there may apply and close the panel
  as well. Inside an app's form the table takes Enter itself, and Space opens the calendar.
- No engine can raise an on-screen keyboard: a short window stands in for it.
- The emulated iPhone draws WebKit's desktop date field, not the iOS wheel, which only ever gives
  whole dates.
- WebKit doesn't move to the next part of a date after two digits, as Chromium does: tests move
  between parts with the arrow keys.
- A test can't read the calendar icon's pixels: it checks the field's `color-scheme`.

## Out of scope

- Calendars or date pickers of our own, times of day, more presets, an app's own preset list.
- `min` and `max` limits on the fields.
- Translating the default date summaries: an app replaces the three summary functions.

## Decisions

- D-525 to D-537, in `DECISIONS.md`.

## Tasks

- [x] T1: The setting, the choices and the first sort (AC-1 to AC-3) — `DataTable.tsx`, `Filter.tsx`,
      `FilterSheet.tsx`, `filter-text.ts`, `DateFilter.browser.test.tsx`
- [x] T2: Custom dates in the panel (AC-4 to AC-12, AC-19) — `Filter.tsx`, `filter-text.ts`,
      `data-table.css`, tests
- [x] T3: The sheet, screen readers, looks and fit (AC-13 to AC-16) — `FilterSheet.tsx`,
      `data-table.css`, tests
- [x] T4: Sample servers, stories and the example (AC-17) — `stories/support/sample-server.ts`,
      `stories/components/data-table.stories.tsx`, `examples/basic/src/server.ts`,
      `examples/basic/src/sections/TaskTable.tsx`, `test/sample-server.test.ts`
- [x] T5: Docs and records (AC-18) — `docs/guidelines/data-table.md`, `docs/agent-guide.md`, `TASKS.md`,
      `docs/features/data-table-toolbar-strip.md`, `AGENTS.md` (Watch for), `test/guidelines.test.ts`,
      `test/package.test.ts`. The PR title is a `feat` for `components`, and reports only the result of
      the word check.
