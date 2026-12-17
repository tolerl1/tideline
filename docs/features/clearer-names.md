# Clearer names and one guide to choosing a control

Status: in review

## Goal

Some names and pages don't say how components differ. MenuChip has no menu, ChoiceChip and its group have
two pages, and three guidelines each hold part of the advice on which control to use. This fixes them in
one release, before any app uses tideline.

## Acceptance criteria

- AC-1 (rename): The package exports `PickerChip` and `PickerChipProps`, with the classes
  `tl-picker-chip` and `tl-picker-chip__marker`. `MenuChip` and `MenuChipProps` are gone. The old names
  appear only in `DECISIONS.md`, `docs/PLAN.md` and `docs/features/`, which are history. Test:
  `package.test.ts` › exports; `repo.test.ts` › no old names.
- AC-2 (behavior): PickerChip looks and works as MenuChip did, except that `aria-haspopup` (what screen
  readers say it opens) is `dialog` unless set. A value the app sets, such as `menu`, still wins. Test:
  the existing browser tests under the new name; `chips.browser.test.tsx` › the default and set values.
- AC-3 (PickerChip page): Storybook has Forms/PickerChip, not in Actions, and no MenuChip. Its first line
  says it shows a choice's value and opens whatever the app connects, usually a PickerSheet. It also says
  to set `aria-haspopup` when it opens something else. Test: `docs-pages.check.ts` › the sidebar;
  `guidelines.test.ts` › the picker chip guideline.
- AC-4 (ChoiceChip page): One page shows both components' states and props tables, with one guideline that
  keeps all of the group's advice. There's no ChoiceChipGroup page or file. Test: `docs-pages.check.ts` ›
  the sidebar; `catalog.test.ts` › parts that stay on their parent's page; `guidelines.test.ts` › the
  choice chip guideline.
- AC-5 (FieldSet and FieldGroup): Each guideline opens by saying that FieldSet names a group with a legend
  and FieldGroup only handles spacing, and links to the other. Test: `guidelines.test.ts` › the form layout
  guidelines.
- AC-6 (Choosing a control): A new guideline has one table, with a linked row for Input, Textarea, Select,
  Checkbox, Switch, RadioGroup, ChoiceChip, ChoiceChipGroup, SegmentedControl, PickerChip and PickerSheet.
  The ChoiceChipGroup row links to ChoiceChip's page. It also says when to use Tabs, Menu or Badge instead.
  The old tables are gone from Form fields, Selection controls and Chips. Those three guidelines and every
  control's page link to the new one. Test: `guidelines.test.ts` › the choosing guideline;
  `catalog.test.ts` › links between guidelines. That no advice is lost is checked in review.
- AC-7 (guideline names): The Guidelines folder is, in order: Using color, Choosing a control, Form fields,
  Selection controls, Chips, Page navigation. Headings and links use the new names. Test:
  `docs-pages.check.ts` › the sidebar; `catalog.test.ts` › the shared guideline pages.
- AC-8 (README): The component table has a `PickerChip` row and one row for `ChoiceChip` and
  `ChoiceChipGroup`. The README links to the new guideline. Test: `readme.test.ts`.
- AC-9 (release): The PR title is
  `feat(components): rename MenuChip to PickerChip and add a guide to choosing a control`. The PR has an
  "Upgrading" section with the rename, the class names and the new default. Checked on the PR itself.

## Approach

The component, its file and its CSS classes are renamed, with no alias. The merged page follows List and
Skeleton, which each cover two components. `color.md` and `nav.md` change only their titles, so existing
links to those files still work.

## Out of scope

- The comparison tables on Menu, Tabs, Alert, Tooltip and StatTile, and Form fields' "Laying out a form"
  and "Settings rows" tables
- Redirects from old Storybook addresses, which Storybook doesn't support

## Decisions

- D-209 `MenuChip` is now `PickerChip`, with no alias. (user)
- D-210 A minor version without `!`, because no app uses tideline yet. (user)
- D-211 PickerChip's `aria-haspopup` is `dialog` unless set. (user)
- D-212 `ChoiceChipGroup` is on ChoiceChip's page. (user)
- D-213 One "Choosing a control" guideline replaces the tables in three others. (user)
- D-214 The guidelines are titled "Using color" and "Page navigation" (user). Their files keep their
  names. (agent's call)
- D-215 ChoiceChipGroup's Playground story goes; its states example stays. (agent's call)
- D-216 PickerChip is in Forms. (user)

## Tasks

- [x] T1: Rename, new default and the move to Forms — `src/`, tests, stories, guidelines
- [x] T2: ChoiceChip page — `stories/components/`, `docs/guidelines/`, tests
- [x] T3: Choosing guideline, FieldSet and FieldGroup openings, new titles — `docs/guidelines/`,
      `stories/guidelines/`, `.storybook/main.ts`, tests
- [x] T4: README, the page rule in `AGENTS.md`, and `guideline-tables.md` marked `done`
