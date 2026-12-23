# A guide for coding agents in the npm package

Status: in review

## Goal

A coding agent working in an app that installs `@tolerl1/tideline` can build a page that looks right without
this repo, Storybook or the web. What it reads always matches the installed version, because it's in the package. One PR, titled
`feat(docs): …`, so it releases a minor version.

## Acceptance criteria

- AC-1 (guidelines): Given the packed package, then every file in `docs/guidelines/` is in it, at the same path
  and with the same content. `docs/guidelines/` stays the only source: nothing is copied or generated.
  Test: `package.test.ts`: "has every guideline and the agent guide, just as they are in the repo".
- AC-2 (example): The package also has the example app's code: `examples/basic/src/`, `scripts/`, `index.html`
  and `vite.config.ts`, and not its `package.json`, lockfile, build or installed packages.
  Test: `package.test.ts`: "has the example's code, without its own package, lockfile or build".
- AC-3 (links): Every relative link in the packed guidelines, entry page and README goes to a file or folder in the
  package. No link in the guidelines or entry page goes to this repo's files on GitHub. In Storybook, links to the
  example's code still open it on GitHub. The guidelines and entry page don't send readers to stories or
  `DECISIONS.md`, which aren't in the package.
  Test: `package.test.ts`: "links only to files in the package" and "never sends an agent to the repo's files, stories or decisions"; Storybook's links in `guidelines.test.ts` and `catalog.test.ts`.
- AC-4 (entry page): `docs/agent-guide.md` is in the package and is at most 150 lines. It covers setup (styles, fonts,
  page basics, theme), which page to read for which job, where the props are, and the few rules that matter most:
  tokens only, never restyle or copy a component, and read `choosing.md`, `feedback.md`, `layouts.md` and
  `spacing.md` before building a page. It links to the guidelines instead of repeating them.
  It also says which of the example's files are the ones to learn from, and which parts are only for the demo and
  must stay out of an app: the fake server and its sample data, "Make the next request fail", "Reset sample tasks",
  and the switch between "By page" and "As you scroll".
  Test: `agent-guide.test.ts`: "is short", "covers styles, fonts, page basics, the theme and where the props are", "says the rules that matter most", "sends agents to the four pages for whole pages first", and "the agent guide on the example app".
- AC-5 (complete): The entry page links to every guideline and names every component that `src/index.ts` exports.
  Test: `agent-guide.test.ts`: "links to every guideline" and "names every exported component, beside the page to read for it".
- AC-6 (snippet): The README has a short snippet for an app's own `AGENTS.md`. It names no single agent, and the
  path in it exists in the package. It says to look from the app's own folder, for apps in a monorepo. The snippet is the only thing that points agents there: the package has no
  install script that runs in an app, and nothing writes to the app.
  Test: `package.test.ts`: "has the path in the README's snippet, which names no single agent" and "runs nothing when an app installs it".
- AC-7 (tried for real): A fresh agent gets a small app with the unpacked package installed, no web tools and no copy
  of this repo. The app's `AGENTS.md` holds only the README snippet, and the task doesn't mention the guide. The agent
  builds an overview page with a chart, a list page and a settings page for a made-up app, and lists what it had to
  guess. The result builds, is screenshotted at phone and desktop widths in light and dark, and is checked against
  the guidelines. None of the example's demo-only parts (AC-4) are in either app. Guide faults are fixed, and a second fresh agent repeats it. The user is shown both runs'
  screenshots, what's still unclear and any component faults, which also go in `TASKS.md` and aren't fixed here. The
  test app isn't committed. Checked by hand.
- AC-8 (size): The PR and the report give the package's size before and after, packed and unpacked.

## Approach

`files` in `package.json` gains `docs/guidelines`, `docs/agent-guide.md` and the example's code, so packing takes them
straight from the repo at the same paths, and every relative link between them, the README's included, works in the
package. The links in `layouts.md` to the example's code become relative; `storybookHref` turns them into GitHub
addresses, since Storybook can't open them. Copying the pages into `dist/` at build time lost: a second copy can go
stale and needs its links rewritten. A `SKILL.md` lost: an app needs an extra tool to find it, while any agent
can follow a line in `AGENTS.md`. The tests extend `package.test.ts`, which already packs the package, plus
`guidelines.test.ts` and `readme.test.ts`. For AC-7 the agent runs outside the repo, so it doesn't get the repo's
own rules, in an app with React and Vite already installed.

## Out of scope

- A `SKILL.md`, `llms.txt`, a command-line tool or an MCP server.
- Install scripts, or anything that writes to the app.
- Component or token changes: faults found go in `TASKS.md`.
- Committing the test app, or running the agent test in CI.

## Decisions

- D-503 The guide is a plain Markdown page, `docs/agent-guide.md`, found through a README snippet for the app's
  `AGENTS.md`; no skill file. (user)
- D-504 The package includes the example app's code, and `layouts.md` links to it by relative path. (user)
- D-505 The guidelines ship from `docs/guidelines/` as they are, at the same path, not copied at build time.
  (agent's call)
- D-506 The entry page isn't named `AGENTS.md`: this repo's agents would take `docs/AGENTS.md` for their own rules.
  (agent's call)
- D-507 The example's `package.json` and lockfile stay out: they describe this repo's own setup, not an app's.
  (agent's call)
- D-508 The example's `scripts/` ships too (one 406-byte file): `index.html` needs the boot script it copies.
  (agent's call)
- D-509 The entry page says which of the example's files to learn from, and which demo-only parts to leave out.
  (user)
- D-510 In a table, a good or bad status colors only its icon: `--warning` text falls to 4.1:1 on a selected row in light
  mode. In a list on a card, its text has the color too. The example app follows this now, since it ships as a model.
  (agent's call)

## Tasks

- [x] T1: Ship the guidelines and example code; relative links; Storybook's GitHub links — `package.json`,
      `docs/guidelines/layouts.md`, `table-patterns.md`, `stories/support/guideline-links.ts`, `AGENTS.md`, `test/package.test.ts`,
      `test/guidelines.test.ts`, `test/catalog/docs-pages.check.ts` if its link checks need it
- [x] T2: The entry page and the README snippet, with their tests — `docs/agent-guide.md`, `README.md`,
      `test/package.test.ts`, `test/readme.test.ts`
- [x] T3: First agent test; fix the guides — `docs/`
- [x] T4: Second agent test; fix the guides; list what's still unclear — `docs/`, `TASKS.md`
