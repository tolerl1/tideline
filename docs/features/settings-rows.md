# Settings rows

Status: building

## Goal

A settings page mixes switches, checkboxes, dropdowns and short text boxes. Today only `Switch` draws a
settings row, with its label on the left and the control on the right. `Checkbox` and `Field` get the same
kind of row, so a whole list lines up. FieldSets in a `FieldGroup` also get more room around them
automatically.

## Acceptance criteria

- AC-1 (Checkbox row): `<Checkbox controlPosition="end">` puts its label, hint and error on the left and its
  box at the right edge. The row has the same width, height, text position and right edge as a Switch with
  the same text, including inside a flex row. The default, `start`, looks as it does today. With no visible
  label, the prop changes nothing. Test: TBD
- AC-2 (Checkbox behavior): Pressing the label, the hint or the empty space in that row ticks the box. On
  phones and touch screens, rows are at least 44px tall and don't overlap. At 320px the box stays on the
  right, and long text wraps beside it. The name, description, error, asterisk, mixed state, and the hover,
  pressed, focus and disabled looks are the same as with the box at the start. Test: TBD
- AC-3 (Field row): `<Field orientation="horizontal">` applies when the Field is at least 25rem (400px)
  wide. The label, hint and error are on the left, in that order. The control is at the right edge, in a
  14rem (224px) column. A label alone is centered on the control. Taller text starts level with the
  control's top. At exactly 25rem, a long label, hint or error wraps, even with one unbroken word, and
  never overlaps the control. Test: TBD
- AC-4 (Field stacks): In a container narrower than 25rem, on any screen, the order is label, control, hint,
  error. The control is as wide as the Field, as in a vertical Field. Test: TBD
- AC-5 (one list): A horizontal Field's label has the same size and color as a Switch's, stacked or not. The
  right edges of a Switch, an end Checkbox and a horizontal Field's control line up. A vertical Field
  doesn't change. Test: TBD
- AC-6 (Field wiring): A horizontal Field names and describes its control, and marks it invalid and
  required, as a vertical one does. Its `className`, `style`, `ref` and other props go on its outermost
  element, as they do today. Test: TBD
- AC-7 (fits): At 320px and 390px, a horizontal Field keeps an Input, and a Select with a long option, inside
  its container. This covers block, grid, flex row and flex column parents, and a FieldGroup `columns` row.
  It never collapses to no width. Test: TBD
- AC-8 (FieldSet spacing): Directly inside a FieldGroup, there's 32px between a FieldSet and whatever is
  next to it, another FieldSet or a field, whatever the legend's size. Fields stay 20px apart, and so does
  a separator from a FieldSet. In a `columns` row, side-by-side FieldSets start level, and are 32px apart
  once stacked. Test: TBD
- AC-9 (color and high contrast): All text in the new rows has at least 4.5:1 contrast, in both palettes and
  modes, on `--card` and `--background`. In high-contrast mode, an end Checkbox's on and off states look
  different. Test: TBD
- AC-10 (docs): The Checkbox and Field pages show the new rows, including a settings list with a Switch. The
  guidelines say which to use: `Switch` applies at once, an end Checkbox waits for Save, and a horizontal
  Field is for Select and Input. "Laying out a form" says FieldSets in a FieldGroup space themselves, and the
  FieldSet story relies on that instead of its own gap. Test: TBD

## Approach

`Checkbox` uses the row layout `Switch` already has, so there's one row to maintain. A horizontal `Field` adds
one wrapper around today's markup, because a CSS container can't restyle itself. `FieldGroup` rows work the
same way. The wrapper becomes the outermost element and takes the Field's props. Flexbox wrapping was the
alternative, but when stacked it would put the hint above the control, unlike every other Field.

## Out of scope

- Changes to Switch, or putting a Switch or Checkbox in a Field (D-191).
- A Textarea in a horizontal Field. The guideline says to keep it vertical.
- A RadioGroup with its radios on the right.
- Spacing FieldSets that aren't directly inside a FieldGroup.

## Decisions

- D-200 The props are `controlPosition` on Checkbox and `orientation` on Field. (agent's call)
- D-201 A horizontal Field stacks below 25rem, like a FieldGroup row, and its control column is 14rem wide.
  At 25rem that leaves the text 10rem. (agent's call)
- D-202 A horizontal Field's label is `--foreground`, to match a Switch's. (agent's call)
- D-203 In a FieldGroup, a FieldSet is 32px from the FieldSet or field next to it, automatically. (user) A
  separator stays 20px away, since its line already sets the parts apart. (agent's call)

## Tasks

- [ ] T1: Checkbox row, with tests — `selection/Checkbox.tsx`, `selection.browser.test.tsx`,
      `touch.browser.test.tsx`, `forced-colors.browser.test.tsx`
- [ ] T2: Horizontal Field, with tests — `field/Field.tsx`, `field.css`,
      `field/settings-rows.browser.test.tsx`
- [ ] T3: FieldSet spacing, with tests — `form-layout.css`, `form-layout.browser.test.tsx`
- [ ] T4: Guidelines and stories — `docs/guidelines/`, `stories/components/`
- [x] T5: Tick F11 in `docs/PLAN.md`, and mark `form-layout.md` as `done`
- [ ] T6: Run the field and selection tests in WebKit and as an iPhone before pushing
