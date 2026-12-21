# Steady CI tests

Status: in review

## Goal

Two tests failed in the CI run of the small component fixes (PR #60) without a real problem. They get
their own PR first (D-437), so that one can be judged by its own changes.

## Acceptance criteria

- AC-1: Given the patterns story with its second delete landing 300ms late, when "carries out a delete when
  a second delete replaces its toast" runs, then it passes in Chromium, WebKit and on the iPhone (before: it
  failed in all three), and it still fails if a second delete stops carrying out the first. Test:
  `table-patterns.browser.test.tsx` › delete › carries out a delete when a second delete replaces its toast
- AC-2: Given the example's fake server answering the Status filter 1.5s late, when the example check runs,
  then it passes (before: it failed with CI's error), and it still fails if the filter does nothing. Test:
  `example.check.ts` › Tasks › loads, searches, filters, selects and switches footers, wide

## Approach

The second delete waited for "Trail deleted", which the first delete's toast already said. It now deletes
two rows, so its toast says "2 trails deleted" and can't be mistaken. The status filter had one second for a
server that takes up to 0.6; the check now waits for rows that all say "Blocked", and an empty table no
longer counts. The delays above were temporary and aren't in the code.

## Out of scope

- The example check's other one-second waits, listed in `TASKS.md` for the next test PR.

## Decisions

- D-437 These two fixes get their own PR, merged first. (user)

## Tasks

- [x] T1: the second delete — `stories/support/table-patterns.browser.test.tsx`
- [x] T2: the status filter — `test/catalog/example.check.ts`
- [x] T3: bookkeeping — `TASKS.md`, `DECISIONS.md`, `AGENTS.md`
