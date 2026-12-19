# Sheet's side placement

Status: in review

## Goal

The data table opens a row's details, or a bulk edit form, in a drawer at the side of the screen
(D-228, D-252). Sheet today sits along the foot of a phone or centred on wider screens. This adds a
side placement: a modal drawer at the end edge, full height, with a built-in × to close it. This is
F13b, the second of four F13 PRs.

## Acceptance criteria

- AC-1: Given `placement="end"` on a screen 601px or wider, the sheet is flush with the right edge
  (left in right-to-left text), the full height of the screen, 380px wide (at most 90% of the
  screen), with square corners and a border on its inner edge. Below 601px it fills the screen, with no border
  or corners, and pads its content clear of the notch and home bar (safe areas); there the × is the
  only way to close it by tap. Without `placement`, or with `"auto"`, the sheet is placed as today.
  Test: `Sheet.browser.test.tsx` › the end placement (at 1280px, at 390px with safe areas, and in
  right-to-left text: edge, border side and × position).
- AC-2: The title row and the actions stay in place while the content between them scrolls when it's
  taller than the screen. Test: `Sheet.browser.test.tsx` › the end placement › scrolls only its
  content.
- AC-3: An end sheet shows a × button at the end of its title row, named `closeLabel` ("Close" by
  default), with a tooltip that repeats the name. Pressing it calls `onClose` once. A sheet without
  `placement="end"` has no ×. Test: `Sheet.browser.test.tsx` › the close button.
- AC-4: When an end sheet opens, focus goes to the first control in its content or actions, such as
  the first field of an edit form; the × never counts as the first control. When there's none, focus
  goes to the panel itself, so the first Escape closes it (a focused × would open its tooltip, and
  Escape would only hide that). When it closes, focus goes back to where it was. Escape and a click
  on the backdrop call `onClose`, Tab stays inside, and the page behind doesn't scroll, as for every
  sheet. Test: `Sheet.browser.test.tsx` › the end placement › focus (a drawer with a form, a
  drawer with only actions, a drawer with no controls); existing Sheet tests run with
  `placement="end"` too.
- AC-5: An end sheet slides in from its edge over 200ms (the backdrop fades), from the left in
  right-to-left text, without motion under reduced motion. Test: `Sheet.browser.test.tsx` › slides
  in….
- AC-8: `PickerSheet` doesn't take `placement` or `closeLabel`: it stays a bottom or centred sheet.
  Test: a `@ts-expect-error` line in `PickerSheet.browser.test.tsx`, checked by `pnpm typecheck`.
- AC-6: The × keeps a 44px tap area at 760px and narrower and on touch screens, has hover only in
  `@media (hover: hover)` and a pressed look (it's a ghost `Button`), and its icon and the title stay
  readable on `--card` in both palettes and both modes. In high-contrast mode the drawer keeps its
  edge. Test: `Sheet.browser.test.tsx` › a drawer's × is a 44px tap area inside the drawer; %s in
  %s mode › keeps a drawer's title at 4.5:1 and its × at 3:1; `forced-colors.browser.test.tsx` › a
  drawer keeps its edge. The ×'s hover and pressed looks are `Button`'s, tested there.
- AC-7: The Sheet guideline explains the end placement, the ×, and when to use it; `choosing.md`
  doesn't change (a sheet isn't a control); Sheet's Storybook page has a drawer story with a made-up
  trail's details and row actions. Test: `test/catalog.test.ts`; `test/guidelines.test.ts`;
  `pnpm test:catalog`.

## Approach

A new `placement` prop, `"auto"` (default, today's behaviour) or `"end"`, sets a `data-placement`
attribute that the CSS keys off. An end sheet is a flex column: a header row (title and ×), the
description, a scrolling body, and the actions at the foot. The × is a ghost icon-only `Button` with
`Icon name="close"` in a `Tooltip`. After `showModal`, if the browser focused the ×, focus moves to
the first other control, or to the panel itself (`tabIndex={-1}`) when there's none. On phones the
panel uses `100dvh` and `env(safe-area-inset-*)` padding. The slide uses `translate` keyed to the direction
(`:dir(rtl)` reverses it). Alternative: a separate `Drawer` component; it lost because it would
repeat all of Sheet's focus, Escape and backdrop handling (D-255 asks for a placement on Sheet).

## Out of scope

- Keeping the actions above the on-screen keyboard while typing (the browser decides how the page
  resizes)
- A `"start"` placement (can be added later without breaking anything), a non-modal drawer, closing
  animations, swipe to close
- The table's details drawer itself (F14), the Input end button (F13c), Popover (F13d)

## Decisions

- D-271 Sheet takes `placement`: `"auto"` (default) or `"end"`. No `"start"` yet. (user)
- D-272 An end sheet always shows a × named by `closeLabel` ("Close"); other sheets have none.
  (user)
- D-273 Below 601px an end sheet fills the screen, rather than turning into a bottom sheet, so a
  details or edit drawer keeps its pinned title, × and actions. (user asked for one; agent's call)
- D-274 The drawer is modal, with a backdrop: it keeps focus, as D-254 asks, so the page behind
  can't be used while it's open. (agent's call)
- D-275 It's 380px wide (at most 90% of the screen), full height, flush to the edge with square
  corners, and slides in over 200ms. (agent's call)
- D-276 Its title row and actions stay put and only the content scrolls. (agent's call)
- D-277 Focus goes to the first control in the content or actions, else to the panel itself, never
  first to the ×: an edit form starts on its first field, and Escape closes a details drawer at
  once. (user)
- D-278 `PickerSheet` doesn't take `placement` or `closeLabel`. (agent's call)

## Tasks

- [x] T1: `placement` and `closeLabel`, the end layout, the ×, focus, with tests —
      `src/components/sheet/Sheet.tsx`, `sheet.css`, `Sheet.browser.test.tsx`, `PickerSheet.tsx`,
      `PickerSheet.browser.test.tsx`
- [x] T2: Tap area and high-contrast coverage — `src/components/sheet/Sheet.browser.test.tsx`,
      `src/components/forced-colors.browser.test.tsx`
- [x] T3: Docs and stories — `docs/guidelines/sheet.md`, `stories/components/sheet.stories.tsx`,
      `test/catalog.test.ts`
- [x] T4: Bookkeeping — `TASKS.md` (tick the side Sheet entries), `docs/PLAN.md` (tick F13b),
      `DECISIONS.md`, `docs/features/menu-items-icons.md` (done)
