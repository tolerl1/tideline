# Navigation

Status: in review

## Goal

Apps need one way to move between their main pages that suits the screen. Sidebar (every page, in
groups, at 761px and wider) and BottomNav (a few main pages plus More, at 760px and narrower) keep
the reference design's overall look, work with any router, and meet tideline's keyboard, screen
reader, touch and contrast rules.

## Acceptance criteria

- AC-1: Sidebar renders a `<nav>` (named "Pages" unless `aria-label` is set) with an optional
  `header`, then `groups`: each a list of links, named by its `heading` when it has one. Each link
  shows its `label` and, if given, its `icon`, which is hidden from screen readers.
  Test: `Sidebar.browser.test.tsx` › is a navigation landmark with a header…; takes another name, and hides icons…
- AC-2: Given `current`, the link whose `href` equals it, and no other, has `aria-current="page"` in
  each of Sidebar, the bar and the More sheet. With no match, nothing is current.
  Test: `Sidebar.browser.test.tsx` › marks only the current page…; `BottomNav.browser.test.tsx` › marks the current tab…; opens every page in a sheet, with the current one marked
- AC-3: By default links are plain `<a href>`. Given `renderLink`, every link in Sidebar, BottomNav
  and the More sheet is what it returns, called with `href`, `className`, `aria-current` and
  `children`.
  Test: `Sidebar.browser.test.tsx` › draws plain links, or whatever renderLink returns; `BottomNav.browser.test.tsx` › closes when a link is followed, with plain links / renderLink
- AC-4: Sidebar shows at 761px and wider and BottomNav at 760px and narrower. The other is
  `display: none`, so it's out of the tab order and hidden from screen readers.
  Test: `Sidebar.browser.test.tsx` › shows at 761px and wider…; `BottomNav.browser.test.tsx` › shows at 760px and narrower…
- AC-5: Sidebar fills its container's width and sticks 20px from the top, at most the viewport
  minus 40px tall, scrolling inside. `--card` fill, 1px `--border`, 14px corners, 16px block and
  10px inline padding. Links are 40px tall (at least 44px with `pointer: coarse`), 15px medium
  `--foreground` text, 20px icons, a 10px gap and 10px corners; hover fills `--secondary`. The
  current link is `--foreground` with `--card` text, on hover too. Headings are 12px medium
  `--muted-foreground`.
  Test: `Sidebar.browser.test.tsx` › matches the reference panel and links; stays on screen and scrolls inside…; makes links at least 44px tall on touch screens; <palette> in <mode> mode
- AC-6: BottomNav renders a `<nav>` (named "Main" unless set) fixed to the bottom edge: `items` in
  equal columns, then a More button when `groups` is given. `--card` fill, 1px top `--border`, 6px
  block and 4px inline padding, plus the device's safe areas. Tabs are at least 52px tall, with a
  20px icon over an 11px medium one-line label in `--muted-foreground`; a label too long for its
  tab is cut with an ellipsis. Five tabs (More included) fit a 320px screen without overflow.
  Test: `BottomNav.browser.test.tsx` › is a navigation landmark with its tabs, then More; matches the reference bar…; adds the device's safe areas…; fits five tabs on a 320px screen…
- AC-7: The current tab's icon and label are `--accent-text`, and a 24px by 3px `--accent-text`
  line sits at the bar's top edge above it. Other tabs have no line.
  Test: `BottomNav.browser.test.tsx` › marks the current tab with the accent text color and a line…
- AC-8: More is marked current (`aria-current="true"`, same color and line) when `current` is a
  page in `groups` that isn't in `items`. A group with no items isn't drawn, and with no pages in
  `groups` there's no More button.
  Test: `BottomNav.browser.test.tsx` › marks More when the current page is only in the sheet; has no More without pages to show…; `Sidebar.browser.test.tsx` › is a navigation landmark…
- AC-9: More (`aria-haspopup="dialog"`, named by its visible label) opens a modal Sheet titled "All
  pages" with a Close button at the top end and every group, with links 48px tall in 16px text.
  Close, Escape or a backdrop click closes it and focus returns to More. `moreLabel`, `sheetTitle`
  and `closeLabel` change the words.
  Test: `BottomNav.browser.test.tsx` › opens every page in a sheet…; closes on Close, Escape and the backdrop…; takes other words…
- AC-10: A plain click on a link in the More sheet closes it, with the default link or
  `renderLink`, and focus returns to More unless the app moves it. A click with Ctrl, Cmd, Shift
  or Alt leaves it open.
  Test: `BottomNav.browser.test.tsx` › closes when a link is followed…; stays open on a click that opens another tab…
- AC-11: The More sheet spans the full width along the bottom edge at every width up to 760px, at
  most 82% of the viewport tall, with 18px top corners, and scrolls when its content is taller. If
  the viewport becomes wider than 760px while it's open, it closes and the page works again.
  Test: `BottomNav.browser.test.tsx` › spans a 390px / 760px screen…; is at most 82% of the screen tall…; closes the sheet when the screen becomes wide…
