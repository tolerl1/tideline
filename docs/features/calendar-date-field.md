# Calendar and DateField

Status: in review

## Goal

On a Mac, Safari's empty date field shows today's date in gray, has no calendar icon, and its calendar
can't be styled, so an unused field looks filled in. tideline gets a date picker of its own for
computers: `Calendar`, a month that works anywhere, and `DateField`, a text box that opens it. Phones
and tablets keep the device's picker. `Calendar` comes first, then `DateField`; a third PR with its own
doc moves the table's Custom dates to `DateField`.

## Props

Every value is plain `YYYY-MM-DD` text with no time or time zone; `""` is no date.

`Calendar` (also every native `<div>` prop):

| Prop                                       | What it does                                                                        |
| ------------------------------------------ | ----------------------------------------------------------------------------------- |
| `value`, `defaultValue`, `onChange(value)` | The chosen day, controlled or kept. Clear reports `""`.                             |
| `min`, `max`                               | The earliest and latest days that can be picked.                                    |
| `rangeStart`, `rangeEnd`                   | Shades the days between them and fills both ends. Display only.                     |
| `defaultMonth`                             | A day in the month to show first when there's no value. Today's month otherwise.    |
| `today`                                    | The day marked as today and picked by Today. The device's own day unless set.       |
| `weekStartsOn`                             | `0` (Sunday, the default) to `6`.                                                   |
| `locale`                                   | Month and weekday names and spoken dates. `"en-US"` unless set, never the device's. |
| `text`                                     | Any of: `previousMonth`, `nextMonth`, `clear`, `today`, `isToday`, `inRange`.       |

`DateField` takes all of the above, and:

| Prop                | What it does                                                                            |
| ------------------- | --------------------------------------------------------------------------------------- |
| `placeholder`       | "Choose a date" unless set.                                                             |
| `formatDate(value)` | What a chosen day shows as. The locale's "Dec 28, 2026" form unless set.                |
| `parseDate(text)`   | Reads edited text first: returns a `YYYY-MM-DD` day, or `null` to leave it to tideline. |
| `text`              | Also: `openCalendar`, `dialog`, `invalid(example)`, `tooEarly(min)`, `tooLate(max)`.    |

and, as on `Input`: `name`, `form`, `required`, `disabled`, `id`, `ref` (the visible field), `className`,
`aria-label`, `aria-describedby`, `aria-invalid`, `onFocus`, `onBlur`.

## Acceptance criteria

"A computer" is the rule in AC-1. The default Chromium run is one; tests make a touch device with
`setTouch`, and an iPhone, iPad or Android by stubbing what the rule reads.

**Which field**

