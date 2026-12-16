# npm repository URL

Status: in review

## Goal

Publishing warns that npm "auto-corrected some errors" in `package.json`, because `repository.url`
isn't in npm's preferred form. Using that form removes the warning, so a real problem in a Release
run's log stands out.

## Acceptance criteria

- AC-1: `repository` in `package.json` has type `git` and the URL
  `git+https://github.com/tolerl1/tideline.git`, exactly. Test: `test/package.test.ts` › names its
  repository in the form npm publishes, which trusted publishing matches
- AC-2: Given the new URL and an unused version number, when `npm publish --dry-run` runs with the
  Release workflow's flags, then npm reports no auto-corrected fields. The old URL still triggers the
  warning. Checked by hand in a copy outside the repo, with both outputs in the PR, because tests here
  never touch the network.
- AC-3: The new URL equals the one npm holds for 0.1.1, and names the same repository as that release's
  provenance, including upper and lower case. Checked by hand against the registry, with the result in
  the PR.
- AC-4: No doc gives the old URL as the value of `repository.url`. Links to the GitHub website stay as
  they are. Checked by searching the repo.

## Approach

Change the test first, to see it fail, then the one value. What reaches the registry doesn't change.
The alternative, leaving the warning, costs nothing today but could hide a real correction later.

A dry run doesn't sign in or check trusted publishing, so AC-3 compares with the real 0.1.1 release
instead. The next release is the first to use the new value for real. If it fails on the repository
check, revert this value.

PR title: `chore: use npm's preferred repository URL`. `chore` releases nothing (D-157), so the Release
run after the merge should pass and publish nothing.

## Out of scope

- A new npm release.
- Other `package.json` fields, such as `homepage` and `bugs`.

## Decisions

- D-170 `repository.url` is `git+https://github.com/tolerl1/tideline.git`, the form npm publishes.
  (user)

## Tasks

- [x] T1: URL and test — `package.json`, `test/package.test.ts`
- [x] T2: docs — the URL in AC-9 of `docs/features/npm-release.md`, edited in place, and `DECISIONS.md`
- [x] T3: dry run and registry comparison, recorded in the PR
- [x] T4: housekeeping — `docs/features/skeleton-alert-fixes.md` (status `done`, since #23 is merged)
