# Release script messages

Status: in review

## Goal

A release that couldn't read `main` ended as if all was well, and the message for a run that `main` had moved
past promised that another run would cover it, which stopped being true when releases became started by hand
(D-322). Last of the four PRs that clear the Later list (D-431).

## Acceptance criteria

- AC-1: Given the tip of `main` can't be read, when the publish script runs, then it stops with an error and
  publishes nothing (before: it said `main` had moved on, and succeeded); a missing release for a version
  already on npm is still added. Test: `release.test.ts` › release-publish.mjs › stops with an error when it
  can't read the tip of main, › still adds a missing release then…; the plan script's own check: ›
  release-plan.mjs › fails when it can't read the tip of main
- AC-2: Given npm or gh can't start, when the publish script runs, then the error names the command and
  nothing changes. Test: › changes nothing, and says which command, when npm / gh can't start
- AC-3: Given `main` has moved on, when either script runs, then it says to start a new run to release the
  newer commit. Test: › gives none when main has moved on, › publishes nothing once main has moved on…

## Approach

One check in the publish script, the same as the plan script's, and one sentence shared by both. The tests
run the real scripts in a throwaway repository with stand-ins for npm, gh and git-cliff, and compare the whole
message. AC-2 already worked: its tests keep it so.

## Out of scope

- A `release` environment that only `main` can use (D-324), which stays in `TASKS.md`.
- `release.yml` itself: no change to what a run does or who can start it.

## Decisions

- D-441 The publish script needs the tip of `main` only to publish. (agent's call)

## Tasks

- [x] T1: the scripts and their tests — `scripts/release-publish.mjs`, `scripts/release-plan.mjs`,
      `test/release.test.ts`
- [x] T2: bookkeeping — `TASKS.md`, `DECISIONS.md`