- AC-12: While a BottomNav is in the page at 760px and narrower, the toast sits 96px plus the safe
  area from the bottom, clear of the bar; otherwise 20px. An app's own `--tl-toast-offset` on
  `:root` still wins.
  Test: `BottomNav.browser.test.tsx` › lifts the toast clear of the bar…
- AC-13: In every palette and mode, on the parts' own `--card` surface: link, heading, tab and
  current-link text reach 4.5:1, at rest and on hover; the current tab's line and all focus rings
  reach 3:1. Focus rings are 2px solid `--ring`; the ring on a current (ink) link sits 2px outside
  the fill, on `--card`, and a tab's ring isn't cut off by the screen edge. Both parts use the
  right colors inside a section with its own `data-theme`.
  Test: `Sidebar.browser.test.tsx` and `BottomNav.browser.test.tsx` › <palette> in <mode> mode; uses its own section's mode…
- AC-14: `docs/guidelines/nav.md` covers groups, `current` (including sub-pages), `renderLink`,
  icons, at most four `items` beside More, moving focus to the new page, and a copy-paste page layout whose bottom padding keeps content clear of the bar.
  `color.md` says how each part marks the current page, and `toast.md` names the 96px offset.
  Test: `test/guidelines.test.ts` › the navigation guideline
- AC-15: Storybook has stories for both parts and a docs page with props tables and the guideline,
  using made-up, domain-neutral pages.
  Test: `test/catalog.test.ts` › the nav docs page, the navigation docs page; `test/docgen.test.ts` › the navigation props tables
- AC-16: `Sidebar`, `BottomNav` and their types are exported from the package entry, with their CSS
  in `components.css`.
  Test: `test/package.test.ts` › exports Sidebar / BottomNav; bundles every component's stylesheet; packed files

## Approach

`src/components/nav/` holds both components and an internal `NavLinks` that draws the groups for
Sidebar and the More sheet, so they can't drift apart. Data in, like the chip groups (D-057):
`groups: { heading?, items }[]`, `items: { href, label, icon? }[]`. CSS media queries pick the part,
so there's no flash and nothing depends on JavaScript. The More sheet is the existing `Sheet` with
its own shape; it listens for link clicks on its body, so a `renderLink` can't forget to close it,
and a `matchMedia` listener closes it on wide screens. The toast offset is a zero-specificity
`:root:has(.tl-bottom-nav)` rule. An `onNavigate` callback lost to `renderLink` because it drops
router features such as preloading.

## Out of scope

- A page layout component and a phone top bar (the guideline has a layout example instead).
- An icon set, count badges on links, nested or collapsible groups, reading the URL.
- The `TASKS.md` items.

## Differences from the reference design

- The current tab has a line as well as a color, and uses `--accent-text`, which is readable in
  dark mode.
- More's accessible name is its visible label, so voice control finds it.
- Links are real lists, so screen readers say how many there are.
- Sidebar links grow to 44px on touch screens; Close is an outline Button, 44px on phones.
- The More sheet's backdrop is `--overlay`, like every sheet, and it clears the safe area.

## Decisions

- D-079 Links come from a `renderLink` prop; plain `<a>` by default. (user)
- D-080 The bottom bar marks the current page with `--accent-text` plus a short line. (user)
- D-081 F6 ships the nav only; the guideline has a layout example. (user)
- D-082 The reference design is a baseline, not a spec. Keep its overall look, but improve on it
  where it falls short, such as accessibility, consistency or clarity, and list each deliberate
  difference in the PR. Amends D-016; also a Project rule in `AGENTS.md`. (user)
- D-083 The app passes the current page's `href`; tideline doesn't read the URL. (agent's call)
- D-084 The sidebar's current page is the ink inversion (D-059). (agent's call)
- D-085 BottomNav sets the toast offset to 96px through `:has()`, and apps can override it.
  (agent's call)
- D-086 The More sheet closes when the screen becomes wide. (agent's call)
- D-087 The More sheet has a Close button, unlike other sheets (D-073): it has no Cancel button,
  and a phone has no Escape key. (agent's call)

## Tasks

- [x] T0: Doc, decisions, plan (F6 ticked and reworded for D-082); mark the sheets doc done; the
      new Project rule — `docs/`, `DECISIONS.md`, `AGENTS.md`
- [x] T1: Shared links and Sidebar — `src/components/nav/`
- [x] T2: BottomNav and its More sheet — `src/components/nav/`
- [x] T3: Toast offset — `src/components/nav/nav.css`, toast tests
- [x] T4: Guidelines — `docs/guidelines/nav.md`, `color.md`, `toast.md`, `test/guidelines.test.ts`
- [x] T5: Stories, docs page, exports, README — `stories/components/`, `src/index.ts`,
      `src/components.css`, catalog, docgen and package tests
