# A button inside the end of an Input

Status: in review

## Goal

The phone table's search field (F15) needs a filter button inside the field, with a badge counting the
filters that are on, and a search icon at its start (D-237). This PR gives `Input` both, for any app:
an `end` slot holding a new `InputButton`, and a decorative start `icon`. The button keeps a 44px tap
area, and the text never runs under it.

## Acceptance criteria

- AC-1: An `Input` with neither `icon` nor `end` renders the same bare `<input>` as today, with no
  wrapper, so existing apps and every existing Input test are unchanged. Test: `InputButton.browser.test.tsx` › a plain Input › is a bare <input>, with no wrapper; keeps its className, ref and props on the <input>
- AC-2: With `end`, the button sits inside the field at its end edge (right in English, left in
  right-to-left text), centred top to bottom. The input's content box (where its text and the
  browser's own clear button for `type="search"` are drawn) ends before the button, so neither runs
  under it, at 1280px and at 390px. This runs in Chromium and in WebKit (`pnpm test:webkit`), which
  draw the clear button differently; Firefox draws none. Test: `InputButton.browser.test.tsx` › in ltr/rtl text › puts the button inside the field's end, centred, with the text stopping before it, at 1280px and 390px (Chromium and `pnpm test:webkit`)
- AC-3: `InputButton` is named by its `label` (also shown as its tooltip), calls `onClick`, and takes
  every other `<button>` prop and a ref, such as `aria-haspopup="dialog"` and `aria-expanded`. Its
  `type` is `button` unless set, so it never submits a surrounding form. Tab goes from the input to the
  button. Test: `InputButton.browser.test.tsx` › the button › is named by its label, shown as its tooltip, and passes its own props through; never submits a surrounding form, and takes a ref; comes right after the field when tabbing
- AC-4: With `count` above 0, a badge on the button's top end corner (mirrored in right-to-left text)
  shows the number, "99+" above 99, and the button's icon turns `--accent-text`. Screen
  readers skip it: the app's `label` carries the count in words, such as "Filter and sort, 2 filters
  on". With `count` 0 or unset, there's no badge and the icon stays muted. Test: `InputButton.browser.test.tsx` › the badge › with count 2 / 150 / 0; in ltr/rtl text › puts the badge on the button's top end corner
- AC-5: With `icon`, a decorative icon sits inside the field at its start; screen readers skip it, and
  the text starts after it, in both directions. Test: `InputButton.browser.test.tsx` › in ltr/rtl text › puts the icon inside the field's start, with the text after it
- AC-6: The button's tap area is 44×44px at 760px and narrower and on touch screens (D-042); on
  desktop it's a 36px square centred inside the field. Either way, a field with a button is exactly as
  tall as one without. Its hover look is only
  in `@media (hover: hover)`, it has a pressed look (`--pressed`), and it turns off the phone's tap
  flash, with no transition under reduced motion. Its icon, muted or `--accent-text`, is at least 3:1
  against the field at rest, hovered and pressed, and its focus ring
  shows, in both palettes and both modes. The badge's number is at least 4.5:1 (`--on-accent` on
  `--accent`). In high-contrast mode the hover and pressed shapes and the badge stay visible. Test: `InputButton.browser.test.tsx` › size (36px on desktop, 44px at phone width and on a touch screen, field as tall as one without a button, no transition under reduced motion); hover and press; %s in %s mode › keeps the button's icon at 3:1, its ring at 3:1 and its count at 4.5:1; `forced-colors.browser.test.tsx` › an input's button shows its press and its count; `test/hover.test.ts`
- AC-7: Inside a `Field`, the label, hint and error still belong to the input (`id`,
  `aria-describedby`), the field with its button fills the Field's width, and a horizontal Field lays
  out as before. A disabled input dims its icon and disables its `InputButton` too, which then has no
  hover or pressed look. Test: `InputButton.browser.test.tsx` › in a Field › keeps the label, hint and error on the input, and fills the Field; sits in a horizontal Field's control column; dims the icon and disables the button while the input is disabled
