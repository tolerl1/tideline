# Data table patterns

Status: in review

## Goal

DataTable leaves deleting and editing to the app (D-221). Apps need a worked example of doing both
well: delete with a confirmation and Undo (D-251), and one edit form for any number of rows (D-252).
This adds them as stories, a guideline linked from DataTable's, and real use in the example app. Docs
only; it builds on F16a (D-423).

## Acceptance criteria

- AC-1: Given 2 rows selected in the Delete story (wide), when Delete is chosen in the selection bar,
  then a confirmation (`role="alertdialog"`) titled "Delete 2 trails?" with "You can undo this right
  after it's deleted." opens with Cancel focused. One row, from ⋯ or the bar, reads "Delete this
  trail?", and the toasts below say "Trail deleted" and "1 trail updated". Test: `stories/support/table-patterns.browser.test.tsx` › delete › asks first, with Cancel focused, for the rows in the bar or one row's ⋯; › the words › say one trail apart from many
- AC-2: Given that confirmation, when Cancel or Escape is pressed, then nothing is deleted, the
  selection stays and focus is back on the button that opened it. Test: `stories/support/table-patterns.browser.test.tsx` › delete › Cancel / Escape deletes nothing, keeps the selection and gives focus back
- AC-3: Given that confirmation, when Delete is pressed, then it closes, the rows leave the table, the
  selection clears, a Toast reads "2 trails deleted" with Undo, and focus is in the table. Test: `stories/support/table-patterns.browser.test.tsx` › delete › removes the rows, clears the selection, offers Undo and keeps focus in the table
- AC-4: Given that Toast, when Undo is pressed, then the rows come back in their places, unselected,
  and focus goes back to the row it was on before the toast. The story holds the server delete until the
  toast goes without Undo (D-427). Test: `stories/support/table-patterns.browser.test.tsx` › delete › Undo brings the rows back in their places, unselected, with focus back where it was (focus goes back into the row it was on: the element before the toast in Tab order is in that row); › deletes for good once the toast goes without Undo
- AC-4b: Given a delete's toast still showing, when a second delete or an edit replaces it, then the
  first delete is carried out (its Undo is gone, and the guideline says so). Test: `stories/support/table-patterns.browser.test.tsx` › delete › carries out a delete when a second delete / an edit replaces its toast
- AC-5: Given 3 selected rows in the Bulk edit story, when Edit is chosen, then a form titled "Edit"
  opens, as a drawer on wide screens and a bottom sheet at 600px and narrower (D-426), with focus on its
  first field and the hint "Only the fields you change are saved. "Mixed" means the rows have different
  values." (only for two or more rows, D-429); fields where the rows share a value show it, and the
  others show "Mixed". From a row's ⋯, the same form, titled "Edit", shows that row's values, without
  the hint. After Save, focus is in the table. Test: `stories/support/table-patterns.browser.test.tsx` › edit › opens one drawer titled Edit, with the hint and Mixed where the rows differ; › is the same form for one row, with its values and no hint; › saves only the changed field… with focus in the table; › on a phone › edits from select mode's Actions in a bottom sheet
- AC-6: Given that form, when one field is changed and Save pressed, then only that field is saved
  (the story's save gets just it), the rows show the new value, the selection clears and a Toast reads
  "3 trails updated"; Save with nothing changed saves nothing and reads "Nothing changed". Cancel or
  Escape saves nothing and keeps the selection. A "Mixed" field typed in and cleared again, or a text
  field left empty, saves nothing for that field. Test: `stories/support/table-patterns.browser.test.tsx` › edit › saves only the changed field…; › saves nothing when nothing changed, or a Mixed field was typed in and cleared; › saves nothing for a text field left empty; › Cancel / Escape saves nothing and keeps the selection
- AC-7: Given the stories at 390px wide, then the table is stacked, Delete and Edit work from select
  mode's Actions, and the confirmation shows Delete above Cancel. Test: `stories/support/table-patterns.browser.test.tsx` › on a phone › deletes from select mode's Actions, with Delete above Cancel; › edits from select mode's Actions in a bottom sheet
- AC-8: Given Storybook, then the guideline shows as Guidelines › Table patterns with both stories, the
  stories are also on DataTable's page, and `data-table.md` links to it. Test: `test/guidelines.test.ts` › the table patterns guideline (F16b) › is linked from DataTable's, and shows both stories on its own page; the existing guideline-link and catalog checks
- AC-9: Given the example app's Tasks section, when 2 tasks are deleted, then they go with an Undo
  toast and Undo brings them back; when 2 tasks are edited together, only the changed field is saved.
  Test: `test/catalog/example.check.ts` › Tasks › deletes two tasks with Undo, and edits two together, saving only what changed

## Approach

The two patterns are small app-side components in `stories/support/table-patterns.tsx`: a delete
confirmation (a `Sheet` with `role="alertdialog"` and a danger Delete) and an edit form (a `Sheet`
whose placement follows a `(max-width: 600px)` media query: `end` on wide screens, `auto` on phones).
Two stories on DataTable's page use them, and show again on the guideline page. Rows go only once the
confirmation has closed, so the table keeps focus (F16a). "Mixed" is an empty field with "Mixed" as its
placeholder (Input) or a first "Mixed" option (Select) that's only there while the rows differ. The
example app gets Delete and Edit as row and selection actions, with its own copy of the same few lines
against its fake server. Considered: exporting these as components (D-261 says no new component).

## Out of scope

- D-253's list: editing in cells, grouping on wide screens, arrow keys between cells, a totals row,
  right-click menus, swipe actions.
- Undo for edits. A save that fails, and Undo after the rows were re-sorted, filtered or paged: the
  guideline mentions both; the story doesn't act them out.

## Decisions

- D-426 The edit form is a drawer on wide screens and a bottom sheet at 600px and narrower, with the
  same fields for one row or many. (user)
- D-427 Undo brings rows back unselected. The guideline lets the app either hold the server call until
  the toast goes, or restore on Undo; the story holds it. (agent's call)
- D-428 "Mixed" is an empty Input with a "Mixed" placeholder, or a Select's first option "Mixed" shown
  only while the rows differ; leaving it as is saves nothing for that field. (agent's call)
- D-429 The edit form starts with the hint "Only the fields you change are saved. "Mixed" means the
  rows have different values." when it edits two or more rows. (user)

## Tasks

- [x] T1: the patterns, their stories and tests — `stories/support/table-patterns.tsx`,
      `table-patterns.browser.test.tsx`, `stories/components/data-table.stories.tsx`, `data-table.mdx`
- [x] T2: the guideline and links — `docs/guidelines/table-patterns.md`,
      `stories/guidelines/table-patterns.mdx`, `docs/guidelines/data-table.md`,
      `stories/support/guideline-links.ts`, `.storybook/main.ts`
- [x] T3: the example app — `examples/basic/src/sections/TaskTable.tsx`, `server.ts`,
      `test/catalog/example.check.ts`
- [x] T4: bookkeeping — `TASKS.md`, `docs/PLAN.md`
