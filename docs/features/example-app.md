# Example app

Status: building

## Goal

Nothing in CI uses tideline the way an outside app does: tests import the source, and the one check of
the packed package (`test/package.test.ts`) only lists its files. A small Vite + React app in
`examples/basic` installs the packed package, imports its CSS and boot script and uses its components,
so a broken export, a missing CSS file or a type problem fails the PR. The same app is published on
GitHub Pages at `/tideline/example/`, beside Storybook, as a live demo.

## Acceptance criteria

- AC-1: Given the repo, when `pnpm build-example` runs, then it builds the package, packs it with
  `pnpm pack`, unpacks that archive into `examples/basic/.tideline/` (git-ignored), installs the example
  with `--frozen-lockfile` from its own lockfile, type-checks it with `tsc --noEmit` and builds it with
  Vite into `examples/basic/dist/`; any failure stops it with a non-zero exit. Test:
  `test/catalog/example.check.ts` › builds (the check runs after the build and finds its output);
  `test/example.test.ts` › the build script runs each step and stops on the first failure
- AC-2: The example imports tideline only by its package name and public exports, never from `src/`,
  `dist/` or `.tideline/` paths, and its `package.json` depends on tideline as `file:./.tideline` only.
  Test: `test/example.test.ts` › imports only the package's public exports
- AC-3: Given the installed package with an export the example uses removed, or `components.css`
  missing, the example's type check or build fails. Test: `test/catalog/example-break.check.ts` (edits
  the installed copy in the example's `node_modules`, builds into a temporary folder, restores it)
- AC-4: Given the built example served under `/tideline/example/`, when it opens at 1280px and at
  390px wide, then a DataTable shows a loading state, then made-up rows from an in-page fake server;
  search and a column filter narrow the rows; a search with no matches shows No results and Clear
  filters; selecting rows shows a selection action; the pager and endless scroll footers can be
  switched; the search field, a column filter and the footer switch work from the keyboard; nothing
  overflows the page's width, also at 390px in Puget Sound's dark mode; the console shows no errors. Test:
  `test/catalog/example.check.ts` › the table, wide and narrow
- AC-5: Given a "Make the next request fail" switch on the page, when it's on and the table reloads,
  then the Error state shows, and Try again with the switch off loads rows again. The fake server
  answers only the latest request, so a quick change never shows an older result. Test:
  `test/catalog/example.check.ts` › error and retry; `test/example.test.ts` › the fake server drops
  stale answers
- AC-6: `index.html` loads `theme-boot.js` by a relative path in `<head>` with a storage key, copied
  from the installed package into `public/` (git-ignored) before each build and dev run. Served under `/tideline/example/`, the
  script loads (200), `data-palette` and `data-theme` are set before the app's script runs, the page's
  palette and mode controls change them (both palettes, light and dark), and after a reload the choice
  is kept. Test: `test/catalog/example.check.ts` › theme boot and switch
- AC-7: The page also uses at least four other components (such as Button, StatTile, Alert, Card,
  Field with Select, SegmentedControl). Test: `test/catalog/example.check.ts` › other components
- AC-8: CI's `build` job runs `pnpm build-example` after `pnpm build` and before the catalog checks,
  which include the example's checks in both engines; `pnpm check` runs it too. Test:
  `test/ci.test.ts`, `test/repo.test.ts`
- AC-9: The Pages workflow builds the package, Storybook and the example, puts the example at
  `example/` inside the uploaded site, and its `paths` list includes `examples/**` and `scripts/build-example.mjs`. Its jobs become
  `build pages` and `deploy pages`. Test:
  `test/pages.test.ts`
- AC-10: The example's dependencies are pinned exactly, with the same React and TypeScript versions
  as the root, and its own `pnpm-workspace.yaml` keeps the 7-day cooldown. Its lockfile's tideline
  entry lists the same dependencies as the root `package.json`, so a stale example lockfile fails the
  `ci` job with a message naming `pnpm example:install` to refresh it. Test: `test/example.test.ts`
