# DataTable Custom dates with DateField

Status: in review

## Goal

On a computer, the table's From and To become `DateField`s: type a date, or pick it from tideline's
calendar with the range shaded. Phones and tablets keep the device's own picker. Part 3 of 3 (F18c), after
`calendar-date-field.md`.

## Acceptance criteria

"Panel" is a column's filter panel. "Sheet" is "Filter and sort", shown in narrow boxes. "Computer" and "the
device's field" are as in `calendar-date-field.md`. Tests are in
`src/components/data-table/DateFilterFields.browser.test.tsx` unless named otherwise.

**Fields**

- AC-1: On a computer, From and To are `DateField` text boxes in both the panel and the sheet. Elsewhere
  they're the device's field. Test: "are DateFields in the %s, empty at first"; "are the device's own on a touch screen"
- AC-2: Phones and tablets are unchanged. The existing From and To tests pass on the device's field with the
  same expectations. Test: `DateFilter.browser.test.tsx`, whole
- AC-3: With both dates set, either calendar fills both ends and shades the days between. With one set, only
  that day is marked. An empty To opens on From's month, and an empty From on today's. Test: "shade the range in both calendars, and mark one end alone"; "open an empty From on today's month, whatever To is"

**Applying dates in the panel**

- AC-4: A picked day, Today, Clear, or typed text that's been left applies after the table's usual 300ms
  pause, and the panel stays open. A preset or Clear filter pressed during the pause wins. Test: "applies a pick, Today and Clear, with the panel open"; "applies typed text on leaving the field, never while typing"; "a preset or Clear filter pressed during the pause wins"
- AC-5: With the calendar open, Enter applies the date and closes only the calendar. With it closed, Enter
  applies and closes the panel. Neither sends a form around the table, and Enter inside the calendar never
  closes the panel. Test: "Enter takes the date and closes the calendar first, then the panel"
- AC-6: Escape closes the calendar first, then the panel or sheet. A press outside the panel closes both.
  Using the calendar never closes the panel or sheet. Test: "Escape closes the calendar, then the panel"; "the calendar's own presses keep the panel, and a press outside closes both"; "Enter closes the calendar, then applies; Escape closes the calendar, then the sheet"

**Applying dates in the sheet**

- AC-7: Every change waits for Apply, which reports once. With the calendar closed, Enter does the same as
  Apply. Apply stays on the page while a date is wrong, and Back drops the wrong edit. Test: "waits for Apply, which reports once"; "Enter closes the calendar, then applies; …"; "stays on Apply and Enter with %s, and Back drops it"

**Wrong dates**

- AC-8: Text that isn't a date shows "Enter a date like 12/28/2026" under its field. Neither field applies
  anything until it's fixed, emptied or put back; then a waiting date applies. Test: "hold back the other field's date until the text is %s"; "a waiting date applies when the text is put back as it was"; "Enter stays in the panel, and another choice drops the text"
- AC-9: From after To marks both fields, shows one "From is after To" message, and applies nothing. Neither
  calendar blocks days because of the other field. Test: "a From after To marks both, says so once and applies nothing until it's fixed"
- AC-10: Closing the panel applies a finished date once. If either date is wrong, it drops both edits and
  keeps the filter that was on. Test: "closing the panel applies a finished date once"; "closing the panel with %s drops both edits"
- AC-11: One press on Clear filter, or on the other field, still works when a message appears and moves
  things down. Test: "one press on Clear filter works as the message appears"; "one long press on Clear filter works as From is after To appears"; "one press on the other field opens its calendar as the message appears"

**Language and words**

- AC-12: `DataTable` gets an optional `dateOptions={{ locale, today, weekStartsOn }}`. `locale` sets the
  typed order, the fields, and the month names and day order in the built-in summaries; joining words such
  as "to" still come from `filterText`. `today` sets the calendar's dot, its Today button, and which year the
  summaries leave out. Without the prop, dates stay in US English and use the device's day. Tested in British
  English and German. Test: "reads and writes days as %s does"; "takes the app's today and first weekday"; "writes the sheet's row and the chip in the app's language"
- AC-13: `filterText.dateField` replaces any of the field's or calendar's words. `datePlaceholder` also shows
  on computers. Existing `filterText` objects still compile. Test: "takes the field's and calendar's words from filterText"; `DateFilter.browser.test.tsx` "an app's older words still compile, …"

**Access, looks and docs**

- AC-14: Screen readers hear From and To inside "Custom dates", and calendars named "Choose a date, From" and
  "Choose a date, To". Test: "are named, with their calendars, inside Custom dates"
- AC-15: Dates are never cut off, and messages never widen the panel. Contrast holds in both palettes, light
  and dark, in a dark section of a light page, and in high-contrast mode, including for wrong dates. Short
  windows, right-to-left and 44px touch sizes work in the panel and the sheet. Test: "looks": all of them; touch sizes in `DateFilter.browser.test.tsx` "has 44px choices and fields on a touch screen, in the sheet too"
- AC-16: The example, its checks, the story and `data-table.md` use the new fields. Test: `test/catalog/example.check.ts` "loads, searches, filters, selects and switches footers, wide"; `test/guidelines.test.ts` "explains date and number filters: …"

## Approach

`DatePanel` in `Filter.tsx` draws `DateField` and keeps its shared draft and pause. It checks for wrong text
just after a key press and whenever a field is left. `DateField` changes in one way: a message
drawn by a press elsewhere takes no room until the press is over (AC-11, D-598). One PR: the fields without `dateOptions` would read British dates in US order.

## Out of scope

- Picking a whole range in one calendar, `min` and `max` limits, custom date formats.
- `locale` for the rest of the table, and softer panel outlines.

## Decisions

D-592 to D-598 in `DECISIONS.md`.

## Tasks

- [x] T1: Doc, decisions, plan
- [x] T2: Fields in the panel and sheet — `Filter.tsx`, `FilterSheet.tsx`, `typed.ts`, `data-table.css`
- [x] T3: `dateOptions` and the words — `DataTable.tsx`, `filter-text.ts`, `days.ts`, `src/index.ts`
- [x] T4: Tests for computers, and existing tests moved to the device's field
- [x] T5: Story, example and guideline
- [x] T6: `pnpm check`, review, pictures and the PR
