# Small component fixes

Status: in review

## Goal

Small bugs in published components, collected in the Later list while the data table was built. Second of
the four PRs that clear it (D-431), and the one that reaches the next patch release.

## Acceptance criteria

- AC-1: Given the details sheet with an Open link (`rowHref`), when it's clicked with Ctrl, ⌘, Shift or
  Alt held, then the sheet stays open; a plain click still closes it, and a middle click still doesn't.
  Test: `StackedLayout.browser.test.tsx` › the details sheet › stays open when Open is clicked with …
- AC-2: Given an `Input` whose `end` holds nothing (`true`, `""`, `[]`, an empty fragment), when it's
  drawn, then its padding is the same as with no `end`; and given a fragment whose button comes and goes
  while typing, then the field keeps its focus and text. Test: `InputButton.browser.test.tsx` › an end
  with nothing in it
- AC-3: Given an app that doesn't act on a chip's removal, when that filter goes later and focus has moved
  on, then focus stays where it is; with focus still on the chip, it still moves on. Test:
  `StackedLayout.browser.test.tsx` › chips › whose removal the app doesn't act on at once
- AC-4: Given select mode's open Actions menu and a press outside it, when another pointer is cancelled,
  then that press's click still only closes the menu; the pressing pointer's own cancel still forgets it.
  Test: › actions menu › a tap outside only closes it, whatever … does; › a press outside that became a
  scroll leaves the next key's click alone
- AC-5: Given a tooltip on show in Chromium, when the browser's log is read, then it has no
  `position-visibility` warning. Test: `Tooltip.browser.test.tsx` › the browser's log
- AC-6: Given the patterns story with a delete's Undo toast on show, when an edit is saved, then that toast
  goes at once. Test: `table-patterns.browser.test.tsx` › edit › takes a held delete's Undo away…

## Approach

Each fix is a few lines in the component that has the bug, with a test that failed before it. The chip
listens for focus leaving it instead of comparing chip keys, so a filter that goes later never takes focus
from elsewhere. The `Input` keeps its wrapper around an empty `end`; dropping it was considered, and would
lose focus when a clear button appears. The story isn't published, but its fix is too small for its own PR.

## Out of scope

- How `InputButton` looks: it keeps having no transition.
- The tests that can pass without proving anything, and the release script's messages: the next two PRs.

## Decisions

- D-433 Ctrl, ⌘, Shift and Alt keep the details sheet open. (agent's call)
- D-434 An empty `end` keeps the wrapper and drops the padding. (agent's call)
- D-435 A chip's tap gives it focus, and its move is forgotten once focus leaves. (agent's call)
- D-436 Tooltip uses only the new `position-visibility` spelling. (agent's call)

## Tasks

- [x] T1: the fixes and their tests — `DetailsSheet.tsx`, `FilterChips.tsx` and `DataTable.tsx` in
      `src/components/data-table/`, `src/components/field/Input.tsx`, `src/components/tooltip/tooltip.css`
- [x] T2: the story, and wording — `stories/support/table-patterns.tsx`, `docs/guidelines/input.md`,
      `src/components/sheet/Sheet.tsx`
- [x] T3: bookkeeping — `TASKS.md`, `DECISIONS.md`
