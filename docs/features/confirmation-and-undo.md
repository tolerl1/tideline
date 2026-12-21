# Confirmation sheet and Undo focus

Status: in review

## Goal

F16's delete pattern needs two things tideline's components don't do yet. On phones a delete
confirmation should stack its buttons full width, Delete above Cancel (D-251); today every sheet puts
its buttons side by side. And after a toast's Undo, keyboard focus drops to the top of the page,
because the button that had it goes away with the toast. This PR fixes both, and proves that the table
keeps focus when an app removes rows after a sheet opened from the table closes.

## Acceptance criteria

- AC-1: Given a centred or bottom `Sheet` with `role="alertdialog"` and actions Cancel then Delete,
  when the window is 600px wide or less, then the buttons are stacked full width, Delete above Cancel,
  each at least 44px tall, with the pressed look and high-contrast edge every Button has (added to
  `touch.browser.test.tsx`). Any number of actions stacks the same way. Test: `Sheet.browser.test.tsx` › a confirmation (role alertdialog) › stacks its buttons full width at 600px…, › stacks any number of buttons the same way…; `touch.browser.test.tsx` › confirmation sheet scenes
- AC-2: Given the same sheet at 601px and wider, then the buttons sit side by side at the end, Cancel
  first, as today. Test: `Sheet.browser.test.tsx` › a confirmation › keeps its buttons side by side at the end from 601px, Cancel first
- AC-3: Given a sheet without that role, or a drawer (`placement="end"`) with it, at 600px or less, then
  its buttons keep today's layout. Test: `Sheet.browser.test.tsx` › a confirmation › a sheet without the role / a drawer with the role keeps its buttons side by side at 390px
- AC-4: Given the confirmation opens from a button, then focus starts on Cancel, Tab goes Cancel then
  Delete at every width (on phones that's upward on purpose: the DOM order keeps Cancel first), and
  Escape or Cancel gives focus back to the button. Test: `Sheet.browser.test.tsx` › a confirmation › at 390px / 1280px starts on Cancel, tabs to Delete, and gives focus back on Escape and Cancel
- AC-5: Given focus inside a Toast's bar, which it reached from another element, when its action is
  pressed and `onAction` leaves focus in the bar, then focus goes back to that element if it's still on
  the page. Test: `Toast.browser.test.tsx` › gives focus back to where it came from after its action, from the keyboard; › doesn't move focus when where it came from has gone
- AC-5b: Given the same, when `onAction` moves focus itself (to a field, a sheet), then the toast leaves
  focus there. Test: `Toast.browser.test.tsx` › leaves focus where its action put it
- AC-6: Given a `Sheet` opened from a DataTable row's ⋯ menu, from the wide selection bar, from the
  phone select-mode Actions menu, or from the phone details sheet, when the sheet closes and the app
  then removes those rows or only clears the selection (as after a bulk edit), then focus lands in the
  table (a row, select-all, search or Select), never on the page. Tests only, unless a case fails: then
  the fix goes in this PR as its own `fix(components)` commit, named in the PR. Test: `SheetThenRemove.browser.test.tsx` › wide (⋯ Delete; the bar's Delete and Edit) and stacked (select mode's Delete and Edit; the details sheet's Delete). All pass without a table fix; with the rows removed in the same render as the sheet closes, four fail

## Approach

A `sheet.css` rule under `@media (max-width: 600px)` (the sheet's own switch to centred is 601px)
gives `.tl-sheet[role="alertdialog"]:not([data-placement="end"]) > .tl-sheet__actions` a
`column-reverse` direction with stretched items, so the last (main) action is on top and the DOM order
(Cancel first) still decides focus and Tab. The role is the right one for a confirmation anyway, so no
new prop (D-424). Toast remembers the element focus came from when it first enters the bar
(`relatedTarget`) and, after the action, focuses it again if it's still connected and the action left
focus in the bar (D-425). The table's focus keeping (D-316, D-377, D-383, D-406) already covers rows
and bars that go; AC-6 adds tests for the sheet-then-remove order. Considered: a `stackActions` prop
(the user chose the role), and stacking every sheet on phones (changes existing forms).

## Out of scope

- Removing rows in the same render that closes the sheet: the browser can't give focus back to a
  button that's already gone. F16b's guideline says to close first, then remove.
- A way to reach the toast from the keyboard other than Tab.

## Decisions

- D-423 Every published-component change F16 needs goes first in its own small `feat(components)` PR
  with tests; F16 itself is docs: stories, the guideline and the example app. (user)
- D-424 A centred or bottom Sheet with `role="alertdialog"` stacks its actions full width at 600px and
  narrower, the last one on top. (user: the role; agent's call: the details)
- D-425 After its action, a Toast gives focus back to where it came from, if that's still on the page
  and the action didn't move focus itself. (agent's call)

## Tasks

- [x] T1: stacked confirmation buttons, with tests and the sheet guideline's Confirmation section —
      `src/components/sheet/sheet.css`, `Sheet.browser.test.tsx`,
      `src/components/touch.browser.test.tsx`, `docs/guidelines/sheet.md`,
      `stories/components/sheet.stories.tsx`
- [x] T2: Toast focus return, with tests and a line in the guideline — `src/components/toast/Toast.tsx`,
      `Toast.browser.test.tsx`, `docs/guidelines/toast.md`
- [x] T3: the table keeps focus after a sheet then a removal — `DataTable.browser.test.tsx`,
      now in `SheetThenRemove.browser.test.tsx`; no `DataTable.tsx` change was needed
- [x] T4: bookkeeping — `docs/PLAN.md`, `TASKS.md`, `DECISIONS.md`
