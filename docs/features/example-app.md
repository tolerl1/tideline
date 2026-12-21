# Example app

Status: in review

## Goal

Nothing in CI uses tideline the way an outside app does: tests import the source, and the one check of
the packed package (`test/package.test.ts`) only lists its files. A small made-up task app in
`examples/basic` (Vite + React) installs the packed package, imports its CSS and boot script, and shows
the whole design system: three sections, Overview, Tasks and Settings, that together use every exported
component in realistic combinations. A broken export, a missing CSS file or a type problem fails the PR,
and the same app is published on GitHub Pages at `/tideline/example/`, beside Storybook, as a live demo.

## Acceptance criteria

- AC-1: Given the repo, when `pnpm build-example` runs, then it builds the package, packs it with
  `pnpm pack`, unpacks that archive into `examples/basic/.tideline/` (git-ignored), installs the example
  with `--frozen-lockfile` from its own lockfile, lints it, type-checks it with `tsc --noEmit` and builds
  it with Vite into `examples/basic/dist/`; any failure stops it with a non-zero exit. Test:
  `test/example.test.ts` › scripts/build-example.mjs; `test/catalog/example.check.ts` › the built
  example
- AC-2: The example imports tideline only by its package name and public exports, never from `src/`,
  `dist/` or `.tideline/` paths, and its `package.json` depends on tideline as `file:./.tideline` only.
  Test: `test/example.test.ts` › the example's way to tideline
- AC-3: Given the installed package with an export the example uses removed, or `components.css`
  missing, the example's type check or build fails. Test: `test/catalog/example-break.check.ts`
- AC-4: The shell: at 761px and wider a `Sidebar` switches between Overview, Tasks and Settings; at
  760px and narrower a `BottomNav` does. No router: the section is kept in state (D-422). Switching
  works from the keyboard, and the new section's heading takes focus. At 1280px and 390px, and in
  Puget Sound's dark mode at 390px, nothing overflows the page's width, and the console shows no
  errors in any section. Test: `test/catalog/example.check.ts` › the shell
- AC-5: Overview: stat tiles, an alert, cards, a `List` of tasks due soon with badges, a meter for
  hours used this week, and `Tabs` for This week and Next week, where a tab with nothing due shows an
  empty state. Skeletons show while it loads, and an icon button has a tooltip. Test:
  `test/catalog/example.check.ts` › Overview
- AC-6: Tasks: the DataTable on the in-page server shows a loading state and then rows, with search, a
  column filter, No results with Clear filters, selection with an action, and a switch between the
  pager and endless scroll footers, the search, a filter and the switch from the keyboard. New task
  opens a `Sheet` with a form (title, notes, priority chips, and a project picked with a `PickerChip`
  and `PickerSheet`); saving adds the task and shows a `Toast`. A ⋯ `Menu` in the header holds Reset
  sample tasks, and a `Popover` explains the table's keys. The server answers only the latest query, so
  a quick change never shows an older result. Test: `test/catalog/example.check.ts` › Tasks;
  `test/example.test.ts` › the example's fake server
- AC-7: A "Make the next request fail" switch makes the next load fail: the table shows its Error
  state, the switch turns itself off, and Try again loads the rows. Test:
  `test/catalog/example.check.ts` › Tasks › error and retry
- AC-8: Settings: a form in `FieldSet`s with Input (one with an `InputButton`), Textarea, Select,
  RadioGroup, Checkbox, Switch and SegmentedControl. Saving with the required name empty, or an email
  that isn't valid, shows each field's error and moves focus to the first; fixed, it saves and shows a
  toast. The palette and mode controls are here. Test: `test/catalog/example.check.ts` › Settings
- AC-9: `index.html` loads `theme-boot.js` by a relative path in `<head>`, after the stylesheet, with a
  storage key; the script is copied from the installed package into `public/` (git-ignored) before each
  build and dev run. Served under `/tideline/example/`, the script loads (200), `data-palette` and
  `data-theme` are set before the app's script runs, Settings' controls change them (both palettes,
  light and dark), and after a reload the choice is kept. Test: `test/catalog/example.check.ts` ›
  theme boot and switch
- AC-10: Every component the package exports (its value exports from `src/components/`, read from
  `src/index.ts`) is used in the example's code, so a new component fails the test until the example
  uses it. Test: `test/example.test.ts` › uses every exported component
- AC-11: CI's `build` job runs `pnpm build-example` after `pnpm build` and before the catalog checks,
  which include the example's checks in both engines; `pnpm check` runs it too. Test:
  `test/ci.test.ts`, `test/repo.test.ts`
