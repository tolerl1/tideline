# DataTable, phone layout: the phone footers and search's clear button (F15b)

Status: in review

## Goal

F15a stacked the table's rows on phones (in a box 600px wide or narrower), but its footer is still
the wide pager, which wraps and crowds a phone's width. This part gives phones their own footers, a
slim pager row, a floating capsule or endless scroll, lets an app pick a different footer for each
layout, and gives the table's search field tideline's own 44px clear button, the same in every
browser (D-242, D-281). It also finishes D-385. `DataTable` stays unexported until F15d (D-300).

## Acceptance criteria

- AC-1: Choosing footers (D-242, D-386):
  - `footer` takes `"pager"`, `"scroll"`, or `{ wide, phone }`, where `wide` is `"pager"` or
    `"scroll"` and `phone` is `"pager"`, `"capsule"` or `"scroll"`; both keys are required, and
    `"capsule"` is a type error anywhere but `phone`. One value applies to both layouts: `"pager"`
    is the wide pager and the phone pager row. Without `footer`, every row shows in both layouts
    (D-328).
  - The wide layout uses `wide`, the stacked layout `phone`; the footer follows the layout as the
    box crosses 600px.

  Test: `StackedLayout.browser.test.tsx` › footers › one footer value applies to both layouts; ›
  `{ wide, phone }` picks each layout's footer as the box resizes; › capsule only as the phone
  value (a `@ts-expect-error` line, checked by `pnpm typecheck`)

- AC-2: Switching how rows load (D-387, D-388):
  - When a switch across 600px changes how rows load (a pager or capsule to scroll, or back), the
    table calls `onFooterChange("pager" | "scroll")` once, with the new way. A switch between the
    pager row and the wide pager, or the capsule and the wide pager, keeps the same page and calls
    nothing. Until it's measured, the table counts as wide (F15a draws the table then), so the app's
    first load follows `wide`; when the first measurement picks the stacked layout and its way
    differs, `onFooterChange` runs at once, before the first paint. A first measurement with the
    same way calls nothing.
  - On such a change the table starts over as for a new search (D-346): its own page goes back to
    1, the scroll box to its top, any standing load-more request is dropped, and the selection is
    trimmed to the selected rows still present once new rows land (D-357). It doesn't call
    `onPageChange`: an app that keeps `page` sets it to 1 in `onFooterChange`, as the guideline
    shows. Until the app passes new rows, the table shows the rows it has under the new footer;
    the guideline tells the app to set `loading` in `onFooterChange`, so they fade and pause
    (D-244, D-311) and the range is never read as final.

  Test: `StackedLayout.browser.test.tsx` › footers › calls onFooterChange when pager turns to
  scroll and back; › keeps the page and calls nothing between pager and capsule; › calls it once
  before the first paint when a narrow box's way differs, and not when it's the same; › starts
  over on a change: page 1, the top, and a standing request dropped; › trims the selection once the
  new rows land after a change

- AC-3: The phone pager row (D-389):
  - In the stacked layout with the `pager` footer: the range ("11–20 of 60") at the start, in a
    polite live region, and Previous and Next at the end as 44px icon-only ghost buttons named by
    `previousPage` and `nextPage`, each with a Tooltip repeating its name; chevrons flip in
    right-to-left text. No Rows per page: the page size stays as set.
  - Previous is off on page 1 and Next on the last; when one turns off while focused, focus moves
    to the other, or to the Tab-stop row when both are off: there's no Rows per page to go to, as
    D-331 does in the wide pager. Hidden in every state (D-248).

  Test: `StackedLayout.browser.test.tsx` › phone pagers › the pager row shows the range and pages
  with Previous and Next; › flips the chevrons in right-to-left text; › moves focus off a button as
  it turns off; › hides the phone pager in each state

- AC-4: The capsule (D-390):
  - With `phone: "capsule"`: a pill, a group named by `pages`, with Previous, "2 of 6" (`pageOf`,
    new in `footerText`, in a polite live region) and Next, the same 44px buttons and focus rule as
    AC-3. It's `position: sticky`: it stays 12px above the foot of the nearest scrolling box (the
    page, or an app's own scrolling container) while the table runs past it, centered on the
    table, and rests below the last row at the end, so it never covers the last row there. The
    guideline says so.
  - Like the pager row, it's hidden in every state: first load, No data, No results and Error
    (D-248).
  - Look: `--card` fill, `--input` edge, a shadow, fully round. In high-contrast mode its edge stays.
    The mockup uses the `--secondary` fill; `--card` is a deliberate difference (D-082) so the
    ghost buttons' hover and pressed fills show on it.

  Test: `StackedLayout.browser.test.tsx` › phone pagers › the capsule shows "2 of 6" and pages; ›
  the capsule sticks to the foot of the page and of a scrolling parent, then rests below the last
  row; › hides the phone pager in each state (capsule); `forced-colors.browser.test.tsx` › the capsule keeps its edge

- AC-5: Endless scroll on phones: in the stacked layout with the `scroll` footer, the end note works
  as in the table (D-333 to D-336), under the rows and as wide as the list, and its Try again has a
  44px tap area.

  Test: `StackedLayout.browser.test.tsx` › states › loads more as the end nears (existing);
  `touch.browser.test.tsx` › the whole data table › stacked footers have 44px tap areas

