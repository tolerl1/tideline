# Safari, phone and catalog fixes

Status: in review

## Goal

tideline is only tested in Chromium at the moment, and its catalog has visible faults on phones.
This feature tests every component in Safari's engine (WebKit) and in an emulated iPhone, fixes the
catalog's phone layout and theming, tidies card and meter spacing, and ships a small icon set so
the bottom bar looks finished.

## Acceptance criteria

Test runs

- AC-1: Given any CPU count, when `pnpm test` or `pnpm check` runs, then only Chromium starts, with
  at most 4 workers. `pnpm test:webkit` and `pnpm test:iphone` each start only their own engine,
  and a bare `vitest` starts only Chromium. Test: `test/engines.test.ts` "starts one browser and at most 4 workers", "has a script per engine".
- AC-2: Given a catalog check that passes, fails or is interrupted (Ctrl+C), when it ends, then its
  browser and its file server are closed. No test script starts Storybook. Test: `test/catalog/cleanup.check.ts` "closes its browser and server when it …".
- AC-3: Given the component browser tests, when they run in WebKit and in WebKit as an iPhone, then
  they pass. The only tests an engine leaves out are the ones listed under Approach, each marked
  with its reason. Test: `pnpm test:webkit` and `pnpm test:iphone`, every component test.
- AC-4: Given a pull request, when CI runs, then one job runs the component tests in Chromium,
  WebKit and iPhone, and the catalog check in Chromium and WebKit, one after another, with both
  browsers cached. Test: `test/ci.test.ts` "runs the check, then the other engines one after another", "caches both browsers".

Catalog

- AC-5: Given every docs page in the built catalog at 390px wide, in Chromium and WebKit, when it
  loads, then the page doesn't scroll sideways and nothing in a story passes the edge of its
  preview, except inside a box that scrolls by itself. Sheets, menus and toasts are closed on load,
  so they don't count. Test: `test/catalog/docs-pages.check.ts` "stays inside a phone's width".
- AC-6: Given every docs page, when the toolbar's palette or mode changes, then the page, its
  preview frames, its props tables and any embedded story show that palette and mode. Test: same file, "follows the toolbar's palette and mode, on load and after".
- AC-7: Given the Card and List docs at 390px, when they load, then the themed area fills the
  preview frame with the cards inside it, no fixed width or padding makes it wider than
  the frame, and no gray frame shows in either mode. Test: same file, "fill their frame".
- AC-8: Given a table wider than the screen, when someone swipes it or focuses it and presses the
  arrow keys, then it scrolls inside its own box, which has a name for screen readers. Test: same file, "scroll in a named box with the arrow keys".
- AC-9: Given the Navigation docs at 390px and 1280px, when they load, then Sidebar and BottomNav
  both show, and each preview is no more than 48px taller than its content. Test: same file, "show both navigation parts, without a gap".

Components

- AC-10: Given a card on a phone or touch screen, when it has a header action, then its title sits
  as far from the card's top as in a card without one, the action is still at least 44px tall, and
  it doesn't cover a link in the first row below, or the title when the action wraps under it. Test: `Card.browser.test.tsx` "has its title in the same place", "keeps its action clear of a link", "keeps actions clear of the title and each other".
- AC-11: Given a card that ends in a list, when it renders, then the gap below the last row's text
  is within 2px of the gap above the title, and links in that row keep their 44px tap area. Test: same file, "has the same space below a list that ends it".
- AC-12: Given a meter's label row too narrow for both texts, when it renders, then the label stays
  whole and the value moves below it, aligned right. A label breaks only if it's wider than the
  row by itself. Test: `test/catalog/docs-pages.check.ts` "move below their names, at the row's end".
- AC-13: Given `<Icon name="…">`, when it renders, then it draws a 24-unit, 1.8-stroke, round,
  `currentColor` line icon that screen readers skip, 20px unless
  the part around it sets a size. Names: `home`, `search`, `settings`, `more`,
  `add`, `close`, `check`, `chevron-up`, `chevron-down`, `chevron-left`, `chevron-right`,
  `calendar`, `folder`, `user`, `bell`, `chart`, `edit`, `copy`, `trash`. Test: `Icon.browser.test.tsx`, all.
- AC-14: Given the stories, when they show an icon, then it comes from `Icon`: no story draws its
  own `<svg>`. Guideline code samples use `Icon` too. Test: `test/catalog.test.ts` "come from Icon, not from svg drawn in place".
