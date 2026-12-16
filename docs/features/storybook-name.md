# Call the catalog "Storybook"

Status: in review

## Goal

Readers meet two names for one thing: "the catalog" in our docs, and "Storybook" in the commands.
Using only "Storybook" tells people what they're opening, and makes the README's link to it easy to
spot.

## Acceptance criteria

- AC-1: `README.md`, `AGENTS.md`, `docs/PLAN.md`, `TASKS.md` and every file in `docs/guidelines/` say
  "Storybook", never "catalog", except in the script names `test:catalog` and `test:catalog:webkit`.
  Checked by searching, with the result in the PR. (user: no test)
- AC-2: Nothing the Storybook site shows says "catalog": the files in `stories/`, and the component
  files in `src/components/`, whose comments fill its props tables. Test files are skipped. Checked by
  searching, with the result in the PR. (user: no test)
- AC-3: Near its top, the README has a line that starts
  "**Storybook:** https://tolerl1.github.io/tideline/" and says what's there. It matches the
  "**Status:**" line above it, and replaces the "tideline catalog" sentence, so the site is linked
  once. Test: `test/readme.test.ts` › links to Storybook by name
- AC-4: The Pages jobs are named `build storybook` and `deploy storybook`. Their IDs stay `build` and
  `deploy`, and CI still has the only check named `build`. Test: `test/pages.test.ts` › names its
  jobs…, and the existing test in `test/ci.test.ts`
- AC-5: No script or file is renamed. Past feature docs and earlier `DECISIONS.md` entries keep their
  wording. Checked in the diff.
- AC-6 (user, added after CI failed): Given a browser test that left the mouse on an element, when the
  next test starts, in any file, then the mouse is in the page's corner. No test file relies on the
  mouse being anywhere it didn't move it to. Test: `src/components/pointer.browser.test.tsx` in Chromium
  and WebKit (an iPhone has no mouse), and every browser test in Chromium, WebKit and as an iPhone

## Approach

Reword each place so the sentence still reads well, including the README's command descriptions. Three
code comments change too, in `Icon.tsx`, `token-pages.tsx` and `globals.ts`.

Renaming the scripts and files was considered, but it isn't trivial. `test:catalog` is used in
`package.json`, CI, the README, `AGENTS.md` and two tests. The config file is named in `package.json`,
`tsconfig.json` and a test. People who only use the package never see these names.

PR title: `docs: call the catalog Storybook`. `docs` releases nothing (D-157). The merge redeploys
Storybook once, and that run shows the new job names.

CI then failed on a List test that this feature doesn't touch: the mouse was still on a link, so it
showed its hover look. Eleven files moved the mouse away before each test and List didn't, so the step
moves to `test/browser-setup.ts`, which runs before every browser test.

## Left as they are

- Scripts: `test:catalog` and `test:catalog:webkit`.
- Files: `vitest.catalog.config.ts`, `test/catalog.test.ts`, the three files in `test/catalog/`, and
  `docs/features/safari-phone-catalog.md`.
- Wording inside other tests and config files: only people working on tideline see it.

## Decisions

- D-171 The catalog is called "Storybook" wherever readers see it, and the Pages jobs are
  `build storybook` and `deploy storybook`. Replaces those job names in D-166. (user)
- D-172 The `test:catalog` scripts and the files named after the catalog keep their names. (agent's
  call)
- D-173 No test guards the wording; it's checked by searching. (user)
- D-174 The mouse goes to the page's corner before every browser test, in one shared setup file. (user)

## Tasks

- [x] T1: docs — `README.md`, `AGENTS.md`, `docs/PLAN.md`, `TASKS.md`, `DECISIONS.md`
- [x] T2: Pages job names, and the comment at the top of the workflow — `.github/workflows/pages.yml`,
      `test/pages.test.ts` (names, top comment and one test title)
- [x] T3: comments and the README link test — `src/components/icon/Icon.tsx`,
      `stories/tokens/token-pages.tsx`, `stories/support/globals.ts`, `test/readme.test.ts`
- [x] T4: housekeeping — `docs/features/npm-repository-url.md` (status `done`, since #24 is merged)
- [x] T5: shared mouse reset — `test/browser-setup.ts`, `vitest.config.ts`, `test/states.ts`,
      `src/components/pointer.browser.test.tsx`, the eleven test files that had their own, `AGENTS.md`