- AC-6: Search's clear button (D-281, D-391):
  - At every width, the table's search field draws no browser clear button; while it has text, an
    `InputButton` with the `close` icon, named "Clear search" (`clearSearch` in `filterText`), sits
    in its end: 36px on desktop, 44px at 760px and narrower and on touch screens.
  - A click or tap on it empties the field, reports `""` through `onSearchChange` at once (no
    300ms wait), and puts focus back in the field; the button goes. Escape in the field with text
    does the same in every browser; with no text, Escape does nothing to it.
  - Any wait for typed text is cancelled, so the old text is never reported after the clear.

  Test: `DataTable.browser.test.tsx` › search › the clear button shows with text and clears at
  once; › Escape clears in every browser; › no browser clear button; › a pending report is
  cancelled; `touch.browser.test.tsx` › the clear button has a 44px tap area; WebKit run of the same
  tests

- AC-7: The grouped column's second line (D-385): the `groupBy` column stays out of the default
  second line only while groups show; sorted by another column, with no groups, it's back in.

  Test: `StackedLayout.browser.test.tsx` › groups › puts the group's column back in the second line
  when another sort hides the groups

- AC-8: Touch, looks and contrast (D-042, D-089, D-145, D-254): the new buttons have 44px tap areas
  on phones, a pressed look, hover only inside `@media (hover: hover)`, visible focus rings in both
  palettes and modes, and keep their shape in high-contrast mode. The range and "2 of 6" are
  `--muted-foreground` and `--foreground` on `--card`: pairs already checked.

  Test: `touch.browser.test.tsx` › the whole data table › stacked footers and the clear button
  (scene: hover, press, tap flash, press contrast); `forced-colors.browser.test.tsx`;
  `test/hover.test.ts` (existing rules)

- AC-9: Docs: the Stacked layout story gets a footer choice (pager row, capsule, scroll) and a
  search field; the guideline's "On phones" section covers the phone footers, `{ wide, phone }`
  with `onFooterChange` (recommending `phone: "scroll"`), and the clear button; the footer prop's
  doc comments follow.

  Test: `test/guidelines.test.ts` and the Storybook catalog checks (existing)

## Approach

`footer` resolves to one footer per layout; `paging` and `scrolling` come from the layout's own
footer, so the existing pager, page clamp, endless scroll and selection rules run unchanged. A layout
effect compares the way rows load with the last measured layout's, and on a change runs the same
start-over as a new search plus `onFooterChange`. `Pager.tsx` gets a `look` (`wide`, `row`,
`capsule`) so the three share the page arithmetic and the focus rule. The clear button fills
Input's `end` slot; CSS hides the browser's own only on the table's search field, so a plain
`Input type="search"` keeps its own (D-285). The alternative, a separate `pagerStyle` prop, lost
to `phone: "capsule"`: one prop says everything about footers (user).

## Out of scope

- F15c: the filter button and its badge in the search field (it will share `end` with the clear
  button, so Input's end padding must then fit two buttons), chips and the filter sheet. F15d:
  select mode, the export and the whole phone check (D-371).
- Rows per page on phones.

## Decisions

- D-386 `footer` takes one value or `{ wide, phone }`; `"capsule"` is a phone value only. The
  guideline recommends `phone: "scroll"`: that's what D-242's "default" means, since the server
  loads the rows (D-219); without `footer`, every row still shows (D-328). Replaces a separate
  `pagerStyle` prop. (user)
- D-387 `onFooterChange("pager" | "scroll")` runs only when a switch changes how rows load; pager
  and capsule share the page and call nothing. Unmeasured counts as wide, so a narrow first
  measurement with another way calls it before the first paint. (user; agent's call: mount)
- D-388 On such a change the table starts over as for a new search: page 1, the top, the selection
  trimmed once new rows land. It calls only `onFooterChange`, not `onPageChange`, and shows the
  rows it has until new ones come; the app sets `loading`. (agent's call)
- D-389 The phone pager row: the range, then Previous and Next as 44px icon-only buttons with
  tooltips; no Rows per page, as in the mockup. Focus off a button that turns off goes to the other,
  else the Tab-stop row. Amends D-331 for the phone footers. (agent's call)
- D-390 The capsule sticks 12px above the nearest scrolling box's foot and rests below the last
  row; `--card` fill with an `--input` edge and a shadow, not the mockup's `--secondary` (D-082).
  Its "2 of 6" is `pageOf` in `footerText`. Hidden in every state, like the pager row. (agent's
  call; user: hidden in every state)
- D-391 The clear button is at every width, replacing the browser's own on the table's search only;
  it reports at once and returns focus, and Escape does the same everywhere. Amends D-281's
  "phone". (user: every width; agent's call: the rest)

## Tasks

- [x] T1: D-385, and mark F15a's doc done — `DataTable.tsx`, `StackedLayout.browser.test.tsx`,
      `docs/features/data-table-stacked.md`
- [x] T2: `footer` per layout and `onFooterChange` — `DataTable.tsx`, tests
- [x] T3: The pager row and the capsule — `Pager.tsx`, `footer-text.ts`, `data-table.css`, tests
- [x] T4: The clear button — `DataTable.tsx`, `filter-text.ts`, `data-table.css`,
      `DataTable.browser.test.tsx`
- [x] T5: Touch, high contrast, hover rules — `touch.browser.test.tsx`,
      `forced-colors.browser.test.tsx`
- [x] T6: Story, guideline, `TASKS.md`, `DECISIONS.md` — `stories/components/data-table.stories.tsx`,
      `docs/guidelines/data-table.md`
- [x] Learned: inline code in a guideline doesn't wrap, so a long one widened the DataTable docs page
      past a phone's width; added to `AGENTS.md` › Watch for
