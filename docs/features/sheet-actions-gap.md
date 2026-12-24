# Sheet: more room above the action buttons

Status: in review

## Goal

A sheet's buttons sit 12px under its content, while fields in a form are 20px apart, so the buttons
look attached to the last field. The gap becomes 20px (`--space-5`) in every sheet that has action
buttons, on phones and computers, so the buttons read as the sheet's foot.

## Acceptance criteria

"The gap" runs from the bottom edge of the box above the buttons to the top edge of the first row of
buttons. That box is the sheet's body, or its description or title when it has no body. In "Filter and
sort" and row details it's the last row or field, not the body's box.

- AC-1: Given a `Sheet` with content and `actions`, at 390px and at 1280px wide, then the gap is 20px,
  and it comes from `--space-5` (changing the token changes the gap). Test: `Sheet.browser.test.tsx` › the gap above the buttons (D-553) › is 20px under a sheet's content at …, from --space-5
- AC-2: Given a confirmation (`role="alertdialog"`) with a title, a description and no content, then
  the gap under the description is 20px: at 390px, where the buttons stack, and at 1280px, where they
  sit side by side. Test: › is 20px under a confirmation's description at …, stacked or side by side
- AC-3: Given a drawer (`placement="end"`), at 390px and 1280px wide, with content too long to fit,
  then with the content scrolled to its end the gap is 20px, from `--space-5`; the buttons are wholly
  in view at the top and the end of the scroll; and with short content the buttons stay at the
  drawer's foot. Test: › is 20px under a drawer's content at …, scrolled to its end, with the buttons in view; › keeps a short drawer's buttons at its foot at …
- AC-4: Given a `PickerSheet`, with and without content under its chips, at 390px and 1280px wide,
  then the gap is 20px. Test: `PickerSheet.browser.test.tsx` › has 20px above its buttons at … (with more content: …), from --space-5 (D-553)
- AC-5: Given the table's "Filter and sort" sheet, on its first page and on a filter's page, at 390px
  and at 1280px (a narrow table in a wide window), then the gap between the last row or field and the
  buttons is 20px. With keyboard focus on a page's last field and the page scrolled to its end, the
  field's focus ring (2px, 2px away) is wholly inside the scrolling box, and 16px above the buttons.
  Test: `SheetGap.browser.test.tsx` › "Filter and sort" › has 20px between its first page's last row and its buttons at …; › has 20px between a filter page's last field and its buttons at …; › shows the last field's whole focus ring at …, 16px above the buttons, at the scroll's end
- AC-6: Given the table's row details sheet, with fields only and with row actions, at 390px and
  1280px, then the gap from the last field's or action row's box to Close is 20px, from `--space-5`.
  With content taller than the screen, Close stays wholly in view at the top and the end of the scroll,
  on the sheet's own fill, and a control that gets keyboard focus stops at least 8px above the foot,
  as today. Test: `SheetGap.browser.test.tsx` › row details › has 20px between its last field and Close at …, from --space-5; › has 20px between its last action row and Close at …; › keeps Close in view at … on the sheet's own fill, …; › stops a control that gets keyboard focus 8px or more above the foot
- AC-7: Given buttons that stack (a confirmation at 600px and narrower) or wrap (three long buttons at
  320px wide), then they stay 8px apart from each other, as today. Test: `Sheet.browser.test.tsx` › keeps a confirmation's stacked buttons 8px apart; › keeps buttons that wrap at 320px 8px apart, …
- AC-8: The sheet's padding (16px, 20px in a `PickerSheet`), its 12px distance from a phone's edges,
  its safe-area insets and the 16px between the title block and the content are unchanged: the
  existing tests for them pass untouched. Test: `Sheet.browser.test.tsx` › matches the reference panel …; › sits 12px from the phone's edges, …; `safe-areas.browser.test.tsx`; `PickerSheet.browser.test.tsx`, all unchanged. One older check of the 12px itself (› shows a 16px semibold title, …) now reads 20px
- AC-9: Given a window 320px wide and 360px tall, then in a drawer, "Filter and sort" (a filter's page
  with Clear, Cancel and Apply) and row details, with content too long to fit: the buttons are wholly
  in view, and at least 160px of content shows (in row details, the sheet's visible height above the
  foot). Test: `Sheet.browser.test.tsx` › at 320px by 360px a drawer shows its buttons and 160px or more of content; `SheetGap.browser.test.tsx` › at 320px by 360px shows Clear, Cancel and Apply …; › at 320px by 360px shows Close …
