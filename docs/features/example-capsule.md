# The capsule in the example app, and a shorter README paragraph

Status: in review

## Goal

The example app never shows the capsule pager, one of the table's three phone footers. The README's
paragraph about the app says more than people need. And a slow runner once used up a CI job's 15 minutes.

## Acceptance criteria

- AC-1: Given the README's "Example app" paragraph, then it says "a small task app", and the sentence
  "Every task in it is invented, and its "server" runs in the page, with short delays so the loading states
  show." is gone, moved nowhere else. The links stay. Test: `test/readme.test.ts` (links); wording checked in review
- AC-2: Given the example's Tasks section at 390px with "By page" chosen, then the capsule shows, above the
  bottom navigation and not covered, before any scrolling, and its Next
  shows page 2. A toast after "Mark done" doesn't cover it.
  Test: `test/catalog/example.check.ts` › pages with the capsule, clear of the navigation and a toast, narrow
- AC-3: Given "As you scroll", then nothing changes: no capsule or pager. Given a wide screen with "By page",
  then the pager is as before. Test: the same check (narrow); › loads, searches, filters, selects and switches
  footers, wide
- AC-4: Given a slow runner, then both CI jobs have 20 minutes instead of 15 before they're cancelled. Test:
  `test/ci.test.ts` › gives each job 20 minutes, …

## Approach

`TaskTable.tsx` passes `footer={{ wide: "pager", phone: "capsule" }}` for "By page" and `"scroll"` for "As you
scroll". Its loading code already asks for a page or for more rows by the switch, which stays the same. The
browser check opens the app at 390px, reads the capsule, and checks what a press at its middle would hit.
Alternative: a third choice in the switch for the capsule; it lost because the request keeps the two.

## Out of scope

- Anything the npm package ships: the PR is titled `docs:`, so it asks for no release.
- The example's other sections, and the wording of the rest of the README.

## Decisions

- D-460 The example's "By page" is the capsule on phones and the pager on wide screens. (user)
- D-461 Both CI jobs may take 20 minutes, up from 15: slow downloads in the setup step used up `build`'s limit
  once. (user)

## Tasks

- [x] T1: README — `README.md`
- [x] T2: The example and its check — `examples/basic/src/sections/TaskTable.tsx`,
      `test/catalog/example.check.ts`
- [x] T3: The jobs' limit — `.github/workflows/ci.yml`, `test/ci.test.ts`
- [x] T4: `capsule-clearance.md` marked done
