# Release on demand

Status: in review

## Goal

Today every merge to `main` that warrants a version publishes one. The owner wants to choose when a
release happens: merges pile up, and one run started by hand from the Actions tab releases them all,
with the version and changelog git-cliff works out from everything since the last tag. A dry run
shows what would ship without shipping it.

## Acceptance criteria

- AC-1: `.github/workflows/release.yml` runs only on `workflow_dispatch` ("Run workflow"). Its `on:`
  has no `push` key. The file keeps its name, so npm's trusted publisher still matches. Its header
  comments say it runs when the owner starts it. Test: `test/release.test.ts` › the Release workflow ›
  runs only when started by hand, one at a time, and is never cancelled halfway (replaces "runs only
  on pushes to main")
- AC-2: The form has one input, `dry_run`: `type: boolean`, `default: false`. It reaches the plan
  script as the `DRY_RUN` environment variable, never pasted into a `run:` line. Test: the Release
  workflow › has a dry-run checkbox, off by default, passed to the plan script through its environment
- AC-3: The plan script checks `GITHUB_REF` first, before it asks git or git-cliff anything.
  - Anything but `refs/heads/main` (another branch, a tag, or unset) fails with "Start a release from
    main, not <ref>." and asks nothing of git-cliff.
  - This stops mistakes, such as picking the wrong branch in the form. It isn't a security boundary:
    a run uses the workflow file from the branch it starts on, so anyone with write access could
    remove it. Write access is the boundary, as it was with a push trigger (D-324).

  Test: `release-plan.mjs` › refuses to run anywhere but main (a branch, a tag, unset)

- AC-4: Started on `main`, the version is git-cliff's `--bumped-version` over every commit since the
  newest `vX.Y.Z` tag, as now. Test: `release-plan.mjs` › gives the next version without its v
  (existing)
- AC-5: The run's summary page (`$GITHUB_STEP_SUMMARY`) says what happened, and the run succeeds:
  - **A version:** "Next version: X.Y.Z" and the changelog that will ship. It comes from
    `git-cliff --tag vX.Y.Z --strip all vLAST..<GITHUB_SHA>`, the same command and range the publish
    script uses. The changelog comes from commit titles, which already go into public release notes;
    the plan job is read-only, and the summary is Markdown only.
  - **No release:** "No release:" and the reason: no tag yet, nothing since vLAST warrants a release,
    or main has moved on.
  - **Unset `GITHUB_STEP_SUMMARY`** (running the script by hand): it prints to the log only.

  Test: `release-plan.mjs` › writes the version and its changelog to the summary (and checks the
  stub got `--tag v0.1.1 --strip all v0.1.0..<sha>`); › says why there's no release in the summary

- AC-6: With `DRY_RUN=true`:
  - The summary starts "Dry run: nothing was published." Then comes the same text as AC-5: the
    version and changelog, or "No release:" and why.
  - The `version` output is empty, so nothing is built, published or tagged.
  - The ref check still applies.

  Test: `release-plan.mjs` › a dry run shows the version and changelog but gives no version; › a dry
  run with nothing to release says so

- AC-7: Unchanged:
  - one release at a time, never cancelled halfway;
  - only the publish job can write;
  - it installs nothing;
  - no npm token;
  - actions pinned to SHAs;
  - the publish script's own guards.

  Test: the existing Release workflow and `release-publish.mjs` tests. The test sandbox now sets
  `GITHUB_REF=refs/heads/main` and a summary file by default, and the existing plan tests also check
  the summary.

- AC-8: Docs:
  - The README's release paragraph says a merge no longer publishes. The title decides what goes in
    the next release, and the owner starts one from Actions → Release → Run workflow, with Dry run to
    preview.
  - `AGENTS.md`'s CI section says the same.
  - `DECISIONS.md` records D-322 to D-325.
  - `TASKS.md` gets a follow-up: a `release` environment limited to `main`, named in npm's trusted
    publisher, to make main-only a hard limit.
  - `docs/features/data-table-states.md` is marked `done`. That's the usual step for the doc merged
    before this branch, in its own commit.

  Test: `test/readme.test.ts` › describes releases started by hand (new)

## Approach

Change the trigger and pass `inputs.dry_run` to `scripts/release-plan.mjs` as `DRY_RUN`. The plan
script works in this order:

1. Check `GITHUB_REF`.
2. Check the tip of main and the tags (as now), then ask git-cliff for the bump (as now).
3. Write the summary: the version and changelog, or the reason there's none.
4. Write `version`, which is empty for a dry run.

The later steps already skip on an empty `version`.

Alternative: a job-level `if: github.ref == 'refs/heads/main'`. It lost because a skipped job shows
green with no reason, while a failing step says why. Older feature docs (such as `npm-release.md`)
are records of what was built then, and stay as they are.

## Out of scope

- A GitHub environment limited to `main` (a follow-up in `TASKS.md`), choosing the version by hand,
  prereleases or a schedule.
- Changing how git-cliff groups commits (`cliff.toml`).

## Decisions

- D-322 Releases run only when the owner starts the Release workflow by hand, not on every push to
  `main`. A merge's title still decides what goes in the next release. The file stays `release.yml`
  for npm's trusted publisher. Amends D-154's "release on push to `main`". (user)
- D-323 The Run workflow form has a Dry run checkbox, off by default, that shows the next version and
  changelog without publishing. (user)
- D-324 A run started anywhere but `main` fails with a reason. That stops mistakes; write access stays
  the real boundary, with no main-only environment for now. (user)
- D-325 Every run writes what it did, or why it didn't, to its summary page, and a run with nothing to
  release succeeds. (agent's call)

## Tasks

- [x] T1: Records — this doc, `DECISIONS.md`, `TASKS.md`; `docs/features/data-table-states.md` in its
      own commit
- [x] T2: Trigger, input, ref check, summary and dry run (AC-1 to AC-7) —
      `.github/workflows/release.yml`, `scripts/release-plan.mjs`, `test/release.test.ts`
- [x] T3: Docs (AC-8) — `README.md`, `AGENTS.md`, `test/readme.test.ts`