- AC-8: `DECISIONS.md` records D-279 to D-286, D-281 included, and `TASKS.md` lists D-281's clear
  button under F15. Test: review (text only).
- AC-9: The Input guideline covers `icon`, `end` and `InputButton`; Input's Storybook page gets a
  search story with made-up trail content and shows InputButton's props table (it's a part, D-180);
  both are exported from the package. Test: `test/docgen.test.ts` › Input's icon and button props tables; `test/catalog.test.ts` (input page, its stories and both props tables); `test/guidelines.test.ts` › explain Input's icon and button; `test/readme.test.ts`

## Approach

`Input` with `icon` or `end` wraps the `<input>` in a `span.tl-input-group` (an inline grid, like
Select's wrapper). The icon and the end slot are placed over the input's padding with logical
properties, and the input gets matching padding at that side, so its text and the browser's clear
button stop before them. `className`, the ref and every other prop still go to the `<input>`, so Field
wiring doesn't change. `InputButton` is its own small button: a 44×44px tap area on phones and touch screens
that fills the field's height (36px on desktop), with a 32px visible shape inside it for hover, press and focus, as the mockup draws it, in a
`Tooltip`. Input passes its `disabled` to the button through a small context. A ghost `Button` was the
alternative, but its pressed fill would cover the field's border
and corners on phones, where it grows to 44px.

## Differences from the mockup (D-082)

- The tap area is 44px wide, not 50px: the same 44px as every other tap target.
- The badge's number uses `--on-accent`, not plain white, so it keeps 4.5:1 in every palette and mode.
- A disabled field disables its button too.

## Out of scope

- tideline's own clear button: F15 adds a 44px one to the phone table's search field (D-281).
- A button at the start, text or units at the end (such as "mi"), and buttons in Textarea or Select.
- The rest of the phone search row (Select button, filter chips): F15.

## Decisions

- D-279 Input takes a button inside its end through an `end` slot, filled with a new `InputButton`
  (icon, label, count, and every button prop). (user)
- D-280 Input takes a decorative start `icon`, such as `search`. (user)
- D-281 F15 adds tideline's own 44px clear button to the phone table's search field, the same in every
  browser, instead of relying on the browser's own. (user)
- D-282 An Input with neither `icon` nor `end` renders a bare `<input>`, as before. (agent's call)
- D-283 `InputButton` is a 44×44px tap area at 760px and narrower and on touch screens, and a 36px
  square on desktop, inside the field's own height, with a 32px visible shape inside it and a tooltip
  repeating its label. A field with a button is as tall as one without. (user, D-042)
- D-284 `InputButton`'s `label` is its whole accessible name, written by the app (D-250); the badge is
  only visual and shows "99+" above 99. (agent's call)
- D-285 A plain `Input type="search"` keeps the browser's own clear button, which sits just before the
  end button. (agent's call)
- D-286 `Input disabled` disables its `InputButton` too; with filters on (`count` above 0) the button's
  icon is `--accent-text`. (agent's call)

## Tasks

- [x] T1: `Input` `icon` and `end`, `InputButton`, exports, tests — `src/components/field/Input.tsx`,
      `InputButton.tsx`, `field.css`, `InputButton.browser.test.tsx`, `src/index.ts`, `README.md`, `test/readme.test.ts`, `test/docgen.test.ts`
- [x] T2: Touch, hover, high-contrast and contrast coverage — `InputButton.browser.test.tsx` (the shared
      touch test finds controls by their text, and this button has none), `src/components/forced-colors.browser.test.tsx`
- [x] T3: Guideline and stories — `docs/guidelines/input.md`, `docs/guidelines/inputs.md`,
      `stories/components/input.stories.tsx`, `input.mdx`, `test/catalog.test.ts`,
      `test/guidelines.test.ts`
- [x] T4: Bookkeeping — `DECISIONS.md` (D-279 to D-286, in the first commit), `TASKS.md` (tick the Input end button entry; add D-281 under F15),
      `docs/PLAN.md` (tick F13c), `docs/features/sheet-side-placement.md` (done)
