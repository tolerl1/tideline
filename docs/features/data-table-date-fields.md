# DataTable Custom dates with DateField

Status: building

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
  they're the device's field. Test: TBD
- AC-2: Phones and tablets are unchanged. The existing From and To tests pass on the device's field with the
  same expectations. Test: `DateFilter.browser.test.tsx`, whole
- AC-3: With both dates set, either calendar fills both ends and shades the days between. With one set, only
  that day is marked. An empty To opens on From's month, and an empty From on today's. Test: TBD

**Applying dates in the panel**

- AC-4: A picked day, Today, Clear, or typed text that's been left applies after the table's usual 300ms
  pause, and the panel stays open. A preset or Clear filter pressed during the pause wins. Test: TBD
- AC-5: With the calendar open, Enter applies the date and closes only the calendar. With it closed, Enter
  applies and closes the panel. Neither sends a form around the table, and Enter inside the calendar never
  closes the panel. Test: TBD
- AC-6: Escape closes the calendar first, then the panel or sheet. A press outside the panel closes both.
  Using the calendar never closes the panel or sheet. Test: TBD

**Applying dates in the sheet**

- AC-7: Every change waits for Apply, which reports once. With the calendar closed, Enter does the same as
  Apply. Apply stays on the page while a date is wrong, and Back drops the wrong edit. Test: TBD

**Wrong dates**

- AC-8: Text that isn't a date shows "Enter a date like 12/28/2026" under its field. Neither field applies
  anything until it's fixed, emptied or put back; then a waiting date applies. Test: TBD
- AC-9: From after To marks both fields, shows one "From is after To" message, and applies nothing. Neither
  calendar blocks days because of the other field. Test: TBD
- AC-10: Closing the panel applies a finished date once. If either date is wrong, it drops both edits and
  keeps the filter that was on. Test: TBD
- AC-11: One press on Clear filter, or on the other field, still works when a message appears and moves
  things down. Test: TBD

**Language and words**

- AC-12: `DataTable` gets an optional `dateOptions={{ locale, today, weekStartsOn }}`. `locale` sets the
  typed order, the fields, and the month names and day order in the built-in summaries; joining words such
  as "to" still come from `filterText`. `today` sets the calendar's dot, its Today button, and which year the
  summaries leave out. Without the prop, dates stay in US English and use the device's day. Tested in British
  English and German. Test: TBD
- AC-13: `filterText.dateField` replaces any of the field's or calendar's words. `datePlaceholder` also shows
  on computers. Existing `filterText` objects still compile. Test: TBD

**Access, looks and docs**

- AC-14: Screen readers hear From and To inside "Custom dates", and calendars named "Choose a date, From" and
  "Choose a date, To". Test: TBD
- AC-15: Dates are never cut off, and messages never widen the panel. Contrast holds in both palettes, light
  and dark, in a dark section of a light page, and in high-contrast mode, including for wrong dates. Short
  windows, right-to-left and 44px touch sizes work in the panel and the sheet. Test: TBD
- AC-16: The example, its checks, the story and `data-table.md` use the new fields. Test: TBD

## Approach

`DatePanel` in `Filter.tsx` draws `DateField` and keeps its shared draft and pause. It checks for wrong text
just after a key press and whenever a field is left. `DateField` itself changes only if that proves
unreliable. One PR: the fields without `dateOptions` would read British dates in US order.

## Out of scope

- Picking a whole range in one calendar, `min` and `max` limits, custom date formats.
- `locale` for the rest of the table, and softer panel outlines.

## Decisions

D-592 to D-597 in `DECISIONS.md`.

## Tasks

- [x] T1: Doc, decisions, plan, and an outdated line in `AGENTS.md`
- [ ] T2: Fields in the panel and sheet — `Filter.tsx`, `FilterSheet.tsx`, `typed.ts`, `data-table.css`
- [ ] T3: `dateOptions` and the words — `DataTable.tsx`, `filter-text.ts`, `days.ts`, `src/index.ts`
- [ ] T4: Tests for computers, and existing tests moved to the device's field
- [ ] T5: Story, example and guideline
- [ ] T6: `pnpm check`, review, pictures and the PR
