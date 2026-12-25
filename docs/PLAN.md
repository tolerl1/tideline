# tideline

## Goal

A personal design system for my apps, shipped as the package `@tolerl1/tideline`. It provides
domain-neutral design tokens (color, type, spacing, radius, shadow), two palettes (Olympic Coast,
the default, and Puget Sound), each with a light and a dark mode, React components styled only
through semantic tokens, and usage guidelines. Version 1 is done when an app can install it from
npm, set `data-palette` and `data-theme`, use every component family, and
define its own aliases on top. A Storybook on GitHub Pages shows every component in
every palette and mode.

## Constraints

- Public from day one under the MIT license. It holds only visual tokens, components, guidelines
  and made-up sample content.
- Components use semantic tokens only, never raw color values. A test enforces this.
- Adding a palette means adding token values only. No component changes.
- Published to npm by GitHub Actions. The package itself is registry-agnostic (standard `exports` and
  `files`, no registry-specific config), so adding another registry later is a small change.
- GitHub Actions minutes are limited. CI runs on pull requests only, with concurrency and
  cancel-in-progress, and caches pnpm and the Playwright browsers. The Pages deploy runs only when
  Storybook files change.
- Breakpoints can't be CSS variables inside `@media`. Component CSS uses literal breakpoint values;
  the breakpoint tokens exist for JS and docs only.

## Stack

- Language: TypeScript 7 — type-checked components and theme helpers
- Components: React 19 (peer dependency) with plain CSS — work in any React app, no Tailwind needed
- Build: `tsc` plus a small script that copies the CSS — ESM with no bundler, works with any registry
- Package manager: pnpm 12, with a 7-day cooldown on new package versions (`minimumReleaseAge`)
- Tests: Vitest 5. Node tests for packaging and tokens; browser mode
  (`@vitest/browser-playwright`, `vitest-browser-react`, `playwright`) for components
- Lint and format: oxlint with oxlint-tsgolint (type-aware rules), and oxfmt
- Component docs: Storybook (`@storybook/react-vite`), deployed to GitHub Pages
- Font: Geist Variable (`@fontsource-variable/geist`, SIL OFL), through an optional `fonts.css`

Tool versions are pinned to the newest release that has been public for at least 7 days.

## Architecture

- `src/tokens/base.css`: values that don't change with palette or mode: spacing (a 4px scale),
  radius (base 0.625rem, with sm, md, lg, xl and 2xl), type (family, sizes, weights,
  line-heights), shadow (sm, md, lg) and breakpoint values (for JS and docs only).
- `src/tokens/palettes/<name>.css`: one file per palette, scoped by `[data-palette]` and
  `[data-theme]`. It sets only the core colors: background, foreground, card, secondary,
  muted-foreground, border, input, accent, accent-soft, positive, warning, danger, info and chart-3 to chart-5.
- `src/tokens/semantic.css`: derived roles (surface, text, ring, chart-1, chart-2 and so on), all
  `var()` of the core colors. Components read only these.
- `src/components/<name>/`: a `.tsx` and a `.css` per component. Class names start with `tl-`. The
  CSS uses semantic tokens only.
- `src/theme/`: `readTheme`, `applyTheme`, `useTheme` and `theme-boot.js`. The app can set the
  storage key. The browser-bar color is read from `--card`.
- `tailwind.css`: an optional Tailwind v4 `@theme inline` file that maps the tokens to utilities.
- Package exports: `.` (components and theme helpers), `./tokens.css`, `./components.css`,
  `./tailwind.css`, `./fonts.css` and `./theme-boot.js`.
- `.storybook/`: a toolbar to switch palette and mode, and docs pages for the guidelines.

## Features

Built in order with `/factory:feature`. Each is one PR. From F6 on, the reference design is a
baseline, not a spec (D-082).

- [x] F0: Foundation — skeleton, tests, checks, CI, agent rules
- [x] F1: Tokens and palettes — both palettes in light and dark, base scales, semantic layer,
      Tailwind file, AA contrast tests, a raw-color guard, and the color rules guideline
- [x] F2: Theme runtime — theme helpers, useTheme and the no-flash boot script; system mode
      follows the device live; the browser bar follows --card
- [x] F2b: Storybook — palette and mode toolbar, token pages, the color guideline as a
      docs page, and the Pages deploy
- [x] F3a: Buttons — with their usage guideline, plus the shared component setup (components
      stylesheet, state-contrast tests, props tables). Matches the reference design's shapes,
      sizes, spacing and states, using tideline tokens only
- [x] F3b: Inputs — field (label, hint, error), text input, textarea, select, with their usage
      guideline. Matches the reference design's shapes, sizes, spacing and states, using
      tideline tokens only
- [x] F3c: Chips — badge, menu chip, choice chip, segmented control, with their usage
      guideline. Matches the reference design's shapes, sizes, spacing and states, using
      tideline tokens only
- [x] F4: Cards, list rows, meters — with their usage guidelines. Matches the reference design's
      shapes, sizes, spacing and states, using tideline tokens only
