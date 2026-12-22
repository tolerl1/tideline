# A sheet's focus starts on its title

Status: in review

## Goal

A sheet that opens puts focus on its first control. On iPhones that opens a dropdown's system picker
(the example app's Edit sheet, whose first field is a Select), and it puts a focus ring on the details
sheet's first action. Focus should start on the sheet's title.

## Acceptance criteria

- AC-1.1: Given any `Sheet` (foot, centred or `placement="end"`) or `PickerSheet`, when it opens by
  click or Enter, then focus is on its title, and no control in it receives focus at any moment while
  it opens (checked by recording `focusin`), with a Select as the first field too. The title shows no
  focus ring, and isn't a Tab stop. Test: `Sheet.browser.test.tsx` › where focus starts, placed auto and end › starts on the title at …; › starts on the title when a click opens it; `PickerSheet.browser.test.tsx` › starts focus on its title, not a chip
- AC-1.2: Given `role="alertdialog"`, at either placement, when it opens, then focus is on the first
  button in `actions` (Cancel); never on a drawer's ×. Test: `Sheet.browser.test.tsx` › where focus starts › starts a confirmation on its first action, on every opening
- AC-1.3: Given a control the app marked with the HTML `autofocus` attribute, when the sheet opens,
  then focus starts there rather than on the title, at either placement, on the first opening and on
  every reopening. Test: `Sheet.browser.test.tsx` › where focus starts › starts on a field marked autofocus, on the first opening and each reopening, …
- AC-1.4: Given a drawer, when it opens, then its ×'s tooltip isn't shown and the first Escape closes it.
  When any sheet closes (Escape, backdrop, a button), focus goes back to where it was, as today. Test: › a drawer's × has no tooltip on opening, …; › a sheet placed … › moves focus inside when it opens, and back …; › calls onClose once on Escape
- AC-1.5: Given a table's details sheet with `rowActions`, or its filter sheet, when it opens, then focus
  is on its title; the filter sheet's pages still focus their own headings (D-396). The table-patterns
  Edit form (drawer and bottom sheet) and the example app's Edit start on "Edit"; their delete
  confirmations start on Cancel. Test: `StackedLayout.browser.test.tsx` › starts focus on its title, not an action: …; › filter sheet; `table-patterns.browser.test.tsx` › edit; › delete › asks first, with Cancel focused …; `example.check.ts` › starts a task's details and Edit on their titles …
- AC-1.6: The Sheet, table patterns and data table guidelines say where focus starts and how an app
  chooses another place. The Sheet guideline shows the exact code, and says plainly whether React's
  `autoFocus` works in a sheet, which a test checks. The Rename
  story and the example's New task sheet choose their first text field. Test: `guidelines.test.ts` › explain who closes a sheet …; `Sheet.browser.test.tsx` › starts on the title despite React's autoFocus …; `example.check.ts` › adds a task in a sheet …
- AC-1.7: These pass in Chromium, WebKit and the emulated iPhone. Test: `pnpm check`, `pnpm test:webkit`, `pnpm test:iphone`, `pnpm test:catalog:webkit`

## Approach

It's Sheet's default, so the fix is in `Sheet.tsx`. The title gets `tabindex="-1"` (script and the
browser can focus it, Tab can't) and, unless the app marked a control of its own, the `autofocus`
attribute as the sheet opens. The browser itself then starts there, so the dropdown is never touched.
Tried in Chromium, WebKit and the emulated iPhone; a real iPhone's picker can't be checked here. In a
confirmation the first action gets the attribute instead. The drawer's search for a first control goes.
Alternative: focusing the title by script after opening; it lost because the browser would focus the
dropdown first, which could still open the picker.

## Out of scope

- A new `Sheet` prop for the starting place: the `autofocus` attribute already does it.
- `Popover`, which isn't a sheet.

## Decisions

- D-442 A sheet starts focus on its title, without a ring; a confirmation still starts on Cancel. Amends
  D-277, and F16b's rule that Edit starts on its first field. (user)
- D-443 It's Sheet's default, so `PickerSheet`, the navigation's More sheet and every app's sheets change
  too. (user: fix it in Sheet if it's Sheet's default)
- D-444 An app picks another start with the HTML `autofocus` attribute, set through a `ref`, as already
  works; no new prop. The guideline shows the code and says whether React's `autoFocus` works. (agent's
  call; user: the guideline's code and note)
- D-445 The Rename story and the example's New task sheet start on their text field, to show how.
  (agent's call)

## Tasks

- [x] T1: Title focus, confirmation, tests — `src/components/sheet/` (`Sheet.tsx`, `sheet.css`,
      `Sheet.browser.test.tsx`, `PickerSheet.browser.test.tsx`)
- [x] T2: Details, filter and More sheets' tests — `StackedLayout.browser.test.tsx`,
      `BottomNav.browser.test.tsx`
- [x] T3: Patterns, stories, example — `stories/support/table-patterns*.tsx`,
      `stories/components/sheet.stories.tsx`, `examples/basic/src/sections/Tasks.tsx`,
      `test/catalog/example.check.ts`
- [x] T4: Guidelines, AGENTS "Watch for" — `docs/guidelines/{sheet,table-patterns,data-table}.md`

Tests that change on purpose: "starts on the form's first field", "skips hidden controls", "starts on the
first action when the content has no control" and "starts on the panel" (Sheet); the filter sheet's
first-row focus (StackedLayout); Edit's Region focus (table patterns).