- AC-12: The Pages workflow builds the package, Storybook and the example, puts the example at
  `example/` inside the uploaded site, and its `paths` list includes `examples/**` and
  `scripts/build-example.mjs`. Its jobs become `build pages` and `deploy pages`. Test:
  `test/pages.test.ts`
- AC-13: The example's dependencies are pinned exactly, with the same React, TypeScript and type
  versions as the root, and its own `pnpm-workspace.yaml` keeps the 7-day cooldown. Its lockfile's
  tideline entry lists the same dependencies as the root `package.json`, so a stale example lockfile
  fails the `ci` job with a message naming `pnpm example:install`. Test: `test/example.test.ts` › the
  example's dependencies
- AC-14: Sample content is a made-up task app with fixed dates, and the README links to the live
  example. Test: `test/readme.test.ts` (link); content checked in review.
- AC-15: The README's theme-boot steps say an app served under a sub-path loads the script by a
  relative path, as the example does. Test: `test/readme.test.ts` › theme boot under a sub-path
- AC-16: The PR reports the `build` job's time on CI; if it's over 12 minutes, the job's
  `timeout-minutes` goes from 15 to 20 in this PR. Test: `test/ci.test.ts` (the limit), checked on the
  PR (the time)

## Approach

`examples/basic` is its own pnpm project (own `package.json`, lockfile and `pnpm-workspace.yaml`), not
part of the root install, so CI's shared setup is untouched. `scripts/build-example.mjs` packs tideline
and unpacks the archive into `examples/basic/.tideline/`, which the example lists as
`"@tolerl1/tideline": "file:./.tideline"`: the files are exactly the packed package's. Considered:
depending on the `.tgz` itself, but pnpm records the archive's checksum in the lockfile and it changes
on every build, so `--frozen-lockfile` fails (tried). The example's `predev` and `prebuild` copy
`theme-boot.js` into `public/`, as the README tells apps to; `index.html` names it relatively, and a
small Vite plugin moves it after the bundled stylesheet, which Vite adds at the end of `<head>`. Vite
builds with a relative base and compiles JSX itself, so no React plugin. The app renders both
`Sidebar` and `BottomNav`, as the navigation guideline says, and keeps the section in state. The
example is linted by `build-example` after its install, with its own copy of the lint settings, since
type-aware rules need its packages; the root lint skips it. A browser check in `test/catalog/` serves
the built example under the sub-path and drives it in Chromium and WebKit.

## Out of scope

- Re-testing components' own rules in the example (DataTable's selection across filters and footers,
  endless scroll's end, a Sheet's focus trap): their own tests cover them.
- Fast Refresh in dev (needs `@vitejs/plugin-react`), a router, server-side rendering, Tailwind.
- A second example; examples in other frameworks.
- Linking the example from inside Storybook.

## Decisions

- D-413 `vite` is approved as a dev dependency of `examples/basic` only; no `@vitejs/plugin-react`.
  (user)
- D-414 The example is a separate pnpm project with its own lockfile and cooldown. (agent's call)
- D-415 The example installs the unpacked `pnpm pack` archive from a git-ignored folder. (agent's call)
- D-416 Sample content is a made-up task app with a fake server and 300–600 ms delays. (agent's call)
- D-417 A browser check of the built example runs with the catalog checks in `build`. (agent's call)
- D-418 Pages serves the example at `example/` inside the Storybook site, from one deploy. (agent's
  call)
- D-419 PR title `docs: …`: the npm package doesn't change, so no release. (agent's call)
- D-420 README sub-path note for the boot script; `build` limit to 20 minutes if it passes 12. (user)
- D-421 The example shows the whole design system in three sections, using every exported component,
  with a test. (user)
- D-422 The section is kept in state, not the address. (agent's call)

## Tasks

- [x] T0: feature doc, decisions, plan
- [x] T1: the first example app (the table page) — `examples/basic/`, `.gitignore`
- [x] T2: build and install scripts — `scripts/build-example.mjs`, `package.json` (`build-example`,
      `example:install`, `check`), `.oxlintrc.json`, `examples/basic/.oxlintrc.json`,
      `test/example.test.ts`, `test/repo.test.ts`
- [x] T3: the three sections and the shell — `examples/basic/src/`, `test/example.test.ts` (every
      component)
- [x] T4: browser checks — `test/catalog/example.check.ts`, `example-break.check.ts`
- [x] T5: CI and Pages — `.github/workflows/ci.yml`, `pages.yml`, `test/ci.test.ts`, `test/pages.test.ts`
- [x] T6: docs — `README.md` (live example link, sub-path boot note), `test/readme.test.ts`, `AGENTS.md`
      (vite approved, example commands), `docs/PLAN.md`