- [x] F5: Sheets/modals and toasts — focus trap, Escape to close, reduced motion, with
      guidelines, plus a picker sheet (a grid of choice chips in a sheet) that a MenuChip
      opens. Matches the reference design's shapes, sizes, spacing and states, using tideline
      tokens only
- [x] F6: Nav — sidebar on desktop, bottom bar at 760px and narrower (it raises
      `--tl-toast-offset` to clear itself while it's on the page), with guidelines. Keeps the
      reference design's overall look and improves on it where it falls short (D-082), using
      tideline tokens only
- [x] F6b: Component polish — accessibility and consistency fixes across every component before
      the release: high-contrast mode, tap areas, links, labels and spacing
- [x] F6c: Selection controls — checkbox (with a mixed state), radio group and switch, with their
      usage guideline
- [x] F6d: Alert, empty state and skeleton — what a page shows when something needs attention,
      when there's nothing yet, and while it loads, with guidelines
- [x] F6e: Tabs — switch between panels on one page, arrow keys included, with a guideline
- [x] F6f: Dropdown menu — a list of actions opened from a button, with full keyboard support and
      a guideline
- [x] F6g: Stat tile — a label, a large value, a note and an optional trend (direction, value and
      tone), and a row that wraps the tiles, with a guideline
- [x] F6h: Safari, phone and Storybook fixes — tests in WebKit and on an emulated iPhone, a check of
      every Storybook page at phone width, card and meter spacing, and a small icon set
- [x] F6i: Tooltip — a short text label on hover or keyboard focus, for icon-only buttons and short
      descriptions, with a guideline
- [x] F6j: Hover on touch screens — hover looks only on devices that can hover, and a pressed look
      that shows on every control
- [x] F6k: README refresh — a current status, requirements, supported browsers and a component table,
      and guidelines that match their components
- [x] F7: npm releases — publish to npm with versions and changelogs from git-cliff, starting with
      v0.1.0, and verify that a sample app outside the repo installs it
- [x] F8: Required fields — a `required` prop on Field, RadioGroup and Checkbox, with an asterisk and
      `aria-required`, and a guideline
- [x] F9: One Storybook page per component — each named as its export, in conventional folders, with
      guidelines split the same way and linked
- [x] F10: Form layout — FieldSet, FieldGroup and FieldSeparator for sections, rows of short fields and
      dividers, with guidelines, and a RadioGroup legend that can be hidden
- [x] F11: Settings rows — a Checkbox at the end of its row, like Switch, and a horizontal Field for
      Select and Input that stacks in a narrow container
- [x] F12: Record the data table — the mockup, its decisions, the PR order and a task list, docs only
- [x] F13a: Menu checkbox and radio items, and the icons the data table uses
- [x] F13b: Sheet's side placement — a drawer from the edge of the screen
- [x] F13c: A button inside the end of an Input, for the phone table's filter button
- [x] F13d: Popover — a small panel under a button, for the data table's column filters
- [x] F14a: DataTable, wide layout: the table, sort, long text, opening rows and the row ⋯ menu
- [x] F14b: DataTable, wide layout: loading, empty and error states
- [x] F14b2: DataTable, wide layout: the pager
- [x] F14b3: DataTable, wide layout: endless scroll
- [x] F14c: DataTable, wide layout: search, and text and checklist filters per column
- [x] F14c2: DataTable, wide layout: date presets and number range filters
- [x] F14d: DataTable, wide layout: selection, with its bar beside search
- [x] F14e: DataTable, wide layout: View menu (density, columns) and saved settings
- [x] F14e2: DataTable, wide layout: column resizing, the pinned checkbox column, Reset column widths
      and the whole-table check
- [x] F15a: DataTable, phone layout: the switch below 600px, stacked rows, groups, the details sheet
      and states
- [x] F15b: DataTable, phone layout: the phone footers and the search field's own clear button
- [x] F15c: DataTable, phone layout: the filter button with its badge, filter chips and the filter sheet
- [x] F15d: DataTable, phone layout: select mode (D-401)
- [x] F15e: DataTable, phone layout: the export and the whole phone check (D-401)
- [x] F16a: Confirmation sheet and Undo focus — a confirmation's buttons stack on phones, a toast's
      action gives focus back, and the table keeps focus after a sheet then a removal (D-423)
- [x] F16b: Data table patterns — delete with a confirmation and Undo, and bulk edit, as stories, a
      guideline linked from DataTable's, and the example app (docs only, D-423)
- [x] F17: Example app — a Vite + React app in `examples/basic` built from the packed package in CI,
      and published on Pages at `/tideline/example/`
- [x] F18a: Calendar — a month to pick a day from, usable on a page, with a guideline (D-561)
- [x] F18b: DateField — a text box that opens Calendar on computers, and the device's picker on phones
      and tablets, with a guideline
- [ ] F18c: DataTable's Custom dates use DateField, with one shaded range for From and To

## Not doing

- App-specific tokens or aliases (apps define their own).
- Charts, and icons beyond the small set of common UI ones (D-126).
- Visual regression testing.

## Owner-only steps

- Repo Settings → Pages → Source: "GitHub Actions": before F2 merges.
- npm: publish v0.1.0 by hand, then save the package's Trusted publishing settings: in F7.