- AC-1: Given a device whose main pointer is precise and can hover, and that isn't an iPhone or iPad
  (`-webkit-touch-callout`) or Android (its browser's name), `DateField` draws tideline's text box. Any
  other device gets `Input type="date"` with the same value, `name`, `min`, `max`, `required`,
  `disabled`, placeholder words and `Field` wiring, so the words, icon and Reset fix are Input's own.
  It's decided once, when the field mounts. Test: `DateField.browser.test.tsx` › which field a device gets (AC-1)
- AC-2: Given the device's field, a pick or a clear calls `onChange` once with the `YYYY-MM-DD` text,
  `name` submits it, and `ref`, `id`, `onFocus`, `onBlur` and `aria-*` reach the `<input>`. A controlled
  `value` and a `defaultValue` are passed on as they are, so each behaves as Input's does, Reset
  included (D-547, D-548). A date outside `min` or `max` that the device lets through is reported as
  given, and the browser's own validation marks it. Test: `DateField.browser.test.tsx` › the device's field (AC-2, AC-3)
- AC-3: Given the device's field, no tap, focus or key opens tideline's calendar, and the field is never
  a text box (so no keyboard): no `Calendar` is in the page. Test: `DateField.browser.test.tsx` › the device's field (AC-2, AC-3); `test/catalog/example.check.ts` › draws Due in the New task sheet as the device's picker field on a touch screen
- AC-4: Given a page drawn by a server (`renderToString`), the HTML is the device's field, never touches
  `window` or `document`, and hydrates with no warning. On a computer it then becomes tideline's field
  with the same value. Until then, on a computer, an empty one shows the placeholder words and the
  calendar icon, not the browser's own empty text. Test: `DateField.browser.test.tsx` › a page a server drew (AC-4); `test/date-field-server.test.ts`

**Calendar**

- AC-5: With a mouse the calendar is 222px wide, with 28px days, arrows, Clear and Today, whatever the
  window's width. On `pointer: coarse` these are 44px tall and the calendar is up to 334px wide. In a
  narrower box the columns narrow to fit and nothing is cut off, down to a card on a 320px screen
  (columns about 32px wide there). The month and year are centered text between two arrow buttons, the
  only buttons for changing month. The edge is `--border`; no lines inside. Test: `Calendar.browser.test.tsx` › size and parts (AC-5)
- AC-6: February 2026, April 2026 and August 2026 show 4, 5 and 6 rows from Sunday. February 2024 has a
  29th and 2026 doesn't. With `weekStartsOn={1}` the first column is Monday. Neighboring months' days
  fill the first and last rows. Test: `Calendar.browser.test.tsx` › months (AC-6); `test/days.test.ts` › lays a month out in 4, 5 or 6 weeks, knows leap years
- AC-7: Picking a day, in this month or a neighboring one, reports it once. Today reports today. Clear
  reports `""`, and is disabled with no value. After a pick, Today or a new `value`, the calendar shows
  the chosen day's month; after Clear it stays on the month shown. Test: `Calendar.browser.test.tsx` › picking (AC-7)
- AC-8: A day before `min` or after `max` can't be picked or focused. Today is disabled when today is
  outside them, and an arrow is disabled when its whole month is. When the day that would take focus is
  outside them, the calendar shows and focuses the nearest allowed day. Test: `Calendar.browser.test.tsx` › earliest and latest days (AC-8)
- AC-9: Today has a dot, the chosen day has the `--accent` fill, and with `rangeStart` and `rangeEnd`
  both ends are filled and the days between are shaded with square corners. No day is red. Test: `Calendar.browser.test.tsx` › marks (AC-9)
- AC-10: In a time zone where a midnight is skipped (Node, with `TZ` set to one), every day of that
  month shows once, in the right column, and picking each reports its own date. Test: `test/days.test.ts` › in %s, where %s had no midnight, every day of the month is there once, in its column; reads the device's own day from its clock
- AC-11: Keys in the grid: arrows move a day or a week (Left and Right swap in right-to-left). Home and
  End go to the week's first and last day. Page Up and Page Down change month and keep the day, or the
  month's last. Enter and Space pick. Moving past a month's edge shows the next month. The grid is one
  Tab stop. Test: `Calendar.browser.test.tsx` › keys (AC-11)
- AC-12: For screen readers (the grid of WAI-ARIA's "Date Picker Dialog" pattern): the days are a `grid`
  named by the month, and column headings carry full weekday names. Each day's name is its full date,
  such as "Monday, December 28, 2026", plus "today" and "in range" where true. The chosen day and a
  range's ends are `aria-selected`, and today is `aria-current="date"`. The month title is a polite
  live region, so a month change is announced. Test: `Calendar.browser.test.tsx` › screen readers (AC-12)

**DateField on a computer**

- AC-13: Empty, it shows "Choose a date" and a calendar button named "Open the calendar". A click
  anywhere in the box opens the calendar and leaves focus in the box, where typing still works. Tab into
  the field doesn't open it. Test: `DateField.browser.test.tsx` › opening the calendar (AC-13, AC-14)
- AC-14: Down arrow moves focus into the calendar, opening it first if needed: to the chosen day, else
  today (or `defaultMonth`'s day). The button opens it the same way, closes it when it's open, and says
  which with `aria-expanded`. The calendar is a dialog named by `text.dialog` and the field's label,
  such as "Choose a date, Due". Test: `DateField.browser.test.tsx` › opening the calendar (AC-13, AC-14)
- AC-15: Picking a day, Today or Clear sets the value, closes the calendar and puts focus back in the
  field, which then shows "Dec 28, 2026". Test: `DateField.browser.test.tsx` › picking (AC-15)
- AC-16: Typing 12/28/2026, 12/28, 12/28/26, Dec 28, Dec 28 2026, December 28, 2026, 28 Dec 2026 or
  2026-12-28, then Enter or leaving the field, reports that day once, and the text becomes
  "Dec 28, 2026". While typing, nothing is reported: an open calendar only moves to the month the text
  reads as. Without a year it's the nearest of last, this and next year's. An emptied field reports
  `""`. Test: `DateField.browser.test.tsx` › typing a date (AC-16); `test/typed-dates.test.ts` › the forms a date is typed in (AC-16)
- AC-17: Month names are read in the locale's language, day before or after the month. Shown, then typed
  back, every day of a year reads as itself in en-US, en-GB, de-DE, fr-FR, es-ES and ja-JP. Test: `test/typed-dates.test.ts` › a date read back from what the field shows, the locale's order and names; `DateField.browser.test.tsx` › another language (AC-17, AC-20)
- AC-18: Text that isn't a real date (13/45, Feb 30, words) shows "Enter a date like 12/28/2026" under
  the field on Enter or on leaving it. It marks the field invalid, reports nothing and keeps the app's
  value; "2/30" typed key by key reports nothing at any point. A date outside `min` or `max` does the
  same with "Enter Dec 1, 2026 or later" or "…or earlier". Test: `DateField.browser.test.tsx` › text that isn't a date (AC-18, AC-19); `test/typed-dates.test.ts` › text that isn't a real date (AC-18)
- AC-19: The message is part of the field's description, after a `Field`'s hint and error, and is
  announced. Where the browser validates a form, it won't submit while the message shows; a
  `noValidate` form asks `checkValidity()` itself, and the guideline says so. Fixing or emptying the
  text, a pick, Clear, Today, a form's reset or a new `value` removes the message and the block. Test: `DateField.browser.test.tsx` › text that isn't a date (AC-18, AC-19)
- AC-20: With `locale="en-GB"` and no other prop changed: typed 1/2 is 1 February, the field shows
  "1 Feb 2026", names and spoken dates are British, and the message says "Enter a date like
  28/12/2026". Test: `DateField.browser.test.tsx` › another language (AC-17, AC-20); `test/typed-dates.test.ts` › the example a message gives (AC-18, AC-20)
- AC-21: The field always reads back what it shows. With any `formatDate`, even one tideline can't read
  (such as "Week 52, Monday"), focusing and leaving the field, or pressing Enter, without changing the
  text reports no change and shows no message, also after typing and undoing it. Changed text goes to
  the app's `parseDate` first, then to tideline's reading. Test: `DateField.browser.test.tsx` › the field reads back what it shows (AC-21)
- AC-22: The calendar opens 4px below the field at its start edge, or at its end edge if that keeps it
  inside the popover panel or dialog the field is in (or the window). It opens above when there's no
  room below, and beside when there's room for neither. Room is judged for six weeks, so it doesn't
  jump between months. In a window too small for any of these it stays inside the window and scrolls
  within itself. Opening, picking, changing month and closing never change any scroll position. Test: `DateFieldPopup.browser.test.tsx` › where the calendar opens (AC-22)
- AC-23: Escape with the calendar open closes only the calendar and puts focus in the field, inside a
  `Popover` and inside a `Sheet`; a second Escape closes those as usual. A press outside the field and
  calendar closes the calendar. Tab past the calendar's last button closes it and moves on. Test: `DateFieldPopup.browser.test.tsx` › what closes the calendar (AC-23)
- AC-24: With focus in the field and the calendar open, Tab and Shift+Tab close it and move on, and
  Enter takes the text and closes it without sending a form. With the calendar closed, Enter takes the
  text and a form submits as usual. Test: `DateField.browser.test.tsx` › keys in the field (AC-24)
- AC-25: Inside a `Popover` and inside a `Sheet`, clicks and focus in the calendar never close the panel
  or sheet, and the calendar draws above both, uncut by their edges. Test: `DateFieldPopup.browser.test.tsx` › inside a panel and a sheet (AC-25)
- AC-26: Forms: `name` submits the `YYYY-MM-DD` value, never the shown text. A form's reset puts back
  `defaultValue`. `required` and empty blocks submit where the browser validates. `disabled` greys the
  field, opens nothing and submits nothing. Inside a `Field`, the label names the box, hint and error
  describe it, an error marks it invalid, and `required` marks it required. Test: `DateField.browser.test.tsx` › in a form (AC-26, AC-32); `disabled.browser.test.tsx`
- AC-32: The text box turns off the browser's autofill, autocorrect, capitalizing and spelling marks
  (`autocomplete`, `autocorrect`, `autocapitalize`, `spellcheck`), so the browser's list of past entries
  never covers the calendar; each stays as the app sets it when it sets one. Test: `DateField.browser.test.tsx` › in a form (AC-26, AC-32)

**Everywhere**

- AC-27: Every text and state is at least 4.5:1 (the today dot and focus rings 3:1) in both palettes,
  light and dark. That covers days of this month and of neighboring months, at rest, on hover, pressed,
  chosen and in a range; disabled words are excepted. The pairs are in `test/token-names.ts` and
  `color.md`. Test: for `Calendar`: `Calendar.browser.test.tsx` › contrast and states; for `DateField`: `DateFieldPopup.browser.test.tsx` › looks and contrast (AC-27, AC-28)
- AC-28: High-contrast mode shows the chosen day, the range, today, focus and the calendar's edge in
  system colors. Right-to-left mirrors the arrows and the grid. Under reduced motion nothing animates.
  Hover looks are inside `(hover: hover)`, every button has a pressed look, and a nested `data-theme`
  gets its own colors. Test: for `Calendar`: `Calendar.browser.test.tsx` › contrast and states, high-contrast mode, keys › in a right-to-left page; `test/hover.test.ts`; for `DateField`: `DateFieldPopup.browser.test.tsx` › looks and contrast, high-contrast mode, where the calendar opens › in rtl text; `test/hover.test.ts`
- AC-29: Storybook has a Calendar page and a DateField page (Forms) with made-up content, and guidelines
  `calendar.md` and `date-field.md` exist and are linked. `choosing.md`, `input.md`, `not-included.md`,
  `docs/agent-guide.md`, the README's table, `AGENTS.md` and `docs/PLAN.md` say tideline has a date
  picker. Test: for `Calendar`: `test/catalog.test.ts`, `test/guidelines.test.ts`, `test/docgen.test.ts`, `test/catalog/docs-pages.check.ts`; for `DateField`: the same four files
- AC-30: The example's Overview has a "Due on" `Calendar` that lists the tasks due on the picked day; it
  starts on the example's fixed today and says so when nothing is due. Its Due field is a `DateField`
  with the same `today`, and New task (a `noValidate` form) doesn't save while Due's text isn't a date.
  Test: for `Calendar`: `test/catalog/example.check.ts` › Overview's Due on card (AC-30); for `DateField`: `test/catalog/example.check.ts` › draws Due there as a text box with tideline's calendar on a computer, doesn't save while Due isn't a date
- AC-31: `Input type="date"` and `DataTable` are unchanged: their tests pass untouched. Test: the untouched `Input.browser.test.tsx` and `data-table/*.browser.test.tsx`

## Approach

The date math is a small module that counts plain calendar days, never local midnights, with Node
tests. `Calendar` is a grid of buttons over it. `DateField` on a computer is a text `<input>`, a hidden
`<input>` that carries `name`, an icon button, and the calendar as a native popover inside the field's
own element. Nested there, a `Popover` or `Sheet` around it counts it as its own content, and nothing
clips it. Its place is measured in script, because "stay inside the panel" needs the panel's edge.
Names, formats and typed order come from the browser's `Intl.DateTimeFormat` for `locale`. A server
draws `Input type="date"`, and a computer swaps it before the first paint in a page the browser draws.
The alternative, drawing the text box first and swapping on phones, would show a keyboard to a phone
tapped before the script runs.

## Out of scope

- The table (its own PR and doc): From and To as `DateField`s with one shared range, "From is after
  To", Enter and Escape in the panel, the phone sheet, and new optional `filterText` words.
- Picking a range in one calendar, two months side by side, a list of months or years, jumping by year,
  times of day, softer outlines on other panels and menus.
- Days an app turns off one by one, typed words such as "today", and an `open` prop.
- Changing `Input type="date"`.

## Decisions

D-561 to D-591 in `DECISIONS.md`.

## Tasks

PR 1, `Calendar` (AC-5 to AC-12, its share of AC-27 to AC-31):

- [x] T1: This doc, D-561 to D-578, F18a to F18c in `docs/PLAN.md` with "date pickers" out of Not doing,
      `AGENTS.md`, `not-included.md`, `docs/features/sheet-actions-gap.md` to `done`
- [x] T2: Day math and names — `src/components/calendar/days.ts`, `test/days.test.ts`
- [x] T3: `Calendar` — `src/components/calendar/Calendar.tsx`, `calendar.css`,
      `Calendar.browser.test.tsx`, `src/index.ts`, `src/components.css`
- [x] T4: Shared checks: touch, pressed looks, high-contrast mode and contrast are in
      `Calendar.browser.test.tsx` itself, and `test/hover.test.ts` reads every stylesheet. No new contrast
      pair was needed: `test/token-names.ts` already has each one the calendar uses
- [x] T5: Its story page, `docs/guidelines/calendar.md`, `choosing.md`, `docs/agent-guide.md`,
      `guideline-links.ts`, `.storybook/main.ts`, `README.md`, and the "Due on" card —
      `examples/basic/src/sections/Overview.tsx`
- [x] T6: `pnpm check`, review, pictures (computer and phone, light and dark) and the PR, titled
      `feat(components): …`, with the word check's result only (the check isn't in the repo: the owner
      runs it)

PR 2, `DateField` (AC-1 to AC-4, AC-13 to AC-26, AC-32, the rest of AC-27 to AC-31):

- [x] T7: Reading typed dates — `days.ts`, `test/typed-dates.test.ts`
- [x] T8: `DateField` on a computer — `src/components/calendar/DateField.tsx`, `date-field.css`,
      `DateField.browser.test.tsx`
- [x] T9: The device's field and the server — `DateField.tsx`, `date-field.css` (`field.css` is
      untouched), `test/date-field-server.test.ts`
- [x] T10: Shared checks: `disabled.browser.test.tsx`, and `DateFieldPopup.browser.test.tsx` for contrast
      and high-contrast mode. The field's looks are `Input`'s, which the shared tests already cover
- [x] T11: Its story page, `docs/guidelines/date-field.md`, `choosing.md`, `input.md`,
      `not-included.md`, `docs/agent-guide.md`, `README.md`, and the Due field —
      `examples/basic/src/sections/Tasks.tsx`
- [x] T12: `pnpm check`, review, pictures and the PR, as T6
