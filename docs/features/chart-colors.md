# Chart colors

Status: building

## Goal

Give charts five colors of their own, so an app can draw five ordinary series without one looking good or like a
warning. Today `--chart-3` and `--chart-4` are the positive and warning colors, and `--chart-5` is a gray.

| Token       | Light               | Dark      | Before                           |
| ----------- | ------------------- | --------- | -------------------------------- |
| `--chart-1` | `var(--foreground)` | the same  | the same                         |
| `--chart-2` | `var(--accent)`     | the same  | the same                         |
| `--chart-3` | `#128d8f` (teal)    | `#6ccdd4` | `--positive`: good               |
| `--chart-4` | `#905ac7` (purple)  | `#b992e2` | `--warning`: needs attention     |
| `--chart-5` | `#7b253b` (wine)    | `#a75a6c` | `--muted-foreground`: background |

## Acceptance criteria

- AC-1 (values): `--chart-3` to `--chart-5` have the values above in both palettes and modes, also in a section with
  its own `data-palette` and `data-theme`. `--chart-1` is still `--foreground`, and `--chart-2` still `--accent`.
  Test: "gives charts their colors, on the page and in a section of its own" in `tokens.browser.test.ts`
- AC-2 (contrast): Each of the five has at least 3:1 on `--card` and `--background`, in every palette and mode.
  `color.md` lists those pairs. Test: "meets AA contrast for every allowed pair" in `tokens.browser.test.ts`; "lists
  exactly the contrast pairs the browser test checks" in `guidelines.test.ts`
- AC-3 (apart from each other): Any two are at least 15 apart in full color, and at least 8 apart with both kinds of
  red-green color blindness (protanopia and deuteranopia). Distances are OKLab x100; color blindness is Machado 2009
  at full severity. Test: "keeps the chart colors apart, with red-green color blindness too" in
  `tokens.browser.test.ts`; `color.test.ts`
- AC-4 (apart from status): Each is at least 10 from `--positive`, `--warning` and `--danger`, in full color. Test:
  "keeps the chart colors apart from the status colors" in `tokens.browser.test.ts`
- AC-5 (`charts.md`): It says to use the five in order from 1, and the status colors for series that mean good,
  warning or danger. Background data uses `--muted-foreground` with a second difference, such as dashes. The code
  sample reads all five colors. The labeling advice stays, and says which colors still look alike to color-blind
  people. No guideline still says 3 and 4 are status colors or that 5 is the gray. Test: "the charts guideline
  (D-496, D-497)" in `guidelines.test.ts`
- AC-6 (sample chart): Storybook's Charts page shows lines, stacked bars and a ring, drawn by hand in SVG with made-up
  data. Together they use all five colors, and the lines include a dashed gray series. Every series is named in
  text. Lines also differ in dashes or markers, and touching bars and slices have a gap. Each chart has a name for
  screen readers, and its numbers are in a table. Test: `chart-sample.browser.test.tsx`; "the charts page" ("shows the
  guideline and the sample chart") in `catalog.test.ts`
- AC-7 (every screen): The sample follows the toolbar's palette and mode. On a phone, the page doesn't scroll
  sideways, and chart text is at least 12px. In high-contrast mode, the series keep their colors on a `--card` fill,
  with their gaps and dashes. Test: "guidelines-charts--docs" and "the sample charts" in `docs-pages.check.ts`;
  "keeps its colors on a card fill in high-contrast mode" in `chart-sample.browser.test.tsx`

## Approach

The three new values go in each palette's file, because a test bans raw colors anywhere else, and a later palette can
then choose its own. Considered: one shared file, which would need an exception to that test. The color tests run in a
real browser, on the colors it resolves. The sample is a story, not a component. A test bans hand-drawn SVG in stories,
so that icons come from `Icon`, and it gets an exception for this one file.

## Out of scope

- A chart component, a chart library, or charts in the example app.
- Other colors, or a sixth one.
- A color-blindness limit between the chart and status colors: wine and positive are 6.7 apart there.

## Decisions

- D-496 Charts have their own teal, purple and wine, the same in both palettes. Replaces D-492. (user)
- D-497 The five are ordinary series, in order. Status series use the status colors, and background data uses
  `--muted-foreground` with a second difference. (user)
- D-498 The limits are 3:1, 15, 8 and 10. (user) The 10 is for full color only. (agent's call)
- D-499 Every palette file sets the three new colors. An app with its own palette must add them, or it gets Olympic
  Coast's light ones, even in dark mode. (agent's call)
- D-500 `feat(tokens)` without `!`, so 0.13.0. An exception to D-158. (agent's call, confirmed by the user)
- D-501 The sample chart is the one place where stories draw their own SVG. (user)
- D-502 In high-contrast mode, charts keep tideline's colors on their own `--card` fill: the system has too few
  colors for five series. (agent's call)

## Tasks

- [x] T1: The colors and their tests — `src/tokens/`, `test/color.ts`, `test/token-names.ts`, `docs/PLAN.md`
- [x] T2: The guidelines — `docs/guidelines/charts.md`, `color.md`, `test/guidelines.test.ts`
- [x] T3: The sample chart — `stories/guidelines/`, `stories/support/`, `test/catalog.test.ts`,
      `test/catalog/docs-pages.check.ts`
- [x] T4: `TASKS.md`; mark `page-guidelines.md` as `done`
