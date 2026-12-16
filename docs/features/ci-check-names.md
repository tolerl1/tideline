# CI check names

Status: in review

## Goal

Only CI has a check named `build`, so the Main ruleset can require it without mixing it up with a Pages job. Today the Pages workflow's unnamed `build` job shows up as `build` too.

## Acceptance criteria

- AC-1: Given a pull request, CI's two checks are named `ci` and `build`. Test: `test/ci.test.ts` › has two jobs, named for the checks that main requires
- AC-2: Given a push to `main` that deploys the catalog, the Pages jobs are named `build catalog` and `deploy catalog`. Test: `test/pages.test.ts`
- AC-3: Given every workflow, exactly one job's check is named `build`, and it's CI's. Test: `test/ci.test.ts`, over all workflow files, using a job's `name`, or its ID if it has none
- AC-4: Job IDs don't change, so `deploy` still needs `build`. Test: existing tests in `test/pages.test.ts` and `test/ci.test.ts`

## Approach

Change one `name:` in `ci.yml` and add two in `pages.yml`. `README.md` and `AGENTS.md` use the new name. Nothing else in the workflows changes. The merge releases nothing on npm, because `ci` commits don't release. It does redeploy the catalog once, because `pages.yml` changes, which shows the new names.

## After the merge

The owner requires `ci` and `build` in the Main ruleset, both from GitHub Actions. `build catalog`, `deploy catalog`, `plan` and `publish` must not be required: they never run on pull requests, so they would block every merge.

## Out of scope

- The Main ruleset (owner-only), and the Release workflow's `plan` and `publish` names, which don't clash.

## Decisions

- D-166 CI's second check is `build`, and the Pages jobs are `build catalog` and `deploy catalog`. Replaces the name `Build` in D-164 and D-165. (user)
- D-167 A test checks that no other workflow has a check named `build`. (agent's call)

## Tasks

- [x] T1: names and tests — `.github/workflows/ci.yml`, `.github/workflows/pages.yml`, `test/ci.test.ts`, `test/pages.test.ts`
- [x] T2: docs — `AGENTS.md`, `README.md`, `DECISIONS.md`, `docs/features/npm-release.md` (status `done`)
