# Tooltip

Status: in review

## Goal

An icon-only button names itself to screen readers, but people who see it have to guess. This adds
`Tooltip`: a short text label that appears beside an element on hover or keyboard focus. It only
repeats or adds to what's already there, so nobody misses anything without it, such as on a phone.

## Acceptance criteria

- AC-1 (hover): Given a wrapped element, when a mouse or pen rests on it for 500ms, then the tooltip
  shows. Leaving sooner shows nothing. When the pointer leaves both the element and the tooltip, it
  hides.
  Test: `Tooltip.browser.test.tsx` › with a mouse › shows after resting for 500ms…; › shows
  nothing when the pointer leaves sooner
- AC-2 (focus): Given keyboard focus arrives (`:focus-visible`), then the tooltip shows at once, and
  hides when focus moves away. Focus from a mouse click doesn't show it. While the element has both
  hover and keyboard focus, it stays until both are gone.
  Test: `Tooltip.browser.test.tsx` › with a keyboard › shows at once on focus…; with a mouse ›
  doesn't show for focus from a click…; › with keyboard focus too, stays until both are gone
- AC-3 (staying open): Given an open tooltip, when the pointer crosses the 4px gap onto it, however
  slowly, then it stays open. It never closes by itself after a time.
  Test: `Tooltip.browser.test.tsx` › with a mouse › stays while the pointer crosses the gap onto
  it…
- AC-4 (Escape): Given an open tooltip, when Escape is pressed, wherever focus is, then it hides,
  focus doesn't move, and it stays hidden until the next hover or focus. Inside a `Sheet`, that press
  closes only the tooltip; the next one closes the sheet.
  Test: `Tooltip.browser.test.tsx` › with a mouse › hides on Escape…; with a keyboard › hides on
  Escape and keeps focus…; › in a sheet…
- AC-5 (pressing): When the element is clicked or activated by keyboard, then its tooltip hides, or
  never appears if it was still waiting. It doesn't show while the element's own menu is open
  (`aria-expanded="true"`). When a menu or sheet closes and gives focus back to the element, the
  tooltip shows if the person is using the keyboard, as for any keyboard focus, and not after a mouse
  click.
  Test: `Tooltip.browser.test.tsx` › with a mouse › hides when pressed…; with a keyboard › hides
  when the button is pressed…; on a menu's button
- AC-6 (touch): Given a touch, when the element is tapped or held, then no tooltip appears, a text
  field included. The tap still does its normal job.
  Test: `Tooltip.browser.test.tsx` › on a touch screen
- AC-7 (screen readers): When `text` is the same as the element's `aria-label`, ignoring spaces at the
  ends, the tooltip is hidden from screen readers and adds no `aria-describedby`. Otherwise it has
  `role="tooltip"` and the element's `aria-describedby` points to it, after any IDs already there. The
  description is there while the tooltip is closed too.
  Test: `Tooltip.browser.test.tsx` › for screen readers
- AC-8 (place): The tooltip sits 4px above the element, centered. `placement` takes `top`, `bottom`,
  `start` or `end` (`start` is the left in left-to-right text, the right in right-to-left). Where it
  doesn't fit it takes the opposite side, and `start` and `end` then try above and below. Above and
  below, it shifts sideways to stay at least 8px from the screen's edge, at 390px too. A scrolling
  parent doesn't cut it off, and it sits above a `Sheet`.
  Test: `Tooltip.browser.test.tsx` › where it shows, with anchor positioning; › isn't cut off by a
  scrolling parent; with a keyboard › in a sheet, sits above it…
- AC-9 (older browsers): Given a browser without anchor positioning (Safari before 26), when the
  tooltip opens, then it's still 4px from the element, on the side asked for or the opposite one, and
  on screen. It hides when the window resizes or anything scrolls, a box inside a `Sheet` included.
  Test: `Tooltip.browser.test.tsx` › where it shows, without anchor positioning; › without anchor
  positioning, hides when a box inside the page scrolls…
- AC-10 (look): A `--foreground` fill with `--card` text, like `Toast`. 12px text, 4px by 8px padding,
  `--radius-md` corners, `--shadow-md`, at most 256px wide, and longer text wraps. No arrow. Text
  reaches 4.5:1 in every palette and mode, and a section with its own `data-theme` uses its own
  colors. It fades in over 150ms, and not at all under reduced motion.
  Test: `Tooltip.browser.test.tsx` › the look
- AC-11 (high contrast): With `forced-colors: active`, the tooltip has a visible border and readable
  system colors.
  Test: `forced-colors.browser.test.tsx` › a tooltip has an edge and readable text
