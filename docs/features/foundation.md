# Foundation

Status: building

## Goal

Give tideline a working package skeleton: build, tests, a single check command, CI on pull
requests, and agent rules, so every later feature starts from a green, installable base.

## Acceptance criteria

- AC-1: Given a fresh clone, when `pnpm install && pnpm build` runs, then `dist/` holds the
  compiled ESM entry and its type declarations. Test: <filled in later>
- AC-2: Given a build, when the package is packed (`pnpm pack`), then the tarball holds only
  `dist/`, `LICENSE`, `README.md` and `package.json`, and every path in `exports` exists in it.
  Test: <filled in later>
- AC-3: `pnpm check` runs format check, lint, type check, tests and build, and fails if any of
  them fails. Test: <filled in later>
- AC-4: CI runs `pnpm check` on pull requests only, with `concurrency` and `cancel-in-progress`,
  a pnpm cache, actions pinned to commit SHAs, and `permissions: read-all`. It passes on this PR.
  Test: <filled in later>
- AC-5: `AGENTS.md`, `CLAUDE.md` (`@AGENTS.md`), `TASKS.md`, `DECISIONS.md` and
  `.claude/settings.json` (attribution off, factory plugin kept) exist, and `pnpm-workspace.yaml`
  sets `minimumReleaseAge: 10080`. Test: <filled in later>
- AC-6: `README.md` explains how to install from GitHub, set up, build and check.
  Test: <filled in later>

## Approach

A single-package pnpm repo. `tsc` compiles `src/` to `dist/` and a short Node script copies the
CSS, so there's no bundler. `package.json` uses standard `exports` and `files`, and a `prepare`
script builds when the package is installed from GitHub. The one real test packs the package and
checks the tarball against `exports`, which proves it installs and that nothing stray ships in a
public package. Lint is oxlint with oxlint-tsgolint, formatting is oxfmt. A bundler (Vite library
mode or tsup) was the alternative; it lost because CSS and ESM need no bundling, and fewer tools
means a smaller supply chain.

## Out of scope

- Tokens, components, theme helpers, Storybook and the Pages deploy (F1 and F2).
- Vitest browser mode and the Playwright browser cache: added in F2 with the first browser test.

## Decisions

- D-001 to D-019: see `DECISIONS.md`.

## Tasks

- [ ] T1: Plan, feature doc, decisions — `docs/`, `DECISIONS.md`
- [ ] T2: Package skeleton, build and pack test — `package.json`, `pnpm-workspace.yaml`,
      `tsconfig*.json`, `scripts/copy-css.mjs`, `src/index.ts`, `test/package.test.ts`,
      `vitest.config.ts`, `.gitignore`
- [ ] T3: Lint, format, check script — `.oxlintrc.json`, `.oxfmtrc.json`, `package.json` scripts
- [ ] T4: CI — `.github/workflows/ci.yml`
- [ ] T5: Agent rules and README — `AGENTS.md`, `CLAUDE.md`, `TASKS.md`,
      `.claude/settings.json`, `README.md`
