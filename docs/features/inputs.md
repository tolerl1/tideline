# Inputs

Status: in review

## Goal

Form fields that match the reference design and meet tideline's touch, keyboard and color
rules: a Field that labels any control, plus Input, Textarea and Select. Also makes
mode-specific component rules follow the nearest `data-theme`, not the page's.

## Acceptance criteria

- AC-1: Given a light-themed section inside a dark page, when a ghost or danger button is
  hovered, then it shows the same fill as on a light page (and the reverse for a dark section
  in a light page). No component CSS rule reads `data-theme` except the scope blocks that set
  component custom properties, dark after light (a test enforces it). Test: `Button.browser.test.tsx` › a section with its own mode; `test/theme-scopes.test.ts`
- AC-2: Input, Textarea and Select match the reference field in every palette and mode: at
  least 44px tall at every width, 10px corners, a 1px `--input` border on `--card`, 16px text,
  12px side padding. Select draws one arrow, a CSS mask filled with `--muted-foreground`, with
  room for it on the right. Textarea defaults to 3 rows and resizes vertically only.
  Test: `Field.browser.test.tsx` › geometry (reference field at desktop and phone width, Textarea rows, Select arrow)
- AC-3: Field shows a 14px `--muted-foreground` label above the control, 4px apart, then the
  hint, then the error, also 4px apart. Test: `Field.browser.test.tsx` › geometry › puts the label above the control, then the hint, then the error, 4px apart
- AC-4: Field wires its control: the label names it, the hint and error are linked with
  `aria-describedby`, and an error sets `aria-invalid="true"`. A control can also be used alone
  with `aria-label`. Test: `Field.browser.test.tsx` › wiring (all three tests)
- AC-5: Keyboard focus shows the 2px `--ring` outline offset 2px. Disabled can't be focused or
  edited and shows at 50% opacity. Invalid (an error, or `aria-invalid`) shows a `--danger`
  border. Test: `Field.browser.test.tsx` › states; › keyboard › skips disabled controls…; › <palette> in <mode> mode (focus ring)
- AC-6: In every palette and mode, on both `--card` and `--background`: label, hint, error (in
  `--danger`) and the control's text and placeholder meet 4.5:1; the border and focus ring
  meet 3:1. Disabled is exempt. `docs/guidelines/color.md` and its tested pairs allow `--danger`
  text on `--background`; positive and warning text stay cards-only. Test: `Field.browser.test.tsx` › <palette> in <mode> mode › keeps every text at 4.5:1 and every line at 3:1 on --card / --background; `test/guidelines.test.ts`; `src/tokens/tokens.browser.test.ts`
- AC-7: Keyboard alone: Tab moves through the fields in order, Input and Textarea take typing,
  and the arrow keys change Select's value. Test: `Field.browser.test.tsx` › keyboard › tabs through the fields in order…
- AC-8: Storybook has stories for each control and state (hint, error, disabled, placeholder,
  on card and background), and a docs page with the props tables and
  `docs/guidelines/inputs.md`. Test: `test/catalog.test.ts` › the Inputs docs page; `test/docgen.test.ts` › the field components' props tables
- AC-9: Field, Input, Textarea and Select are exported from the package entry, and their CSS
  ships in `components.css`. Test: `test/package.test.ts` › exports Field / Input / Textarea / Select; bundles every component's stylesheet
- AC-10 (added by the owner during the build): when the toolbar's mode is dark, docs pages use
  Storybook's dark docs theme, and its light theme when light, so props tables, code blocks and
  other docs blocks stay readable in every palette and mode, with no per-element patches.
  Test: `stories/support/docs-theme.browser.test.ts`; `test/catalog.test.ts` › docs pages in dark mode

## Approach

Field creates ids with `useId` and passes them to its control through React context; Input,
Textarea and Select read it for `id`, `aria-describedby` and `aria-invalid`. They're native
elements, so forms, autofill and mobile keyboards behave as usual (a custom listbox Select lost:
the native one is accessible and better on phones). Select wraps its `<select>` in a span whose
`::after` draws the arrow as a mask, since a `<select>` can't have pseudo-elements.
Mode-specific values become component custom properties set in
`:where(:root, [data-theme="light"])` and `:where([data-theme="dark"])` blocks, the way the
tokens already resolve per section.

## Out of scope

- Checkbox, radio, switch, a custom listbox, adornments inside the field, character counters.
- The other three button items in `TASKS.md`.

## Decisions

- D-049 to D-055: see `DECISIONS.md`.

## Tasks

- [x] T1: Doc, decisions, plan tick — `docs/`, `DECISIONS.md`, `TASKS.md`
- [x] T2: Nested-theme fix for Button, scope guard test, AGENTS.md rule — `button.css`,
      `Button.browser.test.tsx`, `test/`, `AGENTS.md`, `TASKS.md`
- [x] T3: Field, Input, Textarea, Select with CSS and browser tests — `src/components/field/`,
      `src/components.css`, `src/index.ts`, `test/package.test.ts`
- [x] T3b: Docs theme follows the toolbar's mode (AC-10) — `.storybook/`, `stories/support/`,
      `test/catalog.test.ts`
- [x] T4: Stories, docs page, inputs guideline, `color.md`, README — `stories/components/`,
      `docs/guidelines/`, `test/token-names.ts`, `README.md`