- AC-11: Sample content is a made-up task list with fixed dates, and the README links to the live
  example. Test: `test/readme.test.ts` (link); content checked in review.

- AC-12: The README's theme-boot steps say an app served under a sub-path loads the script by a
  relative path, as the example does. Test: `test/readme.test.ts` › theme boot under a sub-path
- AC-13: The PR reports the `build` job's time on CI; if it's over 12 minutes, the job's
  `timeout-minutes` goes from 15 to 20 in this PR. Test: `test/ci.test.ts` (the limit), checked on the
  PR (the time)

## Approach

`examples/basic` is its own pnpm project (own `package.json`, lockfile and `pnpm-workspace.yaml`), not
part of the root install, so CI's shared setup is untouched. A root script, `scripts/build-example.mjs`,
packs tideline and unpacks the archive into `examples/basic/.tideline/`, which the example lists as
`"@tolerl1/tideline": "file:./.tideline"`: the files are exactly the packed package's. Considered:
depending on the `.tgz` itself, which is what an app would do with a downloaded archive, but pnpm
records the archive's checksum in the lockfile and it changes on every build, so
`--frozen-lockfile` fails (tried). The example's `predev` and `prebuild` copy `theme-boot.js` into `public/`, as
the README tells apps to, and `index.html` names it relatively (`%BASE_URL%`), since the README's `/theme-boot.js` would miss under a sub-path. Vite builds with a relative base, so the same build works locally and at
`/tideline/example/`; Vite 8 compiles JSX itself, so no React plugin. A browser check in
`test/catalog/` serves the built example under a sub-path and drives it in Chromium and WebKit. The example's sources are formatted and linted by the root tools; `.tideline/`, `dist/` and `node_modules/` under it are ignored. The package's version is always `0.0.0` on `main`, so only a change to tideline's own dependencies makes the example's lockfile stale.

## Out of scope

- Re-testing DataTable's own rules in the example (selection across filters and footers, endless
  scroll's end and its load-more errors): `DataTable.browser.test.tsx` covers them.
- Fast Refresh in dev (needs `@vitejs/plugin-react`), routing, server-side rendering, Tailwind.
- A second example; examples in other frameworks.
- Linking the example from inside Storybook.

## Decisions

- D-412 `vite` is approved as a dev dependency of `examples/basic` only; no `@vitejs/plugin-react`. (user)
- D-413 The example is a separate pnpm project with its own lockfile and cooldown, outside the root
  install. (agent's call)
- D-414 The example installs the unpacked `pnpm pack` archive from a git-ignored folder, since a
  `.tgz` dependency's checksum makes a frozen install fail after every rebuild. (agent's call)
- D-415 Sample content is a made-up task list (title, project, status, due date, estimate) from an
  in-page fake server with 300–600 ms delays. (agent's call)
- D-416 A browser check of the built example runs with the catalog checks in the `build` job. (agent's call)
- D-417 Pages serves the example at `example/` inside the Storybook site, from one deploy. (agent's call)
- D-418 PR title `docs: …`: the npm package doesn't change, so no release. (agent's call)
- D-419 README sub-path note for the boot script; `build` limit to 20 minutes if it passes 12. (user)

## Tasks

- [x] T0: feature doc, decisions, plan
- [ ] T1: the example app — `examples/basic/` (`package.json`, `pnpm-lock.yaml`,
      `pnpm-workspace.yaml`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/`), `.gitignore`
- [ ] T2: build and install scripts — `scripts/build-example.mjs`, `package.json` (`build-example`,
      `example:install`, `check`), `.oxfmtrc.json`, `.oxlintrc.json`, `test/example.test.ts`,
      `test/repo.test.ts`
- [ ] T3: browser checks — `test/catalog/example.check.ts`, `example-break.check.ts`
- [ ] T4: CI and Pages — `.github/workflows/ci.yml`, `pages.yml`, `test/ci.test.ts`, `test/pages.test.ts`
- [ ] T5: docs — `README.md` (live example link, sub-path boot note), `test/readme.test.ts`, `AGENTS.md` (vite approved, example commands), `DECISIONS.md`, `docs/PLAN.md`