- AC-12 (layout and edge cases): Wrapping an element doesn't move or resize it in a row of buttons, and
  a full-width button can stay full width. A disabled element shows no tooltip (D-066). Empty `text`
  shows no tooltip and adds no description. Removing the component while it's waiting or open leaves
  nothing behind. Two tooltips never share an ID.
  Test: `Tooltip.browser.test.tsx` › around its element; for screen readers › adds nothing when
  the text is empty; › describes the element…; with a mouse › doesn't show on a disabled button; ›
  removed while waiting…; › hides when its element is disabled…
- AC-13 (with `Menu`): Given a `Menu` whose `renderTrigger` returns a `Button` inside a `Tooltip`, then
  hover and focus show the tooltip, and the menu opens, works by keyboard and closes as before.
  Test: `Tooltip.browser.test.tsx` › on a menu's button
- AC-14 (package and catalog): `Tooltip` and its types are exported and its CSS is in
  `components.css`. The catalog page has a props table and stories for an icon-only button, a text
  button with a longer description, placements, and the screen's edge. The icon-only buttons in the
  Button stories and the icon trigger in the Menu stories use it.
  Test: `test/package.test.ts`; `test/docgen.test.ts`; `test/catalog.test.ts` › the tooltip docs
  page; › icon-only buttons in stories
- AC-15 (guideline): `docs/guidelines/tooltip.md` says when to use a tooltip, and when a visible label,
  a field hint or a toast instead. It says tooltips don't appear on touch, icon-only buttons still need
  an `aria-label`, and essential information never goes in one.
  Test: `test/guidelines.test.ts` › the tooltip guideline
- AC-16 (engines): The tests run in all three setups in CI. Focus, Escape, placement and screen reader
  tests run in each. Hover tests run in Chromium and desktop WebKit, since an iPhone has no mouse.
  Touch tests run in Chromium and iPhone, since desktop WebKit has no touch. High contrast runs in
  Chromium only (D-131). Each test left out says why.
  Test: `pnpm check`, `pnpm test:webkit` and `pnpm test:iphone`, run by CI (`test/ci.test.ts`)

## Approach

`<Tooltip text="More options">` wraps one element, as `Menu` wraps its button. The wrapper is a small
box the size of the element; it listens for the pointer, focus and presses, and the tooltip is attached
to it. The tooltip is a native popover (`popover="manual"`, so it never closes an open menu) placed by
CSS anchor positioning. A trial in Chromium and WebKit gave the same flips and shifts in both at 390px,
using at most three fallback positions of the five browsers allow (D-117).
An invisible strip joins the tooltip to the element, so the pointer can cross the gap without a timer.
Older browsers get one measurement in JavaScript when it opens, because `Menu`'s fallback (the foot of
the screen) would put the label too far away to reach. The alternative, the browser's own `title`
attribute, never shows on keyboard focus and can't be dismissed or styled.

## Out of scope

- Links, buttons or formatting inside a tooltip: that's a popover or a menu.
- Showing on long press, app control of the open state, and a delay prop.
- An arrow pointing at the element.
- Adding tooltips inside other components by default.
- Explaining why a button is disabled: the keyboard can't reach it, so the guideline says to use
  visible text.

## Differences from the reference design

- Its only tooltip is a light, bordered chart panel. Control labels here are ink, like tideline's toast.

## Decisions

- D-132 Tooltip is its own feature, F6i, before F7. (user)
- D-133 `Tooltip` wraps one element and takes plain `text`; the element keeps its own name. (agent's
  call)
- D-134 Hover waits 500ms; keyboard focus shows it at once. Neither is a prop. (agent's call)
- D-135 A tooltip that matches the element's `aria-label` is hidden from screen readers
  automatically; any other text becomes a description. (agent's call)
- D-136 Pressing the element hides its tooltip, so it never covers what opens. (user)
- D-137 The tooltip is the ink fill with no arrow, like the toast. (agent's call)
- D-138 Without anchor positioning, the tooltip is placed once by JavaScript and hides on scroll.
  (agent's call)

## Tasks

- [x] T0: Doc, decisions, plan entry; mark the F6h doc done — `docs/`, `DECISIONS.md`
- [x] T1: Tooltip with browser tests — `src/components/tooltip/`, `src/components.css`, `src/index.ts`
- [x] T2: High-contrast test — `src/components/forced-colors.browser.test.tsx`
- [x] T3: Stories, docs page, guideline, pointers, README — `stories/components/`,
      `docs/guidelines/` (`tooltip.md`, `button.md`, `menu.md`, `icon.md`), `README.md`, `test/`
