# Required fields

Status: in review

## Goal

Forms need a consistent way to show which fields must be filled in, for people who see the page and
people who hear it. `Field`, `RadioGroup` and `Checkbox` get a `required` prop that shows a red
asterisk and tells screen readers the control is required, without the browser's validation popups.

## Acceptance criteria

- AC-1 (Field): Given `<Field required>` around an `Input`, `Textarea` or `Select`, then an asterisk
  follows the label and the control has `aria-required="true"` and no native `required`. Without the
  prop there's neither an asterisk nor `aria-required`. Test: `Field.browser.test.tsx` › required › puts an asterisk after the label…; shows and sets nothing without the prop.
- AC-2 (control's own attributes): Inside a Field, a control's own `aria-required` wins over the
  Field's, and its own native `required` still reaches the element; a native `required` alone adds no
  asterisk. Test: `Field.browser.test.tsx` › required › lets a control's own aria-required win….
- AC-3 (RadioGroup): Given `required`, then the asterisk follows the legend and no option, and
  `aria-required="true"` is on the group and on no radio. Nothing has native `required`. The group's own `aria-required` wins. Test: `selection.browser.test.tsx` › required › marks a group's legend and the group, not its options.
- AC-4 (Checkbox): Given `required`, then the asterisk follows its own label, above any hint, and the
  box has `aria-required="true"` and no native `required`. With no visible label there's
  `aria-required` but no asterisk. The checkbox's own `aria-required` wins. Setting the native
  attribute through a ref, as the guideline shows, makes the browser block the form. Test: `selection.browser.test.tsx` › required › marks a checkbox's own label, above its hint; leaves native validation to the app….
- AC-5 (no popups): Given a form with all five controls required and empty, when it's submitted, then
  the browser doesn't block it. Test: `required.browser.test.tsx` › never lets the browser block an empty form.
- AC-6 (screen readers): In Chromium's accessibility tree, each of the five controls has its label
  alone as its name, with no asterisk, and the asterisk isn't in the tree. The text boxes and the
  radio group are reported as required there. (The test protocol leaves "required" out for dropdowns
  and checkboxes; AC-1 and AC-4 check their attribute.) Test: `required.browser.test.tsx` › tells screen readers it's required….
- AC-7 (color): In both palettes and modes, on `--card` and `--background`, the asterisk is
  `--danger` and has at least 4.5:1 contrast, with and without an error, and it follows the mode of a
  section with its own `data-theme`. Test: `required.browser.test.tsx` › draws the asterisk in --danger…; follows the mode of its own section….
- AC-8 (high contrast): With `forced-colors: active`, the asterisk is visible, in the system's
  `CanvasText` color. Test: `forced-colors.browser.test.tsx` › a required field's asterisk shows….
- AC-9 (layout): The asterisk adds no height to a one-line label, and when a long label wraps at
  320px it stays on the same line as the label's last word. Test: `required.browser.test.tsx` › layout › adds no height…; keeps the asterisk on the line….
- AC-10 (docs): The inputs guideline covers: mark required fields with `required`; if every field is
  required, say "All fields are required" once before the form instead; explain asterisks once near
  the top ("* Required"); validate on submit or on leaving a field, with the message in `error`. The
  selection guideline covers the group (for groups with no option chosen by default), the single
  checkbox, not using it for "check at least one" groups, and native validation on a checkbox through
  a ref. Stories show all five controls required, on both surfaces. Checked by: the guideline text in
  review, and the Storybook check for the stories.

## Approach

A small internal `RequiredMark` (a `<span aria-hidden="true">*</span>` in `--danger`) is shared by the
three components. `Field` passes `required` to its control through the context that already carries the
error. `RadioGroup` and `Checkbox` set it themselves, because they aren't wrapped in a `Field`. A CSS
`::after` asterisk was considered, but browsers add generated text to the control's name. The
native attribute isn't set, because it brings the browser's popups.

`Checkbox` changes behavior: in v0.1.1 its `required` was the native attribute. The PR says so.

## Out of scope

- An `optional` prop, and "check at least one" checkbox groups.
- `Switch` and the chip groups.
- A component for the "* Required" note, and any validation logic.

## Decisions

- D-175 `required` on Field, RadioGroup and Checkbox shows an asterisk and sets `aria-required`, never
  the native attribute; no `optional` prop. (user)
- D-176 Checkbox's `required` no longer passes the native attribute; apps that want native validation
  set it through a ref. (user)
- D-177 It releases as a minor version, v0.2.0, without `!`, although Checkbox's `required` changes.
  (user)
- D-178 An `aria-required` set directly on a control or group wins over `required`, like
  `aria-invalid`. (agent's call)
- D-179 A Checkbox with no visible label gets `aria-required` but no asterisk. (agent's call)

## Tasks

- [x] T1: The mark, Field and its controls, with tests — `src/components/required-mark.tsx`,
      `required-mark.css`, `src/components.css`, `field/Field.tsx`, `Input.tsx`, `Textarea.tsx`,
      `Select.tsx`, `Field.browser.test.tsx`
- [x] T2: RadioGroup and Checkbox, with tests — `selection/RadioGroup.tsx`, `Checkbox.tsx`,
      `SelectionRow.tsx`, `selection.browser.test.tsx`
- [x] T3: Tests across all five: accessibility tree, colors, high contrast, submit, wrapping —
      `src/components/required.browser.test.tsx`, `forced-colors.browser.test.tsx`
- [x] T4: Guidelines and stories — `docs/guidelines/inputs.md`, `selection.md`,
      `stories/components/inputs.stories.tsx`, `selection.stories.tsx`
- [x] T5: Bookkeeping: add this feature to `docs/PLAN.md` as F8, and mark the merged
      `docs/features/storybook-name.md` as `done`
