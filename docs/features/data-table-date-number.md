# DataTable, wide layout: date and number filters (F14c2)

Status: in review

## Goal

People narrow a long table to recent rows or to a range of values. This adds a filter to `date`
columns, with the presets Any time, Last 7 days, Last 14 days and This month, and to `number` columns,
with a Min to Max range in the column's unit (D-223). They work like F14c's filters: they apply as you
go, the table only reports them, and the app's server filters (D-219, D-342). It also fixes the endless
scroll stall found in F14c's CI. `DataTable` stays unexported until F15 (D-300).

## Acceptance criteria

- AC-1: Filter buttons for dates and numbers (D-341, D-347, D-354):
  - With `onFiltersChange`, `date` and `number` columns get a filter button too, unless they set
    `filter: false`.
  - With the filter on, the button gets the accent fill and the dot, as a text filter's does, and
    its name says the filter: "Filter Reported, Last 7 days", "Filter Distance, 2–8 mi", "Filter
    Distance, at least 5 mi", "Filter Distance, up to 8 mi". With no `unit`, the numbers stand alone
    ("Filter Distance, 2–8").

  Test: `DataTable.browser.test.tsx` › filters › gives date and number columns a button; › names a
  date or number button with its summary, and marks it with a dot

- AC-2: The date filter (D-351, D-352):
  - Its panel holds a tideline `RadioGroup` (legend hidden: the column's label) with Any time, Last 7
    days, Last 14 days and This month, in that order. Any time is chosen while the filter is off.
    Focus starts on the chosen option when the panel opens.
  - Choosing a preset reports `onFiltersChange({ ...others, reported: { preset: "last7" } })` at
    once (`"last7"`, `"last14"`, `"month"`); choosing Any time removes the column's key. The panel stays
    open, so the arrow keys can move through the choices; Escape or a click outside closes it.
  - A `filters` value from the app shows as the chosen option. An unknown `preset` (such as from an
    old address) leaves no option chosen and the button on, named with the raw preset; choosing Any
    time or Clear filter removes it.

  Test: filters › the date filter reports each choice at once and stays open; › Any time removes
  the date filter; › the date filter follows the app's value; › an unknown preset can be cleared

- AC-3: The number filter (D-353):
  - Its panel holds two fields in a row, named "Minimum distance" and "Maximum distance", with
    placeholders "Min" and "Max", the word "to" between them, and the column's `unit` after them; the
    unit is also each field's description. Focus starts on Min. Both fields use
    `inputMode="decimal"`.
  - Typing in either reports `{ min, max }` as numbers (an empty field's key left out) after the 300ms
    pause; Enter reports at once and closes the panel with focus on its button; closing the panel any
    other way reports pending valid text at once. Both fields empty removes the column's key.
  - A number is, after trimming, an optional minus, digits and at most one decimal point ("5", "-3",
    "2.5", ".5", "0") that's finite once parsed; anything else ("-", "1e3", "0x10", "Infinity", "5 mi",
    a 400-digit string) isn't. 0 counts as set. Min equal to Max is valid. The message appears when
    the typing pauses (300ms), on Enter or on close, never on each keystroke, so typing "-3" doesn't
    say "Enter a number" first; it goes as soon as the text is fixed.
  - Text that isn't a number gets `aria-invalid="true"` on its field and "Enter a number" under the
    row; a Min above the Max marks both fields and says "Min is more than max". Each field's
    `aria-describedby` lists the unit and, while shown, the message. The message sits in a polite live
    region that's always in the panel, so screen readers hear it appear, and the words carry the state
    in high-contrast mode. While invalid, nothing is reported, Enter doesn't close the panel, and
    closing the panel puts both fields back to the filter that's on, throwing away a valid half too
    (deliberately: a half-typed range is never applied).
  - A range from the app with Min above Max shows as given in the fields, marked invalid, and its
    button is on, named with it.
  - Like the text filter, an echo of the last reported value doesn't overwrite newer typing, and Clear
    filter, Clear filters and unmounting cancel a pending report.

  Test: filters › the number filter reports after a pause, at once on Enter, and on close; › Enter
  closes the number panel with focus on its button; › an empty range removes the filter, and 0 counts;
  › tells numbers from other text; › says what's wrong with a range, for screen readers too, and
  reports nothing; › closing an invalid range puts back the filter that's on, valid half and all;
  › keeps typing made while its last range comes back; › Clear filters inside the pause doesn't bring the old range back;
  › unmounting inside the pause reports nothing

- AC-3b: Date and number filters count as on (D-345, D-346): a `{ preset }` with a non-empty preset,
  and a `{ min, max }` with either one a finite number, are on; `{}` and `{ min: undefined }` are off
  and dropped from what's reported. With one on and no rows, the table shows No results, and Clear
  filters reports `{}`; a new date or number filter goes back to page 1. The types
  `DataTableDateFilter` (`{ preset: DataTableDatePreset }`), `DataTableDatePreset` (`"last7" |
  "last14" | "month"`) and `DataTableNumberFilter` (`{ min?: number; max?: number }`) join
  `DataTableFilter` and are exported beside it. Test: filters › a date or number filter shows No
  results and Clear filters clears it; › a new date or number filter goes back to page 1; › drops an
  empty range

- AC-4: Wording (D-354): `filterText` gains `datePresets` (`{ any, last7, last14, month }`: "Any
  time", "Last 7 days", "Last 14 days", "This month"), `min(label)` "Minimum distance", `max(label)`
  "Maximum distance", `minPlaceholder` "Min", `maxPlaceholder` "Max", `rangeTo` "to",
  `between(min, max, unit?)` "2–8 mi", `atLeast(min, unit?)` "at least 5 mi", `upTo(max, unit?)` "up
  to 8 mi", `notANumber` "Enter a number" and `minAboveMax` "Min is more than max". Test: filters ›
  takes its words from filterText (date and number words)

- AC-5: Looks and access (D-254):
  - The preset rows and the number fields are 44px tall at 760px and narrower and on touch screens.
  - The number row fits the panel at its narrowest; in right-to-left text Min comes first on the
    reading side, then "to", Max and the unit.
  - Contrast: the panel's surface is `--popover`, which is `--card` in every palette. The unit and
    "to" use `--muted-foreground` on `--card`, the message `--danger` on `--card`, and an invalid
    field the existing `--danger` border: all listed pairs. No new pair.

  Test: `DataTable.browser.test.tsx` › the filter button's look › has 44px preset rows and number
  fields at 760px and narrower; filters › keeps the number row's order in right-to-left text;
  `touch.browser.test.tsx` (data table date filter: the preset rows' touch and press looks)

- AC-6: The endless scroll stall (from F14c's CI): a request stalls when `onLoadMore` has settled and
  its 500ms landing wait (D-350) ends with the row count unchanged. If the end left view and came back
  while the request stood, the stall ends at once and the table asks again, since the end is near
  (D-355). If the end stayed in view throughout, the table still waits for it to leave and come back
  before asking again, and the end leaving and coming back after the stall still asks again (D-334). A
  promise that never settles is outside this fix. Test: endless scroll › asks again after a stall when
  the end left and came back during the load; › doesn't ask again for a load that brought nothing
  (the end staying in view, then leaving and coming back after the stall)

- AC-7: Storybook and docs:
  - The "Search and filters" story's stand-in server also filters Reported by preset (against a fixed
    made-up "today") and Distance by range.
  - `docs/guidelines/data-table.md`'s "Search and filters" section explains the date and number
    filters, their shapes (`{ preset }`, `{ min, max }`), that the server decides what "This month"
    means in its own time zone, and the new words; "Date and number filters come later" goes.

  Test: `test/catalog.test.ts` › the data-table docs page (Search and filters story);
  `test/guidelines.test.ts` › the data table guideline › explains date and number filters

- AC-8: Records: `DECISIONS.md` has D-351 to D-355; `docs/PLAN.md` ticks F14c2; `TASKS.md` ticks its
  F14c2 entries; `docs/features/data-table-filters.md` is marked `done`. Test: review

## Approach

`Filter.tsx` grows two panels beside the text and checklist ones. The date panel is a `RadioGroup`
whose `onChange` reports at once, like a checklist tick. The number panel keeps both fields' drafts in
one typed value: `useTyped` becomes generic over a draft and a key to compare, so the pause, the echo
rule and cancelling stay in one place; a draft is reported only when it parses. `filterColumn` accepts
`date` and `number` and carries the column's `unit`. `DataTable.tsx`'s `isOn` learns the two new
shapes; page 1, the top of endless scroll, No results and Clear filters then work as they do for any
key. The stall fix records on the standing request that the end left view while it was waiting.

Alternative: the mockup's date list closes the panel when you pick a preset. It lost (D-352): as radio
buttons, the arrow keys move the choice, so closing on each change would shut the panel on the first
arrow key; a list of plain buttons instead would need its own keyboard handling.

## Out of scope

- App-defined presets ("Last 30 days", "This year") and picking dates on a calendar (D-126's no date
  pickers).
- Number formatting by locale and decimal commas; the app can format the summary with `filterText`.
- The phone's filter sheet and chips (F15).

## Decisions

- D-351 to D-355, in `DECISIONS.md`.

## Tasks

- [ ] T1: Records — this doc, `DECISIONS.md`, `docs/PLAN.md`, `TASKS.md`,
      `docs/features/data-table-filters.md`
- [x] T2: Endless scroll stall (AC-6) — `DataTable.tsx`, tests
- [x] T3: Date filter (AC-1, AC-2, AC-3b) — `Filter.tsx`, `DataTable.tsx`, `filter-text.ts`,
      `data-table.css`, tests
- [x] T4: Number filter and wording (AC-3 to AC-5) — `Filter.tsx`, `DataTable.tsx`, `typed.ts`,
      `filter-text.ts`, `data-table.css`, `touch.browser.test.tsx`, tests
- [x] T5: Story and guideline (AC-7) — `stories/components/data-table.stories.tsx`,
      `docs/guidelines/data-table.md`, `test/catalog.test.ts`, `test/guidelines.test.ts`
