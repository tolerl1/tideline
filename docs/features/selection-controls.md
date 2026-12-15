# Checkbox, radio group and switch

Status: in review

## Goal

Apps need on/off and pick-one controls for forms and settings, and tideline has only chips for
that. This adds `Checkbox`, `RadioGroup` and `Switch`. They are the browser's own inputs
underneath, so forms, keyboards and screen readers work as usual.

## Acceptance criteria

- AC-1 (Checkbox): Given a `label`, when the box, the label or Space is pressed, then it toggles
  and `onChange` fires. `checked` and `defaultChecked` both work, and it submits with its form.
  With no `label`, it works alone with `aria-label`.
  Test: `selection.browser.test.tsx` › Checkbox › toggles from the box…; › takes checked or defaultChecked…
- AC-2 (mixed): Given `indeterminate` (some, but not all, of a set is chosen), then it shows a dash
  and screen readers hear "mixed". A press calls `onChange` with the new `checked`. The dash shows
  for as long as the app passes `indeterminate`.
  Test: `selection.browser.test.tsx` › Checkbox › shows mixed as long as the app says so…
- AC-3 (RadioGroup): Given `legend`, `options`, `value` and `onChange`, then it's one Tab stop, the
  arrow keys move the choice and skip disabled options, and `onChange` gets the new value. The
  legend is visible and names the group. With no `value`, nothing is chosen; a `value` that points
  at a disabled option still shows as chosen. It submits with its form under `name`; without a
  `name` it gets a unique one, so two groups never affect each other. `disabled` turns off the
  whole group.
  Test: `selection.browser.test.tsx` › RadioGroup (all five)
- AC-4 (Switch): Given a `label`, then it has the `switch` role with its on/off state. The switch,
  the label and Space all toggle it, and it submits with its form. The label comes first, with the
  switch at the end of the row. The knob's position shows the state, not only color.
  Test: `selection.browser.test.tsx` › Switch › toggles from the switch…; › puts the label first…
- AC-5 (hint and error): All three, and each radio option, can have a `hint`. Checkbox and
  RadioGroup can have an `error`; Switch's type doesn't accept one. Both show below and are read as
  the description, not as part of the name. An error sets `aria-invalid` and a `--danger` border. An
  empty or whitespace-only string is no error.
  Test: `selection.browser.test.tsx` › hints and errors (all); Switch › has no error prop
- AC-6 (look): Boxes and radios are 20px; the switch is 44 by 24px. Off is a 1px `--input` border
  on `--card`, with an `--input` knob. Checked or on is an `--accent` fill with an `--on-accent`
  mark or knob. Labels are 14px and wrap beside the control, at 320px too.
  Test: `selection.browser.test.tsx` › geometry (both); uses the accent when on…
- AC-7 (contrast): In every palette and mode, on `--card` and `--background`, text reaches 4.5:1.
  Borders, marks, knob and focus ring reach 3:1 at rest, hovered, pressed, on and invalid. A section
  with its own `data-theme` uses its own colors.
  Test: `selection.browser.test.tsx` › <palette> in <mode> mode › keeps every text at 4.5:1…; follows the mode of its own section…
- AC-8 (states): Keyboard focus shows the 2px `--ring` outline, offset 2px. Disabled shows at 50%
  opacity, can't be toggled and doesn't react to hover. The knob doesn't animate under reduced
  motion.
  Test: `selection.browser.test.tsx` › states (both); <palette> in <mode> mode (focus ring); `disabled.browser.test.tsx` › look the same when the row…
- AC-9 (touch): At 760px and narrower, or with `pointer: coarse`, each control's tap area is at
  least 44px tall, and 44px wide for a Checkbox with no label. Neighboring options don't overlap.
  Test: `selection.browser.test.tsx` › tap targets (both)
- AC-10 (high contrast): With `forced-colors: active`, on is `Highlight` with a `HighlightText`
  mark. Off, on and mixed all look different.
  Test: `forced-colors.browser.test.tsx` › checkboxes, radios and switches show off, on and mixed apart
- AC-11 (package and catalog): All three are exported with their types, and their CSS is in
  `components.css`. The catalog has a page with stories, props tables and a guideline on when to
  use each one, a chip or a Select.
  Test: `test/package.test.ts`; `test/catalog.test.ts` › the selection docs page; `test/docgen.test.ts`; `test/guidelines.test.ts`

## Approach

Each control is a real `<input>` with its native look removed and its mark drawn in CSS from
tokens. A `<label>` wraps the input and its text, so the whole row can be tapped. RadioGroup is a
`<fieldset>` with `role="radiogroup"` and an `options` array, like the chip groups. Custom buttons
lost because they'd need their own keyboard and form handling. Tinting the browser's default look
lost because it varies by browser and can't guarantee contrast.

## Out of scope

- Checkbox groups, "select all" logic, radio cards and switch sizes.
- Using these inside `Field`: they carry their own label, hint and error.

## Differences from the reference design

- Boxes are always 20px; the reference mixes sizes.
- Radios look like radios. The reference draws them as pills, which `ChoiceChipGroup` covers.
- The switch's look is new: the reference has none.

## Decisions

- D-093 to D-097: see `DECISIONS.md`.

## Tasks

- [x] T0: Doc, decisions and plan; mark the polish doc done — `docs/`, `DECISIONS.md`
- [x] T1: Checkbox — `src/components/selection/`, `src/components.css`, `src/index.ts`
- [x] T2: RadioGroup — `src/components/selection/`, `src/index.ts`
- [x] T3: Switch — `src/components/selection/`, `src/index.ts`
- [x] T4: Shared disabled and high-contrast tests — `src/components/disabled.browser.test.tsx`,
      `src/components/forced-colors.browser.test.tsx`
- [x] T5: Stories, docs page, guidelines, README — `stories/components/`, `docs/guidelines/`,
      `README.md`, `test/`
