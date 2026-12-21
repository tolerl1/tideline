# Steady browser tests

Status: in review

## Goal

Two groups of browser tests failed now and then without a real problem, which costs CI reruns and
trust: Toast's and List's sizes for a mouse, and DataTable's "asks for the next rows near the end".
First of the four PRs that clear the Later list (D-431).

## Acceptance criteria

- AC-1: Given a test that leaves touch emulation, media features or safe areas set, when the next test
  starts, in the same file or the next one on that page, then they're back to the browser's own.
  Test: `emulation.browser.test.tsx` › is the browser's own again for the next test
- AC-2: Given one worker running Sheet's file and then Toast's and List's, when they run 10 times, then
  every run passes. Before: Toast's 40px test and two List look tests failed every time. Test: the
  existing ones, run together
- AC-3: Given 24 busy processes, when "asks for the next rows near the end" runs 400 times, then every run
  passes (before: 2 of 151 failed), and it still fails if the note never says "Loading more…". Test:
  `DataTable.browser.test.tsx` › endless scroll › asks for the next rows near the end

## Approach

Sheet's tests turn on touch emulation and never turned it off. The emulation belongs to the browser
page, not the test file, so whichever file ran next on that page measured phone sizes; the phone-sized
window wasn't the cause. `test/browser-setup.ts` already parks the mouse before every test, and now sets
the device back there too. Considered: one cleanup line in Sheet's file, which leaves the trap for the
next file. In endless scroll, the table calls `onLoadMore` and says "Loading more…" on its next render;
the test read the note between the two, so it now waits for the same text.

## Out of scope

- The window's size: each file starts at the default one, and files that change it set it themselves.
- Component changes: neither failure was a bug in a component.

## Decisions

- D-430 The device is set back in the shared setup, not in each file. (agent's call)
- D-431 The Later list is cleared in four PRs. (user)
- D-432 Finished entries leave the Later list; no JS export of the breakpoints. (agent's call)

## Tasks

- [x] T1: the setup and its test — `test/browser-setup.ts`, `src/components/emulation.browser.test.tsx`
- [x] T2: the endless scroll test — `src/components/data-table/DataTable.browser.test.tsx`
- [x] T3: bookkeeping — `TASKS.md`, `DECISIONS.md`, `AGENTS.md`, `docs/features/table-patterns.md`
