# Skeleton lines and Alert label fixes

Status: in review

## Goal

Fix two edge cases in the components. A `Skeleton` with infinite `lines` throws, which can take down
the page around it. An `Alert` with an empty `toneLabel` makes screen readers read a lone colon.
Merging this also releases v0.1.1, the first version published by GitHub Actions.

## Acceptance criteria

- AC-1: Given `lines={Infinity}`, when a `Skeleton` renders, then it draws one full-width line and
  doesn't throw. `NaN` and `-Infinity` still draw one line too.
  Test: `skeleton.browser.test.tsx` › Skeleton › draws one full line for lines={%s}
- AC-2: Given a `toneLabel` of `""` or `"   "`, when an `Alert` renders, then its text is only its
  title and message: no tone word, colon or empty hidden element.
  Test: `Alert.browser.test.tsx` › wording › leaves out the tone word and its colon for an empty or
  blank label
- AC-3: Given any other `lines` or `toneLabel`, or none, then nothing changes.
  Test: the existing `Skeleton` and `Alert` tests, with their expectations unchanged

## Approach

`Skeleton` uses `lines` only when it's finite, and 1 otherwise. `Alert` renders its hidden tone word
only when `hasContent(toneLabel)`, the check it already uses for its title. The `Infinity`, empty and
blank cases run against the old code first, to see them fail.

The alternative for an empty label was falling back to the default English word. It lost because an
app that passes `""` chose to leave the word out, and English could be wrong in a translated app.

PR title: `fix(components): handle infinite skeleton lines and empty alert tone labels`. It releases a
patch and becomes the changelog line.

## Release

1. When the PR is ready and CI has passed, stop. Remind the owner to save npm's Trusted publishing
   settings: user `tolerl1`, repository `tideline`, workflow `release.yml`, no environment,
   `npm publish` allowed.
2. Merge only when the owner says "merge".
3. Check that the Release run passed, npm has 0.1.1 as `latest` with provenance, the `v0.1.1` tag is
   on the merge commit, and the GitHub Release has the changelog line.
4. If anything fails, report it before retrying.

## Out of scope

- A limit on very large finite `lines`.
- The other items in `TASKS.md`.

## Decisions

- D-168 A `Skeleton` with infinite `lines` draws one line. (from `TASKS.md`)
- D-169 An `Alert` with an empty `toneLabel` has no tone word, with no fallback to the default. (from
  `TASKS.md`) A blank label counts as empty. (agent's call)

## Tasks

- [x] T1: Skeleton — `src/components/skeleton/Skeleton.tsx`, `skeleton.browser.test.tsx`
- [x] T2: Alert — `src/components/alert/Alert.tsx` (including the `toneLabel` comment),
      `Alert.browser.test.tsx`, `docs/guidelines/alert.md`
- [x] T3: bookkeeping — `TASKS.md`, `DECISIONS.md`, `docs/features/ci-check-names.md` (status `done`)