- AC-15: Given the bottom bar, when a tab or More is current, then a 16px by 2px line marks it
  (24px by 3px before), at 3:1 contrast or better on the bar in every palette and
  mode, and visible in high-contrast mode. More's icon is
  three outlined dots. Test: `BottomNav.browser.test.tsx` "marks the current tab", "draws More as three outlined dots"; `forced-colors.browser.test.tsx` "the bar's line".

## Approach

**Engines.** One environment variable picks the engine in `vitest.config.ts`, so no command can
start two. Tests now force hover, focus and touch through Chromium's debugging channel (CDP), which
WebKit lacks: 349 of 448 tests fail there for that reason alone. Chromium keeps it; WebKit uses the
real mouse, real focus and Playwright's own media settings. In a trial of this, no failure came
from a component, so no component behavior is expected to change for Safari. If one must, I stop and
explain first.

Tests an engine leaves out, all of which still run in Chromium:

- WebKit and iPhone: high-contrast colors (Safari has no such mode), safe-area insets, and the
  accessibility-tree query, which have no WebKit equivalent.
- Desktop WebKit: touch emulation. The iPhone run covers touch.
- iPhone: sizes that apply only with a mouse, since an iPhone is always a touch screen.

**Catalog check.** `pnpm test:catalog` opens the built catalog with one browser and one page at a
time, then switches palette and mode with the toolbar's own event. It runs in `pnpm check` after
the catalog build; `pnpm test:catalog:webkit` does the same in WebKit.

**Catalog fixes.** The BottomNav preview is an embedded frame that sends its default palette and
mode back to the page, which is why Navigation ignores the toolbar. Both navigation previews become
plain inline ones in fixed boxes, with their show/hide rule overridden in the story only. The
alternative, keeping the frame and filtering its messages, leaves it a fixed height. Wide tables
get a focusable scrolling box around them, rather than CSS that changes Storybook's tables.

**Components.** The card action's extra height overflows the title row through negative margins
instead of making the target smaller. The meter's label row is story and guideline markup, not part
of `Meter`, so it's fixed there, using wrapping as `ListRow` does for titles. `Icon` is one
component with typed names, rather than 19 exports.

## Out of scope

- Firefox, real devices, and visual regression testing.
- Domain-specific icons, filled icons, and a way for apps to add icons to the set.
- A label row built into `Meter` (a new public API).
- Select's arrow, checkbox marks and MenuChip's ▾, which aren't icons in the set.

## Decisions

- D-124 Local runs use Chromium and at most 4 workers; WebKit and iPhone run on demand, one engine
  at a time. (user)
- D-125 CI runs the three setups one after another in one job, so it pays for setup once. (agent's
  call)
- D-126 tideline ships a small set of common UI icons. Amends "Not doing: icon sets" in
  `docs/PLAN.md` and `AGENTS.md`. (user)
- D-127 Icons come from one `Icon` component with a typed `name`. (agent's call)
- D-128 The set also has `edit`, `copy` and `trash`, which the menu's stories need. (agent's call)
- D-129 The bottom bar's line is 16px by 2px. Amends D-080. (user: quieter; agent's call: the size)
- D-130 A meter's value wraps below its label, aligned right. (agent's call)
- D-131 Tests that need high-contrast mode, safe areas or the accessibility tree run in Chromium
  only. (agent's call)

## Tasks

- [x] T1: Preview frame, wide tables and navigation previews — `.storybook/`, `stories/`
- [x] T2: Catalog check — `test/catalog/`, `vitest.catalog.config.ts`, `package.json`
- [x] T3: Engine choice, worker cap and WebKit-ready test helpers — `vitest.config.ts`,
      `package.json`, `test/states.ts`, `test/forced-colors.ts`, `*.browser.test.*`
- [x] T4: CI for all three setups — `.github/workflows/ci.yml`, `test/ci.test.ts`
- [x] T5: Card spacing and the meter label row — `src/components/card/`, `src/components/list/`,
      `stories/components/meter.stories.tsx`, `docs/guidelines/`
- [x] T6: Icon set, used in every story, with its guideline — `src/components/icon/`, `stories/`
- [x] T7: Bottom bar's More icon and current-tab line — `src/components/nav/`
- [x] T8: Plan, README, agent rules and decisions — `docs/PLAN.md`, `README.md`, `AGENTS.md`,
      `DECISIONS.md`
