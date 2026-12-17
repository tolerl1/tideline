# Form layout

Status: building

## Goal

Forms need sections, lists of checkboxes, short fields side by side, and dividers. Today each app writes
its own spacing and headings for these. `FieldSet`, `FieldGroup` and `FieldSeparator` give them one look,
work in narrow containers, and tell screen readers how the form is grouped.

## Acceptance criteria

- AC-1 (legend): `FieldSet` is a real `<fieldset>` named by its legend. The default
  `legendSize="section"` is 16px semibold, like a Card's title. `legendSize="label"` has the same size,
  weight, line height and color as RadioGroup's legend. ChoiceChipGroup's legend is already hidden on
  screen, so there's nothing to match there. Test: TBD
- AC-2 (hint and error): The hint is under the legend and the error is below the controls. Screen readers
  get both as the group's description, along with its own `aria-describedby`. A blank hint or error shows
  nothing. The error marks no control invalid, and the group has no `aria-invalid`. Test: TBD
- AC-3 (required): The same asterisk as Field follows the legend. In Chromium's accessibility tree, the
  name is the legend plus ", required", with no asterisk. The word is visually hidden text, and
  `requiredText` translates it. The fieldset has no `aria-required`, and nothing is added to the controls
  inside. Test: TBD
- AC-4 (disabled): `disabled` turns off every Input, Textarea, Select, Checkbox, RadioGroup, Switch,
  ChoiceChip, ChoiceChipGroup, SegmentedControl, MenuChip and Button inside. Each shows at 50% opacity,
  never faded twice, and doesn't change on hover. Tab skips them, and the form doesn't submit them. The
  legend, the hint and the labels above fields keep their full color. Test: TBD
- AC-5 (spacing): A section FieldSet and a FieldGroup put 20px between children. A label-sized FieldSet
  spaces checkboxes as RadioGroup spaces its options. On phones and touch screens, each row is at least
  44px tall and rows don't overlap. Test: TBD
- AC-6 (rows): With `<FieldGroup columns={[2, 1, 1]}>`, fields share a row in those proportions when the
  container is at least 25rem (400px) wide. In a narrower container they stack in order, 20px apart,
  whatever the screen's width. Extra fields start a new row in the same proportions, and missing ones
  leave their column empty. A proportion that isn't above zero counts as 1. Test: TBD
- AC-7 (fits): At 320px and 390px, no Input, Textarea or Select goes past its container. This covers
  block, grid, flex row and flex column parents, and a row inside a FieldSet. A row inside a flex row
  doesn't collapse to no width. Test: TBD
- AC-8 (separator): Without text it's an `<hr>`. With text, it's ordinary readable text between two lines
  that screen readers skip. Long text wraps inside the container. Test: TBD
- AC-9 (nested groups): `legendHidden` on RadioGroup hides the legend and the space it takes, but the
  legend still names the group for screen readers. A required FieldSet around that RadioGroup shows
  exactly one legend and one asterisk. A ChoiceChipGroup in a FieldSet shows no second legend. Test: TBD
- AC-10 (color): All text in the new parts has at least 4.5:1 contrast, in both palettes and modes, on
  `--card` and `--background`. It follows the mode of a section with its own `data-theme`. Test: TBD
- AC-11 (high contrast): The separator's lines, the legend and the asterisk stay visible. Test: TBD
- AC-12 (docs): Each part has a Forms page, with stories on both surfaces, and its own guideline. "Form
  fields" gains "Laying out a form", linked from each page. It covers when to use each part, one visible
  heading per group, where `required` and `error` go, and short labels in rows. The checkbox guideline
  sends "check at least one" lists to FieldSet. The README table lists all three parts. Test: TBD

## Approach

All three parts live in `src/components/field/`, with a shared `form-layout.css`. The browser's own
`<fieldset>` names the group and disables what's inside, with no JavaScript. A FieldGroup with `columns`
is a CSS container around a grid, so it responds to the space it's in, not to the screen. Flexbox wrapping
was the alternative, but it can leave ZIP alone on a second line.

## Out of scope

- Settings rows: they're the next PR (F11).
- A real heading element (`<h2>`) in the legend.
- Validation logic.
- Lining up controls in a row when only one label wraps.

## Decisions

- D-191 Settings rows extend Switch's own row. Checkbox gets the same layout, and a horizontal Field is
  for Select and Input. (user)
- D-192 A switch or checkbox stays on the right on narrow screens. Only wide controls stack. (user)
- D-193 RadioGroup gets `legendHidden`, set by the app. (user)
- D-194 Two PRs: form layout, then settings rows. (user)
- D-195 A required FieldSet says "required" in its name, because `aria-required` isn't valid on a plain
  group. It means "choose at least one". In a section of fields, mark the fields instead. (agent's call)
- D-196 A FieldSet error marks no control invalid. (agent's call)
- D-197 FieldGroup rows take `columns` and stack below 25rem. (agent's call)
- D-198 A separator's text is ordinary text, because screen readers can skip text inside a separator.
  (agent's call)
- D-199 Separator lines use `--border`, with no contrast minimum. (user)

## Tasks

- [ ] T1: FieldSet and `legendHidden`, with tests — `field/FieldSet.tsx`, `field/form-layout.css`,
      `selection/RadioGroup.tsx`, `selection.css`, `components.css`, `index.ts`
- [ ] T2: FieldGroup and FieldSeparator, with tests — `field/FieldGroup.tsx`, `field/FieldSeparator.tsx`,
      `form-layout.css`, `index.ts`
- [ ] T3: Accessibility tree, color, high contrast, disabled and touch tests —
      `field/form-layout.browser.test.tsx`, `forced-colors.browser.test.tsx`
- [ ] T4: Guidelines, stories and README — `docs/guidelines/`, `stories/`, `README.md`
- [x] T5: Add F10 (this) and F11 (settings rows) to `docs/PLAN.md`, and mark `narrow-form-controls.md` as
      `done`
