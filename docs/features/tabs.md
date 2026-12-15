# Tabs

Status: in review

## Goal

A page with several views of one thing, such as a project's overview, activity and files, needs a
way to switch between them without leaving the page. This adds `Tabs`: a row of tabs and their
panels, with full keyboard support.

## Acceptance criteria

- AC-1 (what it shows): Given `items` (`value`, `label`, `panel`, optional `disabled`), a `value` and
  a `label` naming the row, then every item has a tab, and only the chosen item's panel shows.
  Screen readers get a named tab list, which tab is selected, and a panel named by its tab. Two Tabs
  on one page never share IDs.
  Test: `Tabs.browser.test.tsx` › what it shows
- AC-2 (choosing): Given an enabled tab that isn't chosen, when it's clicked or tapped, then
  `onChange` gets its `value` once. Pressing the chosen tab again does nothing. The app holds the
  `value`.
  Test: `Tabs.browser.test.tsx` › choosing with the pointer
- AC-3 (arrow keys): Given focus on a tab, Left and Right move to the previous and next tab, wrapping
  at the ends, and Home and End move to the first and last. Focus moves and `onChange` is called
  straight away, unless that tab is already chosen. Disabled tabs are skipped. In right-to-left text,
  Left and Right swap. Up, Down and any combination with Ctrl, Alt, Shift or Meta keep their browser
  behavior.
  Test: `Tabs.browser.test.tsx` › the arrow keys
- AC-4 (Tab key): The row is a single stop: Tab goes to the chosen tab, then to its panel, then into
  the panel's content. The stop follows `value`. If `value` names a disabled item, its panel shows
  and the first enabled tab is the stop. If `value` matches nothing, no panel shows and the first
  enabled tab is the stop. If every tab is disabled, or there are no items, the row has no stop and
  nothing breaks.
  Test: `Tabs.browser.test.tsx` › the Tab key
- AC-5 (hidden panels): Every panel stays on the page while hidden, so text typed in one is still
  there after switching away and back. Nothing in a hidden panel can be focused or is read out.
  Test: `Tabs.browser.test.tsx` › hidden panels
- AC-6 (look): Tabs are 14px medium-weight text on a 1px `--border` line. The chosen tab has
  `--foreground` text and a 2px `--accent-text` line; the others have `--muted-foreground` text. On
  hover or while pressed, an enabled, unchosen tab gets `--foreground` text and a 2px `--input` line.
  Disabled tabs show at 50% opacity and don't react to hover.
  Test: `Tabs.browser.test.tsx` › the look › is 14px text 40px tall…
- AC-7 (narrow screens): Given more tabs than fit, at 320px the row scrolls sideways and the page
  doesn't. The chosen tab is scrolled into view when it appears and when `value` changes, without
  scrolling the page up or down. Labels never wrap.
  Test: `Tabs.browser.test.tsx` › a row that doesn't fit
- AC-8 (touch): Tabs are at least 44px tall and wide at 760px and narrower and on touch screens, and
  40px tall otherwise.
  Test: `Tabs.browser.test.tsx` › tap targets; › the look (40px)
- AC-9 (contrast): In every palette and mode, on `--card` and `--background`, tab text reaches 4.5:1
  at rest, on hover, pressed and chosen. The chosen line, hover line and focus ring reach 3:1. The
  focus ring is fully visible, not cut off by the scrolling row. A section with its own `data-theme`
  uses its own colors.
  Test: `Tabs.browser.test.tsx` › keeps text at 4.5:1…; › follows the mode of its own section
- AC-10 (high contrast and motion): With `forced-colors: active`, the chosen tab keeps a line in the
  system's `Highlight` color and unchosen tabs at rest have none. Under reduced motion nothing
  animates.
  Test: `forced-colors.browser.test.tsx` › the chosen tab keeps its line…; `Tabs.browser.test.tsx` › the look › animates the line…
- AC-11 (package and catalog): `Tabs` is exported with its types, its CSS is in `components.css`, and
  it has a catalog page with stories, a props table and a guideline. The guideline says when to use
  Tabs, a SegmentedControl or the navigation, and that every panel renders from the start.
  Test: `test/package.test.ts`; `test/catalog.test.ts`; `test/docgen.test.ts`; `test/guidelines.test.ts`

## Approach

One component takes an `items` array and a controlled `value`, like SegmentedControl and RadioGroup.
It follows the W3C tabs pattern: real buttons with tab roles, one of them in the Tab order, and the
panel switching as the arrow keys move. The W3C recommends that only when panels show instantly,
which keeping them all rendered ensures. The alternative was separate `TabList`, `Tab` and `TabPanel`
parts. They allow freer layouts, but apps could wire them up wrongly, and no other group here works
that way. No new packages or tokens.

## Out of scope

- Vertical tabs, closable tabs, and tabs that open a menu.
- Keeping the open tab in the URL. The app can do that through `value`.
- Creating panels only when first opened.

## Differences from the reference design

- The reference design has no tabs. The accent line follows BottomNav's current-page mark.

## Decisions

- D-103 to D-109: see `DECISIONS.md`.

## Tasks

- [x] T0: Doc, decisions and plan tick; mark the alert doc done — `docs/`, `DECISIONS.md`
- [x] T1: Tabs with browser tests — `src/components/tabs/`, `src/components.css`, `src/index.ts`
- [x] T2: High-contrast test — `src/components/forced-colors.browser.test.tsx`
- [x] T3: Stories, docs page, guideline, README — `stories/components/`, `docs/guidelines/`
      (`tabs.md`, plus pointers in `chips.md`, `nav.md` and `color.md`), `README.md`, `test/`
