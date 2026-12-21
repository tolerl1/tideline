# Tests that can fail

Status: in review

## Goal

Some tests passed whatever happened to the thing they guard: they fell back to the whole page when a part
was missing, copied a value instead of comparing it, or matched the text of a file. Third of the four PRs
that clear the Later list (D-431).

## Acceptance criteria

Each was shown by breaking the guarded code, seeing the test fail, and putting it back.

- AC-1: Given a missing part (chip, row, box, check mark, tooltip), when the high-contrast, touch, skeleton
  and stacked-table tests look for it, then they stop with an error; and the radio check mark's color is
  checked at rest too. Test: `forced-colors.browser.test.tsx` › a menu's checked and empty boxes differ…,
  › a data table's filter chips and filter sheet rows…, and every test that uses `findIn`
- AC-2: Given `InputButton` with a transition and no reduced-motion rule, then its reduced-motion test
  fails, and it first proves reduced motion is on. Test: `InputButton.browser.test.tsx` › has no transition
  under reduced motion
- AC-3: Given a pair below its minimum, when the contrast page draws it, then it says "✗ Fail". Test:
  `token-pages.browser.test.tsx` › says Fail for exactly the pairs below their minimum
- AC-4: Given a theme that shouldn't follow the device, when the device changes, then the check runs once the
  page has heard the change, not after 50ms. Test: `theme.browser.test.ts` › ignores the device in light and
  dark modes, › stops following once stopped
- AC-5: Given `base.css` and `semantic.css`, when a breakpoint, font, type size, radius or shadow is missing
  from or differs in `tailwind.css`, then a test fails. Test: `tailwind.test.ts` › maps every font…, ›
  repeats the 4px spacing unit and the breakpoints…
- AC-6: Given Storybook's docs container, when the mode changes, then its theme changes. Test:
  `docs-theme.browser.test.tsx` › the docs container. The catalog check covers its wiring in `preview.tsx`,
  so the test that matched that file's text is gone
- AC-7: Given a standalone `ChoiceChip`, when it's on a phone or a touch screen, then it's at least 44px
  tall. Test: `chips.browser.test.tsx` › tap targets
- AC-8: Given the example's fake server answering every request 1.5s late, when the example check runs, then
  it passes (before: 10 of 13 failed). Test: `example.check.ts`
- AC-9: Given 24 busy processes, when "on keyboard focus, skips cut-off cells scrolled out of the table's
  box" runs 200 times on the iPhone, then every run passes (before: the box never scrolled in 8 of 61, and
  CI failed on it), and it still fails if the table picks a cell that's out of view. Test:
  `DataTable.browser.test.tsx` › long text. Added after this PR's first CI run

## Approach

The tests that looked for a part and fell back to the page now share one helper that throws. The menu test's
own helper also read an unfilled row as black in high-contrast mode, so its check at rest compared with the
wrong color; it now paints the row over the menu. Names and breakpoints come from the token files.
Considered: giving `InputButton` a transition so its test has something to check, which changes how it looks
for a test's sake.

## Out of scope

- The release script's messages: the next PR.
- Any component change.

## Decisions

- D-438 `InputButton` keeps having no transition. (agent's call)
- D-439 Tests find parts with a helper that throws. (agent's call)
- D-440 The catalog checks' `expect.poll` waits up to 5 seconds. (agent's call)

## Tasks

- [x] T1: high contrast, touch, skeleton, stacked rows — `test/find.ts` and those test files
- [x] T2: tokens, theme and Storybook — `test/tailwind.test.ts`, `src/theme/theme.browser.test.ts`,
      `stories/tokens/token-pages.browser.test.tsx`, `stories/support/docs-theme.browser.test.tsx`,
      `test/catalog.test.ts`
- [x] T3: controls — `Button.browser.test.tsx`, `chips.browser.test.tsx`, `InputButton.browser.test.tsx`
- [x] T4: the example — `test/catalog/example.check.ts`, `vitest.catalog.config.ts`
- [x] T5: the scroll race — `src/components/data-table/DataTable.browser.test.tsx`
- [x] T6: bookkeeping — `TASKS.md`, `DECISIONS.md`, `AGENTS.md`