- AC-10: The navigation's More sheet, which has no action buttons, lays out as before: its existing
  tests pass untouched. Test: the navigation's browser tests, unchanged
- AC-11: `docs/guidelines/sheet.md` says the buttons sit 20px (`--space-5`) below the content, and
  `docs/guidelines/spacing.md` lists it under `--space-5`. Test: `test/guidelines.test.ts` › say a sheet's buttons sit 20px below its content, as the sheets have it (D-553)
- AC-12: `docs/features/iphone-date-reset.md` has status `done`.

## Approach

The gap is set in three places, each for its own layout, and each takes `var(--space-5)` in place
of `0.75rem`: the margin above `.tl-sheet__actions` in `sheet.css` (forms, confirmations,
`PickerSheet`, "Filter and sort"), the padding above a drawer's pinned foot in `sheet.css`, and the
padding inside the row details' pinned, filled foot in `data-table.css`. The row details' room for a
focused control (`scroll-padding-block-end`) grows from 5rem to 5.5rem, since its foot is 8px taller.
"Filter and sort" needs no rule of its own: its body still gives the last field's ring 4px and takes
4px back from the gap, so the gap reads 20px. No component code, props or markup change.
Alternative considered: one custom property read by all three rules. It lost: three uses of one token
are simpler, and apps have no call to tune this gap.

Short windows: 20px costs 8px of content height. At 360px tall that leaves about 198px of scrolling
content in "Filter and sort" and 204px in a drawer, so 20px stays everywhere with no special case;
AC-9 measures it.

## Out of scope

- Pinning the buttons of a plain sheet, a confirmation or a `PickerSheet` while their content
  scrolls: they scroll as one piece, as today (user). Noted in `TASKS.md`.
- The gap between the buttons, the sheet's side and bottom padding, and safe areas (user).
- A drawer clips the focus ring of a field as wide as its content, at the sides and, for a last field
  at the scroll's end, at the bottom. Measured while building, and noted in `TASKS.md`.
- The reference mockup, left as given.

## Decisions

- D-553 A sheet's action buttons sit 20px (`--space-5`) below its content, matching the gap between
  fields in a form; 12, 16, 18, 20 and 24px were compared. (user)
- D-554 It applies to every sheet with action buttons, at every width: forms, confirmations,
  `PickerSheet`, the table's "Filter and sort" and row details, and drawers. (user)
- D-555 In row details the 20px is measured from the last line's box, as everywhere else, so the last
  field's text sits 28px above Close. (user)
- D-556 A plain sheet, a confirmation and a `PickerSheet` still scroll as one piece; only the drawer,
  "Filter and sort" and row details pin their buttons. (user)
- D-557 No smaller gap in short or narrow windows: 20px costs 8px of content height. (agent's call)
- D-558 Row details keep a focused control 8px clear of the taller foot: 88px of scroll padding, up
  from 80px. (agent's call)
- D-559 The three rules use `--space-5` directly, with no new custom property. (agent's call)
- D-560 This is a deliberate difference from the reference design (D-082). (agent's call)

## Tasks

- [x] T1: This doc, D-553 to D-560 in `DECISIONS.md`, `docs/features/iphone-date-reset.md` set to
      `done` — `docs/features/sheet-actions-gap.md`, `DECISIONS.md`, `docs/features/iphone-date-reset.md`
- [x] T2: Tests first, failing at 12px: the gap in a form sheet, a confirmation, a drawer and a
      `PickerSheet`, the buttons' own spacing, and the short window —
      `src/components/sheet/Sheet.browser.test.tsx`, `src/components/sheet/PickerSheet.browser.test.tsx`
- [x] T3: Tests first, failing at 12px: the gap, the ring and the short window in "Filter and sort"
      and row details — the table's browser tests
- [x] T4: The CSS change — `src/components/sheet/sheet.css`, `src/components/data-table/data-table.css`
- [x] T5: Guidelines and their test, and the `TASKS.md` note — `docs/guidelines/sheet.md`,
      `docs/guidelines/spacing.md`, others that describe the foot, `test/guidelines.test.ts`, `TASKS.md`
- [x] T6: Before and after pictures at 390px and 1280px wide of each kind of sheet, sent in chat, not
      committed. Full `pnpm check`. WebKit wouldn't start in the build container, so `pnpm test:webkit`
      and `pnpm test:iphone` are left to the PR's `ci` job, which runs every engine.
- [x] T7: The PR, titled as a `fix` for `components`, with the word check's result only (never the
      words) and the deliberate difference from the reference design.
