# Two tests that check what they say

Status: in review

## Goal

Two follow-ups from `TASKS.md`, for whoever maintains tideline. One test opens every docs page inside one 60-second
limit and runs out of time in WebKit; another passes even when the behavior it's named for is gone. One `test:` PR,
with no component change and no release.

## Acceptance criteria

- AC-1: Given the built Storybook, when its check runs, then each docs page has its own test that its links go to a
  page that exists. The 60-second limit, the pages, the links looked at and the rule for a broken link stay the same.
  Test: `docs-pages.check.ts` › links between guidelines › all go to a page that exists, from …
- AC-2: Given the development container, when that check runs in WebKit, then every one of those tests passes, where
  the single test timed out at 60 seconds. Proof: before and after times in the PR.
- AC-3: Given a link to a page that doesn't exist, then only the tests of the pages with that link fail, and each
  names its page and the link. Proof: break one link for a moment, run, put it back; result in the PR.
- AC-4: Given a table scrolled sideways so that Region's sort button starts under the pinned Trail column, when
  Shift+Tab moves focus to it, then the table scrolls until the button is clear. The test first checks that the
  button is under the pinned column and still inside the box's edges. Test: `DataTable.browser.test.tsx` › focus
  scrolls clear of the pinned area
- AC-5: The same in right-to-left text, where the column is pinned to the right. Test:
  `DataTable.browser.test.tsx` › focus scrolls clear of the pinned area in right-to-left text
- AC-6: Given `scrollPaddingInlineStart` taken out of `DataTable.tsx`, then both focus tests fail in Chromium, WebKit
  and the emulated iPhone; with it back, both pass in all three and in the late run. Proof: both results in the PR,
  and no change to `DataTable.tsx` in the diff.
- AC-7: `pnpm check`, `pnpm test:webkit`, `pnpm test:iphone` and `pnpm test:catalog:webkit` pass.

## Approach

The links test runs once per docs page, with the same check inside. The focus test used to tab forward to a button
that was out of view, so the browser scrolled to it anyway. The new ones start on Region's resize handle and go back
with Shift+Tab: the button there is covered but inside the box, so without the padding the browser sees no need to
scroll. Alternative for the links: check them in the phone-width test, which already opens each page. It would save
about a minute, but one test would then check two things.

## Out of scope

- Component changes. If a stronger test finds a component problem, the test stays unchanged, the owner is told, and
  the problem goes in `TASKS.md`.
- Making the Storybook check faster overall: it opens the same number of pages.

## Decisions

- D-473 Each docs page gets its own links test, under the same 60-second limit. (user)
- D-474 The focus test goes backward, with Shift+Tab, to a button that starts under the pinned column, and checks
  that first. (agent's call)
- D-475 The focus test has a right-to-left version. (user)

## Tasks

- [x] T1: One links test per page — `test/catalog/docs-pages.check.ts`
- [x] T2: The stronger focus tests, proved without the padding —
      `src/components/data-table/DataTable.browser.test.tsx`
- [x] T3: Tick both in `TASKS.md`; mark `docs/features/tooltip-after-scroll.md` done
