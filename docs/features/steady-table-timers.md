# Data table tests that keep their own time

Status: in review

## Goal

Two data table tests fail now and then on the emulated iPhone, on `main` too, and each failure costs a CI
rerun. Both are the test's fault, not the component's. This gives them a clock they control, so the machine's
speed no longer matters, and does the same for the tests in that file with the same mistake. A
`test(components):` PR: it changes no component and releases nothing.

## What was wrong

Measured on unchanged `main` code, on the emulated iPhone with busy processes on every core.

- "hides when the table's box scrolls or the window resizes": 5 of 30 runs failed. Traced in 24 more runs
  (5 failed): the resize hid the tooltip in all 24. The table then shows it again after 500ms, as designed
  (D-472). In all 5 failures `page.viewport()` answered the test after that; in all 19 passes, before.
- "closing an invalid range puts back the filter that's on, valid half and all": 0 of 30 here, but CI failed at
  its "no report" check. "5" is a valid range by itself, so when the second field is filled over 300ms later,
  the table rightly reports it.

## Acceptance criteria

- AC-1: Given a runner whose every answer to the test comes 600ms late, when the two tests run, then they pass
  (before: both fail every time). Test: the two tests, run with a temporary probe that isn't committed
- AC-2: Given a loaded machine, when each fixed test runs 30 times or more on the emulated iPhone, and 10 or more
  in Chromium and in WebKit, one engine at a time, then none fails. The PR gives the counts before and after
- AC-3: Given each fixed test, when what it checks is broken on purpose, then it fails; then it's put back. For
  the two tests: no hiding on a scroll, no hiding on a resize, and
  closing that reports the valid half, at once or late
- AC-4: Given the rest of the file, then every other test the probe makes fail through one of these two mistakes
  is fixed the same way, meets AC-1 to AC-3, and is listed in the PR:
  - long text: "ends in … on one line, and shows the full text after hovering it"
  - search: "reports the text after a pause, or at once on Enter", "keeps typing made while its last text comes back
    from the app", "a pending report is cancelled"
  - filters: "the text filter reports after a pause, at once on Enter, and on close", "keeps typing made while its last
    text comes back", "the number filter reports after a pause, at once on Enter, and on close", "says what's wrong with
    a range, for screen readers too, and reports nothing", "keeps typing made while its last range comes back",
    "unmounting inside the pause reports nothing"
- AC-5: Given the PR, then no test is skipped, retried or removed, no wait is longer, each fixed test still
  checks the same results, and nothing under `src/` changes but `DataTable.browser.test.tsx`
- AC-6: Given a failure that turns out to be the component's, then work stops and the owner sees it first. The PR gives
  only the word check's result

## Approach

The steps that race a timer run while the page's clock stands still (`withStillClock`, on `vi.useFakeTimers`, as
nearby tests already do), and the test moves the clock on itself. The tooltip then stays hidden until the test has
looked, and the typing pause can't run out between two fields. Meanwhile waits count frames (`framesUntil`) and
real keys come from `userEvent.keyboard`, since Vitest's polling, `type`, `fill` and clicks move a fake clock on.
A check that nothing is reported moves the clock past the pause before real time comes back, so a late report still
shows. The resize check first waits for the last scroll to be over and the tooltip to be showing, so only the resize
can hide it. Considered: listening for the tooltip's closing event. It can't miss it either, but would pass if the
tooltip came straight back.

## Results

Failures with 12 busy processes on 4 cores, 4 workers, one engine at a time. All 12 tests ran 32 times on the emulated
iPhone and 12 times each in WebKit and Chromium, before and after. After: no failures in any engine. Before:

| Test                                                                          | iPhone   | WebKit  | Chromium |
| ----------------------------------------------------------------------------- | -------- | ------- | -------- |
| "a pending report is cancelled"                                               | 26 of 32 | 1 of 12 | 0 of 12  |
| "hides when the table's box scrolls or the window resizes"                    | 3 of 32  | 0 of 12 | 0 of 12  |
| "says what's wrong with a range, for screen readers too, and reports nothing" | 2 of 32  | 0 of 12 | 0 of 12  |
| The other nine                                                                | 0 of 32  | 0 of 12 | 0 of 12  |

With every answer 600ms late, all 12 failed before, on the iPhone and in Chromium; after, each passed 4 of 4 in both.
No other test in the file failed that way.

Fourteen breaks of the component, each in a scratch copy, made the tests fail that check that behavior, and each of the
12 failed for at least one:

- Tooltip: not hiding on a scroll; not hiding on a resize; showing at once; never showing for the mouse.
- Closing an invalid range: reporting its valid half at once, or late; not putting the filter back.
- Typing: no pause; never reporting after the pause; reporting each keystroke's old text late; reporting twice;
  reporting an invalid range; the app's confirmation replacing newer typing; still reporting after unmounting.

## Out of scope

- Component changes, other test files, and `TASKS.md`.
- What a field shows when the app confirms an older text or range after a newer one was reported: the three "keeps
  typing made while…" tests check what they did before, a confirmation inside the typing pause. (user)
- Committing the slow-runner probe.

## Decisions

- D-612 A test that races one of the table's timers stops the page's clock for those steps. (agent's call)
- D-613 Late confirmations from a slow app stay as they are in this PR. (user)

## Tasks

- [x] T1: the two tests — `DataTable.browser.test.tsx`
- [x] T2: the others the probe found — the same file
- [x] T3: the runs before and after, and the deliberate breaks — results in this doc and the PR
