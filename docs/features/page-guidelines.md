# Guidelines for building whole pages

Status: building

## Goal

Someone who has never seen tideline, or a coding agent, can build a whole page that looks right from the
guidelines alone. Today they cover each component, but not page layouts, spacing and type, which message or
overlay to use, charts, or what to do when tideline has no component. Docs only: nothing in `src/` changes, and
nothing releases.

## Acceptance criteria

The new pages, each short, with rules and exactly one code sample:

- AC-1 (layouts): `layouts.md`, "Page layouts", covers the page's basic styles (margin, background, text color,
  font), the title and its actions, and, for an overview, a list, a form and a settings page: the order of
  sections, when to use a Card, and what changes between phone and wide screens. It says a page title is
  `--text-3xl` (30px) with `--weight-semibold`, a phone's sides are `--space-4` (16px) or the safe area if larger,
  and forms and settings are at most 40rem wide, lined up at the start. It links to the example's code on GitHub;
  for a form that's Settings' profile form and the New task sheet, since the example has no page that's only a
  form. Its CSS sample's values are the ones the example uses. Test:
- AC-2 (spacing): `spacing.md`, "Spacing and type", has a small table of which `--space`, `--text`, `--weight` and
  `--radius` tokens to use where, with their sizes. Every token exists and has the size given, and the page says
  which component sizes are off the scale and not to copy. Test:
- AC-3 (feedback): `feedback.md`, "Choosing feedback and overlays", says when to use a toast, alert, field error or
  empty state, and a sheet, menu, popover or tooltip. `alert.md`, `popover.md` and `tooltip.md` link to it, and no
  longer have their own comparison tables; no advice in those tables is lost. `toast.md`, `empty-state.md`,
  `sheet.md`, `menu.md` and `choosing.md` link to it too, in place of any advice it repeats. Test:
- AC-4 (charts): `charts.md`, "Charts", says how to pass `--chart-1` to `--chart-5` to a chart library, both one
  that takes CSS variables and one that needs color values; the order to use them in, with 3 and 4 only for good
  and warning; how to label series without relying on color; and how to follow the mode and palette. Test:
- AC-5 (chart contrast): Each chart color has at least 3:1 on `--card` and `--background` in every palette and
  mode; `color.md` lists the pairs. Test:
- AC-6 (not included): `not-included.md`, "What tideline doesn't include", lists what's missing, such as charts and
  date pickers, with what to use for each: the platform's own control, or one built from tokens. It says never to
  copy or restyle a tideline component. Test:
- AC-7 (where they show): Each new page is in Storybook under Guidelines, linked from the README, fits a phone's
  width, and its links work. Test:

Fixes:

- AC-8 (guidelines agree): The eight contradictions are gone: a failed save goes in an Alert, not a toast; danger is
  for actions that delete or remove something, even with Undo; `lg` is for sheet buttons and a lone call to action;
  Card's "See all" sample is a link; `color.md` lists every exception to the selection color, and doesn't suggest
  `--accent-soft` for the current row; a drawer holds one record or one edit form; the tooltip advice includes
  Popover; and the README's theme sample uses `Select`. The README also shows the page's basic styles. Test:
- AC-9 (page padding): `nav.md`, the Sidebar story and the example all have 16px (`--space-4`) at the sides on
  phones, or the safe area where it's larger. Test:
- AC-10 (example's looks): In the example, page titles are 30px semibold (`--text-3xl`, `--weight-semibold`), "New
  task" is `primary`, and the Settings page is at most 40rem wide, lined up at the start. Phones have no sideways
  scroll. Test:
- AC-11 (example's forms): Settings' saved form has checkboxes and no switch, and forms with a required field say
  "\* Required". When the server can't save a new task, an Alert in its sheet says so; an empty title is still an
  error at the Title field. While it saves, the button says "Saving…". Test:
- AC-12 (example's failures): When marking done, editing, deleting or undoing a delete fails, an Alert above the
  table says so, no toast shows and the selection stays, whether it started from a row, the selection or a phone's
  details sheet. The Alert scrolls into view if it's off screen, and goes when it's dismissed or the next change
  works. After a failed Undo it has a Try again button. Test:
- AC-13 (example's other rules): Estimates show "h" in the wide and stacked tables; "Reset sample tasks" asks first,
  with Cancel focused; "Nothing due" has no icon or heading of its own; choosing another project keeps the figures
  on screen until the new ones arrive, or the Alert if they fail to load. When "Hide blocked" hides everything due,
  the empty state says so, with a button that shows them. Test:
- AC-14 (no doubled heading): In the example's Settings, the card with the profile form has no title above its first
  legend, and is still named "Account" for screen readers. `inputs.md` has the rule for a card that holds one form
  with groups, and `layouts.md` and `card.md` agree with it. Test:

## Approach

Each page is Markdown in `docs/guidelines/` that Storybook shows as it is, like `choosing.md`. Tests compare the new
pages' values with `base.css` and the example's CSS, so they can't drift apart. Links to the example's code are full
GitHub addresses, since Storybook can't follow a path into the repo. The outer layout (sidebar, bar, safe areas)
stays in `nav.md`, and `layouts.md` links to it. Considered: showing the four layouts as Storybook stories, which
would be a second copy of the example to keep in step.

## Out of scope

- Live previews of the layouts in Storybook, and a layout for one item's own page.
- New chart colors: listed in `TASKS.md`.
- Component sizes that are off the scale: Card and StatTile's 18px padding, and 11, 13 and 15px text.
- Shipping the guidelines inside the npm package.

## Decisions

- D-487 This PR also fixes the contradictions between guidelines, and the example where it breaks them. (user)
- D-488 A page title is `--text-3xl` with `--weight-semibold`. (user)
- D-489 Pages have `--space-4` at the sides on phones, in `nav.md` and the Sidebar story too. Amends D-477. (user)
- D-490 Forms and settings are at most 40rem wide, lined up at the start. (user)
- D-491 `feedback.md` replaces the comparison tables in Alert's, Popover's and Tooltip's guidelines. Menu's and Tabs'
  tables compare other things and stay. (user: one page, linked; agent's call: which tables)
- D-492 Until there are chart colors of their own, use `--chart-1` and `-2` first, `-5` for background series, and
  `-3` and `-4` only for good and warning. (agent's call)
- D-493 Danger means deleting or removing something, whether or not it can be undone. (agent's call)
- D-494 The chart pairs join the tested contrast pairs. (agent's call)
- D-495 A card that holds one form with groups has no title: the legends are its headings, and `aria-label` names
  it. (user: fix the doubled heading and add a rule; agent's call: which heading goes)

## Tasks

- [ ] T1: Fix the contradictions and the padding — `docs/guidelines/`, `README.md`,
      `stories/components/sidebar.stories.tsx`, `test/guidelines.test.ts`, `test/readme.test.ts`
- [ ] T2: Bring the example in line — `examples/basic/src/`, `test/catalog/example.check.ts`
- [ ] T3: Page layouts, and Spacing and type — `docs/guidelines/`, `stories/`, `.storybook/main.ts`, `test/`
- [ ] T4: Choosing feedback and overlays — as T3, and the guidelines that link to it
- [ ] T5: Charts, and What tideline doesn't include — as T3, `test/token-names.ts`, `docs/guidelines/color.md`
- [ ] T6: README links, `AGENTS.md`, `TASKS.md`; mark `component-safe-areas.md` as `done`
