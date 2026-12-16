# npm releases

Status: done

## Goal

Apps install `@tolerl1/tideline` from npm. After the first release, merging a `fix` or `feat` PR publishes the right version with a changelog, with no manual steps and no npm token stored anywhere.

## Acceptance criteria

**Versions**

- AC-1: Given the commits since the last `vX.Y.Z` tag, the next version is: `fix` or `perf` a patch, `feat` a minor version, a breaking change (`!` in the title, or a `BREAKING CHANGE:` footer if a commit keeps one) a major version, even from 0.x. Test: runs the real git-cliff on throwaway repos. CI must run it; locally it's skipped if git-cliff isn't installed.
- AC-2: Given only `docs`, `test`, `ci`, `build`, `chore`, `refactor` or non-conventional commits, there's no release and the publish job doesn't start. Test: same, plus a check of the workflow's condition.
- AC-3: Given no version tag at all, the run stops without publishing, so merging this PR can't publish v0.1.0 by itself. Test: node test of the plan script.

**Release workflow** (`.github/workflows/release.yml`)

- AC-4: Runs only on pushes to `main`, one at a time, never cancelled halfway. A run whose commit is no longer the tip of `main` stops, because the newer run covers it. Test: workflow test and plan script test.
- AC-5: Only the publish job has `id-token: write` and `contents: write`. It installs no dependencies and runs no package scripts (`npm publish --ignore-scripts`, because `prepare` would rebuild `dist/`). No npm token or registry setting appears in the workflows or the package. Actions are pinned to SHAs, and the git-cliff download to a SHA-256. Test: workflow test.
- AC-6: The publish job stops if npm is older than 11.5.1. Test: publish script test.
- AC-7: Given a new version, it's set only in the job's copy of `package.json`, published to npm, and only then tagged with a GitHub Release holding that version's changelog. Nothing is committed to `main`. Test: publish script test with stand-in `npm` and `gh` commands that record their calls.
- AC-8: Given a version already on npm, a rerun doesn't publish again. It creates the missing tag and release on the commit that was published, or does nothing if they exist. If npm can't be reached, it stops rather than guessing. Test: publish script test.

**Package and docs**

- AC-9: `repository.url` is `git+https://github.com/tolerl1/tideline.git`, and the package holds only `dist/` (JS, types, CSS), README, LICENSE and package.json, with no source maps. Test: `test/package.test.ts`.
- AC-10: The README installs with `pnpm add @tolerl1/tideline`, has the npm version badge, no longer mentions the GitHub install, its Node.js and pnpm needs, or v0.1.0 as "next", and links to the releases. Test: `test/readme.test.ts`.
- AC-11: `docs/PLAN.md` and `AGENTS.md` no longer rule out publishing; `AGENTS.md` has the npm install note, git-cliff as approved for Actions only, and the owner-only npm step. Checked in review.

**CI** (`.github/workflows/ci.yml`, added by the owner with the "go")

- AC-14: Given a pull request, two checks run side by side: `ci` (format check, lint, type check and all the tests, including WebKit and iPhone) and `Build` (the package build, the catalog build and the catalog check). They pass no files between them, and both cache the dependencies and browsers. Test: `test/ci.test.ts`.

**First release, after the merge** (checked by hand, recorded in the report)

- AC-12: After the merge, the owner gets the exact commands to publish 0.1.0 by hand from a clean checkout of the release commit (setting the version without a commit, `--access public`), the exact Trusted publishing values (user `tolerl1`, repository `tideline`, workflow `release.yml`, no environment, `npm publish` allowed), and the 2-day reminder. Once 0.1.0 is on npm, `v0.1.0` is tagged on the commit it was published from, even if `main` has moved, with a GitHub Release saying "Initial release."
- AC-13: A sample app outside the repo, using pnpm with a 7-day cooldown that excludes only tideline, installs it from npm, imports the CSS and a few components, type-checks and builds. Before the merge, the same app is tried with the packed tarball.

## Approach

Two jobs. `plan` is read-only: it asks git-cliff for the next version, and if there is one, builds `dist/`, runs the Node tests and hands `dist/` over. `publish` has the write permissions, sets the version, publishes with npm's trusted publishing, then creates the tag and release. Splitting them keeps build tools away from the publishing rights. The logic is in two small scripts, so tests can run it. The published `package.json` records its commit in the standard `gitHead` field, so a rerun tags the right commit. Considered: release-please or semantic-release, which need release commits or many more packages.

## Out of scope

- Trusted publishing settings on npm (owner-only), pre-releases, a CHANGELOG file, publishing to other registries.

## Decisions

- D-154 Publish to npm with git-cliff versions; release on push to `main`; no release commits. Replaces the "no publishing" part of D-002. (user)
- D-155 git-cliff approved, GitHub Actions only. (user)
- D-156 Trusted publishing, no npm token; 0.1.0 is published by hand. (user)
- D-157 `perf` releases a patch, because apps get the improvement. `refactor` and unconventional titles don't release. (agent's call)
- D-158 Breaking changes are marked with `!` in the PR title: squash merges here keep only the title, so a `BREAKING CHANGE:` footer would be lost. (agent's call)
- D-159 git-cliff is downloaded from its GitHub release and checked against a pinned SHA-256, not run through a third-party action. (agent's call)
- D-160 Source maps aren't published: they point to source files that aren't in the package. (agent's call)
- D-161 The release reruns only the fast Node tests, not the browser tests: they catch a broken package if two PRs clash, and cost few Actions minutes. (agent's call)
- D-162 `package.json` stays at `0.0.0` on `main`; the real version is in the tag and on npm. (agent's call)
- D-163 No CI check on PR titles: a change with a title that isn't conventional ships with the next release but is missing from its changelog. (agent's call)
- D-164 CI has two jobs, `ci` and `Build`, so each can be a required check. Replaces D-125's single job. (user)
- D-165 The catalog check runs in both engines in `Build`, as before. (agent's call)

## Tasks

- [x] T1: plan, rules and decisions — `docs/PLAN.md`, `AGENTS.md`, `DECISIONS.md`, `TASKS.md`, `docs/features/readme-refresh.md`
- [x] T2: package contents — `package.json`, `tsconfig.build.json`, `test/package.test.ts`
- [x] T3: version rules and changelog — `cliff.toml`, `.github/workflows/ci.yml`, `test/ci.test.ts`, `test/cliff.test.ts`
- [x] T4: release workflow — `.github/workflows/release.yml`, `scripts/release-plan.mjs`, `scripts/release-publish.mjs`, `test/release.test.ts`
- [x] T5: README — `README.md`, `test/readme.test.ts`
- [x] T5b: CI split — `.github/workflows/ci.yml`, `.github/actions/setup/action.yml`, `test/ci.test.ts`
- [x] T6: sample app rehearsal with the tarball (outside the repo)
- [x] T7, after the merge: hand over the 0.1.0 commands, then tag, release and check the sample app from npm
