# README refresh

Status: in review

## Goal

Someone who finds tideline on GitHub sees what it is, whether it's ready, what it needs and what each
component is for. Guidelines that don't match their components are corrected.

## Acceptance criteria

- AC-1 (status): The README says that the components are in place and v0.1.0 is next, and no longer says
  "early".
  Test: `test/readme.test.ts` › says the components are in place….
- AC-2 (badge): The top of the README has an MIT license badge that links to `LICENSE`, and no CI badge.
  Test: `test/readme.test.ts` › has a license badge, and no CI badge….
- AC-3 (components): One table has a row per component family: its components, what it's for, and a link
  to its guideline. Every component the package exports is listed, and every link points to a file that
  exists.
  Test: `test/readme.test.ts` › lists every exported component once…; › links only to files that exist.
- AC-4 (requirements): The README names React 19 (`react` and `react-dom`) as a peer dependency and lists
  the oldest supported browsers: Chrome and Edge 120, Firefox 125 and Safari 17. One line says that menus
  and tooltips have simpler fallbacks in older browsers.
  Test: `test/readme.test.ts` › names the React peer dependency and the oldest supported browsers.
- AC-5 (older browsers): The Menu and Tooltip guidelines say what falls back before Safari 26, Chrome and
  Edge 131, and Firefox 147: a menu opens along the foot of the screen, and a tooltip closes when the page
  scrolls. The Menu guideline also says that before iOS 18.3, a tap outside an open menu doesn't close it
  (WebKit bug 267688).
  Test: `test/guidelines.test.ts` › menu.md and tooltip.md say what older browsers do.
- AC-6 (Develop note): Develop covers only working on tideline. Requirements says that apps can use any
  package manager, and that installing from GitHub runs a build that needs Node 22 or newer and pnpm.
  Test: `test/readme.test.ts` › keeps app requirements out of Develop.
- AC-7 (Install): The Install section doesn't change at all. Checked in the diff.
- AC-8 (guidelines): Every mismatch in the table below is fixed, with a test for each corrected statement.
  Test: `test/guidelines.test.ts` › the guidelines match their components.
- AC-9 (style): The README text outside Install follows the Google developer documentation style guide.
  Checked in review, since a test can't judge it.
- AC-10 (docs only): Nothing under `src/` changes. Checked in the diff.

## Approach

I compared all 19 guidelines with their components. These don't match, and get fixed:

| Guideline                     | Says now                                                          | Will say                                                                           |
| ----------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| button, chips, nav, selection | A pressed ink or accent fill "lightens"                           | It fades toward the surface, so it gets darker in dark mode                        |
| button                        | Hover "darkens or tints"; an open ghost button is `--muted`       | `primary` and `accent` fade; an open ghost is half-strength `--muted` in dark mode |
| color                         | `--secondary` fills inputs and tracks                             | Inputs use `--card`; meter tracks and skeletons use `--border`                     |
| color                         | High contrast covers chosen, checked and current                  | Pressed controls too                                                               |
| inputs                        | The focus ring is for the keyboard                                | Text fields also show it on a click or tap                                         |
| skeleton                      | Doesn't name the `shape` prop                                     | Names it, and says a `block` is 96px tall unless `height` is set                   |
| chips                         | Nothing on using a `ChoiceChip` alone                             | Use `pressed` and `onPressedChange`                                                |
| menu                          | Doesn't mention `disabled`; always under half the screen tall     | Covers `disabled`; the older-browser version can be taller                         |
| tooltip                       | Nothing on empty text, older browsers, or `start`/`end` fallbacks | Covers all three                                                                   |

The browser versions come from MDN's compatibility data (8.1.13, 2026-12-10), not from tests, which run
only in current Chromium and WebKit. The popover API sets the Firefox and Safari minimums, the CSS
`mask` property sets the Chrome and Edge one, and `anchor-scope` decides who gets the fallbacks.
Listing only current browsers would be simpler, but would say less than the code supports.

## Out of scope

- The npm install command and npm version badge (F7), and F7's entry in `docs/PLAN.md`.
- Component changes, and rewriting guidelines that are already correct.

## Decisions

- D-147 The README follows the Google developer documentation style guide. (user)
- D-148 F7 moves the README's install steps to npm and adds the npm version badge. (user)
- D-149 Oldest supported browsers: Chrome and Edge 120, Firefox 125, Safari 17. (agent's call)
- D-150 Requirements keeps the GitHub install's Node and pnpm needs until F7. (agent's call)
- D-151 A test checks that the README lists every exported component. (agent's call)
- D-152 No CI badge: CI runs only on pull requests, so an unmerged one could turn it red. (user)
- D-153 The README lists only minimum browser versions; the Menu and Tooltip guidelines hold the fallback
  details. (user)

## Tasks

- [x] T1: Doc, decisions, plan entry; mark the touch hover doc done — `docs/`, `DECISIONS.md`
- [x] T2: README and its test, failing first — `README.md`, `test/readme.test.ts`
- [x] T3: Guideline fixes with tests, and a one-time type check of every code example —
      `docs/guidelines/`, `test/guidelines.test.ts`
