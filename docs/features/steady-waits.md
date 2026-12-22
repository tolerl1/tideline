# Tests that wait

Status: in review

## Goal

Some browser tests read a result once, right after a key, tap, scroll or resize, while the browser may
finish a moment later. They pass on a quiet machine and fail now and then on a busy one, which costs CI
reruns and trust. This makes them wait for the result, and adds a check that finds the next one. It's one
`test:` PR and releases nothing.

## Acceptance criteria

- AC-1: Given a browser whose late events (scroll, resize, `toggle`, `close`, media changes, animation
  frames, observers, React's deferred draws, and the scroll to a control that takes focus) come 150ms
  later still, when the browser suite runs in Chromium, WebKit and on the iPhone, then every test passes,
  except those that fail because a component is wrong (AC-9). Before: 28 tests failed, "a long column list
  scrolls on its own" among them. Test: `pnpm test:late`,
  and the same with `TIDELINE_BROWSER=webkit` and `iphone`
- AC-2: Given the same late events, when the example app's check runs in Chromium and WebKit, then every
  test passes, with the same exception. Before: 4 of 15 failed. Test: `example.check.ts`, in `pnpm test:late`
- AC-3: Given 24 busy processes, when the full browser suite runs 10 times in each engine and the catalog
  checks 3 times in Chromium and WebKit, one engine at a time, then no test fails. If
  one still does, the PR names it with its cause: one that read too early gets fixed, and one caused by a
  component goes in `TASKS.md`, since fixing it would release something. The PR lists the failures before
  (the same runs on `main`) and after, and says so if the load had to be lowered for the container's sake
- AC-4: Given the changed tests, then each still compares the same thing with the same expected value, no
  test is removed or skipped, no test body has a new fixed delay, and
  no failed test is retried. "A long column
  list scrolls on its own" still fails when the list doesn't scroll to its last item (shown by breaking it,
  then putting it back)
- AC-5: Given late mode, when an event it covers fires, then it arrives late; so the check can't quietly stop
  checking. Test: `late.browser.test.ts`, and `example.check.ts` › the page's late events come late in a late run
- AC-6: Given `pnpm check`, then it runs `pnpm test:late` in Chromium. CI doesn't, so it uses no Actions
  minutes. Checked by running it
- AC-7: Given `AGENTS.md`, then it says: after an input, wait for the result with `expect.poll` or
  `expect.element`, never measure once; and how to run the check
- AC-8: Given the PR, then it changes nothing under `src/` but tests, so nothing apps install changes
- AC-9: Given each test that failed with late events, then the PR says whether the test was impatient or the
  component is wrong when the event comes late. A component problem is listed in the PR and `TASKS.md`, and
  its test isn't changed to pass

## Approach

A probe on `main` made each late event later still: only the tests that read too early failed, so it tells a
race from the roughly 1,200 single checks after an input that are fine (React draws a click or key at once).
Each found check waits with `expect.poll` or `expect.element`; checks of what's immediate stay as
they are. The probe then stays as `pnpm test:late`: one setup file that Vitest loads only for that run,
the only place with a delay.
Considered: a rule that searches the test files for single checks after an input. It would flag those 1,200
lines and still not know which are races.

## What was wrong

Every number is from the unchanged tests on `main`. AC-1's 28 is from the first two trial probes; with the
later trials, 35 browser tests failed at least once, and 4 in the example check.

- **Impatient tests, fixed:** 34 of the 35, and all 4 in the example check. Most pressed a key once a menu or
  panel was open, but before focus had moved into it. Others read a scroll, a note or a table's rows before
  it changed, allowed 100ms for something that can take longer, or looked for words that a hidden status
  line repeats a moment later.
- **Component problems, only listed:** 1 of the 35, "hides when the table's box scrolls or the window
  resizes". The table's tooltip for cut-off text is lost when a scroll event comes after the mouse has
  settled. Tried on its own in Chromium, with nothing else delayed: the mouse rests on cut-off text, and one
  scroll event comes 100 or 300ms later. Two seconds later there's no tooltip, moving within the text
  brings none, and leaving and coming back does. Without the event it shows.
- **What `pnpm test:late` can't see:** as it is now, it finds 26 of the 35. The others mostly need React's test
  helper slowed too, which takes 4 minutes instead of a minute and a half. Nor can it see a test that waits,
  but not long enough: the loaded runs found one.

## The loaded runs

Failures with 24 busy processes on 12 cores: 10 runs of the browser suite per engine, and 3 of the catalog
checks in Chromium and WebKit, one engine at a time.

| Test                                                                                     | Engine | `main`  | Branch, first runs | Branch, final |
| ---------------------------------------------------------------------------------------- | ------ | ------- | ------------------ | ------------- |
| "a long column list scrolls on its own"                                                  | iPhone | 1 of 10 | 0 of 10            | 0 of 10       |
| "tells screen readers it's busy, then says loading, No data or the error after a moment" | WebKit | 1 of 10 | 0 of 10            | not rerun     |
| "leaves the fields to the keyboard's scrolling, with no actions to move to"              | iPhone | 0 of 10 | 1 of 10            | 0 of 10       |
| "links between guidelines all go to a page that exists"                                  | WebKit | 3 of 3  | 3 of 3             | not rerun     |

No other test failed, and Chromium had no failures. The final runs are the iPhone's only: one test changed after
the first ones, and only the iPhone had failed it.

- **"Leaves the fields to the keyboard's scrolling"** was impatient too, and `main` has the same test. It
  allowed one second for a scroll that WebKit animates. In 80 more loaded runs the scroll always came: in
  about 0.8 seconds, and 1.4 at worst. It now waits up to five, for the same result. Every `vi.waitFor` was
  then timed in one loaded run per engine: no other came near its limit.
- **"All go to a page that exists"** isn't a race: it opens all 40 docs pages within one 60-second limit,
  and WebKit runs out of time. It's in `TASKS.md`.

## Out of scope

- Component changes, including the tooltip that WebKit's late focus scroll hides on a very slow machine
  (stays in `TASKS.md`).
- Tests that check nothing happened right after an input: waiting for "still nothing" needs a fixed delay.
- Late mode in CI.

## Decisions

- D-462 One `test:` PR fixes the timing races; no loosened checks, fixed delays or retries of failed tests.
  (user)
- D-463 Races are found by making the browser's late events later still, not by searching the code.
  (agent's call)
- D-464 `pnpm check` runs the late mode in Chromium, about two minutes more before each push; CI
  doesn't, to save Actions minutes. (user)
- D-465 The Storybook and example checks count as browser tests here. (agent's call)
- D-466 Each test that fails with late events is judged first: an impatient test is fixed here; a wrong
  component is only listed, in the PR and `TASKS.md`, and its test stays as it is. (user)
- D-467 The late run keeps a list of tests that fail because a component is wrong, and expects them to fail.
  (agent's call)

## Tasks

- [x] T1: late mode, its test, the script — `test/late.ts`, `test/late-setup.ts`,
      `test/late.browser.test.ts`, `vitest.config.ts`, `package.json`
- [x] T2: DataTable — `DataTable.browser.test.tsx`, `StackedLayout.browser.test.tsx`
- [x] T3: the other components — `Popover`, `Tooltip`, `skeleton` and `focus-ring` browser tests
- [x] T4: the example — `test/catalog/example.check.ts`
- [x] T5: the loaded runs, before and after
- [x] T6: the rule and bookkeeping — `AGENTS.md`, `TASKS.md`, `DECISIONS.md`
