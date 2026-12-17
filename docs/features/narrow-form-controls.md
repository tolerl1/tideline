# Form controls fit narrow containers

Status: in review

## Goal

On phones, a text input in a narrow panel runs past the panel's edge, on the live Storybook and in any
app. Form controls should never be wider than the space they're in, and should keep their size where they
already fit.

## Acceptance criteria

- AC-1 (in a Field): Given an `Input`, `Textarea` or `Select` in a `Field`, in a 200px container, when the
  screen is 320px or 390px wide, then the control ends inside the container. Covers a plain block, a grid,
  a flex row and a flex column, and a `Select` with an option longer than the screen. Test:
  `Field.browser.test.tsx` › width › keeps every control inside a narrow container…
- AC-2 (alone): The same is true for each control with no `Field`, named by `aria-label`. Test: the same.
- AC-3 (nothing else moves): Given a 1000px container on a 1280px screen, then each control is as wide as
  it was before the fix. In a `Field` it fills the Field. Alone it keeps its default width, including an
  `Input` with a `size` set. Test: `Field.browser.test.tsx` › width › fills a Field…; keeps its default
  width alone…
- AC-4 (proof): The tests pass in Chromium, WebKit and iPhone emulation. Without the fix, these fail in all
  three: `Input` in a Field, `Input` alone, and `Textarea` alone in a plain block. `Select` passes either
  way, so its tests guard against a later regression. Checked by running them with and without the fix.

## Approach

Browsers give text inputs and textareas a default width of roughly 220–245px, and a Field's grid column
grew to it. Two rules in `src/components/field/field.css` fix that. The Field's column becomes
`minmax(0, 1fr)`, so it's as wide as the Field and no wider. The rule shared by all three controls gets a
maximum width of 100% and a minimum of 0.

Making every control 100% wide was considered, but a search box alone in a toolbar would then stretch
across it.

## Out of scope

- An Input or Textarea with no `Field`, directly in a table cell: the table grows to fit it instead.
- Long unbroken words in a label, hint or error.

## Decisions

- D-189 Controls shrink to fit, but don't stretch to fill. (agent's call)
- D-190 An Input or Textarea with no `Field`, directly in a table cell, isn't covered. (user)

## Tasks

- [x] T1: Failing tests, then the fix — `src/components/field/Field.browser.test.tsx`,
      `src/components/field/field.css`
- [x] T2: Remove the item from `TASKS.md`, and mark the merged `docs/features/component-pages.md` as
      `done`
