# DataTable toolbar strip

Status: in review

## Goal

The wide table's toolbar (in a box wider than 600px) looks dated: an outlined search field, an outlined
selection bar and an outlined View button sit above the table's card. It becomes one strip inside the
card, above the column headings, as in the owner's mockup. Nothing about how it works changes, except
that actions that don't fit go in a ⋯ menu, so no row ever moves. Replaces D-511 and D-512; amends D-227,
D-051 and D-244.

## Acceptance criteria

"Wide" means the table's box is wider than 600px. "Touch" means `pointer: coarse` or a window 760px
or narrower (D-042). Each holds in left-to-right and right-to-left text.

- AC-1: Given a wide table with a search, a View button or selectable rows, then the toolbar is a strip
  inside the table's one frame: the same `--card` fill and `--input` edge as the table, rounded top
  corners, a 1px `--border` line between it and the headings, and no gap or second frame. Test: `ToolbarRow.browser.test.tsx` "is the top of the table's one frame with only …"
- AC-2: Given a wide table with no search, `viewMenu={false}` and rows that can't be selected, then
  there is no strip and the table's frame is as today. Test: `ToolbarRow.browser.test.tsx` "has no strip with no search, no View and no rows to select"
- AC-3: Given a strip with search, then search has no visible edge, a `--secondary` fill, and a 2px
  `--ring` focus ring when focused; in high-contrast mode it has a system-color edge. Its own "Clear
  search" button's hover and press each differ visibly from the fill, in both palettes and modes. Test: `ToolbarRow.browser.test.tsx` "draws search with a fill, no edge of its own and a focus ring"; "keeps text, icons and rings readable …" (the clear button); `forced-colors.browser.test.tsx` "the wide table's strip keeps its edge, its line, search's edge and the thin line"
- AC-4: Given a mouse (window wider than 760px), then search, every button in the strip and View are
  36px tall with tops level, and the strip is 53px tall (8px padding, 1px line), in both densities.
  Search is 240px wide.
  Test: `ToolbarRow.browser.test.tsx` "makes search, the bar's buttons and View one height, level, …" (with a mouse)
- AC-5: Given touch, then search, every button in the strip and View are 44px tall, each button's tap
  area is at least 44px by 44px, no two tap areas overlap, and the strip is 61px tall, in both
  densities. Test: `ToolbarRow.browser.test.tsx` the same test at 760px and on a touch screen; "gives every button a tap area of 44px that's its alone"
- AC-6: Given selected rows, then after search come a thin `--border` divider (none without search),
  "N selected", the app's actions as buttons with no edge or fill at rest, and an icon-only ✕ named
  "Clear selection" with a tooltip of the same words. A `tone: "danger"` action's text and icon are
  `--danger`. View is a button with no edge or fill, at the strip's end. Test: `ToolbarRow.browser.test.tsx` "shows a thin line, the count, plain actions and ✕ after search, and a plain View"; "says what ✕ does in a tooltip"
- AC-7: Given a selection that starts or ends, with or without search and View, at any width over
  600px and any number or length of actions, then the strip's height, search's top and start edge, View's place
  and every row's place stay the same. Search's width changes only in AC-8's last resort, and is back
  at 240px when the selection ends. Test: `ToolbarRow.browser.test.tsx` "moves nothing when a selection starts or ends, with …"
- AC-8: Given actions that don't fit on the strip's line, then the ones that don't fit, last first,
  are in a menu behind a ⋯ button named "More actions" before ✕, in the app's order, with their icons
  and danger tone; choosing one calls its `onSelect` with the selected rows. As the box widens they
  come back. With room for none, all are in the menu. The strip never scrolls sideways and nothing in
  it overlaps. If the line is still too full with every action in the menu (long words, large text),
  search narrows first, down to 160px, and then the count or the quiet words end in "…"; ⋯, ✕ and View
  are never cut off. Test: `ToolbarRow.browser.test.tsx` "puts the actions that don't fit, last first, in a ⋯ menu before ✕"; "puts every action in the menu when the first one doesn't fit"; "narrows search, then ends the count in …, when even ⋯ and ✕ don't fit"
- AC-8b: Given a resize that moves the focused action into the menu, then focus is on ⋯; given one that
  brings every action back while ⋯ has focus or its menu is open, then the menu closes and focus is on
  the last action; any other resize that changes what an open menu holds closes it with focus on ⋯;
  the toolbar always has exactly one Tab stop. Test: `ToolbarRow.browser.test.tsx` "keeps focus and one Tab stop as actions move into the menu and back"; "leaves focus where it is when it isn't in the bar"; "leaves focus on the page when a selection ended with focus in the bar"
- AC-9: Given selectable rows (through `selectionActions` or `onSelectionChange` alone), no search and
  none selected, with or without View, then the strip shows the app's
  `noneSelected` words ("No rows selected") in `--muted-foreground` where the count will be, and they
  aren't a second announcement for screen readers. Test: `ToolbarRow.browser.test.tsx` "shows quiet words in the count's place with no search, with …"
- AC-10: Given the strip, then the selection part is still a toolbar named by the app with one Tab
  stop and arrow keys, Home and End between its buttons (⋯ included); in No results and during a
  reload the actions and ⋯ are off (`aria-disabled`, faded, no hover or press, still reachable by Tab
  and arrows), ⋯ opens nothing, a ⋯ menu that's open when a reload starts closes with focus back on ⋯,
  no `onSelect` is called, and ✕ still works;
  and when the selection ends with focus in it, focus moves as today (D-359). Test: `ToolbarRow.browser.test.tsx` "is a toolbar with one Tab stop, and arrow keys that reach ⋯ and ✕"; "turns ⋯ off with the actions during a reload, closes its open menu, and leaves ✕ working"; `DataTable.browser.test.tsx` "Clear empties the selection and moves focus", "No results keeps it, turns off actions, …"
- AC-11: Given a table that scrolls sideways, has pinned or resized columns, or scrolls in its own box
  with stuck headings, then the strip stays put and full width while the columns scroll under it, and
  the stuck headings still stick at the top of the scrolling box. Test: `ToolbarRow.browser.test.tsx` "stays put, full width, while the columns scroll under it"; `DataTable.browser.test.tsx` "scrolls its own box under stuck headings", "keeps its own top edge above stuck headings with no strip"
- AC-12: Given the first load, a reload, No data, No results or an error, and each footer (pager,
  endless scroll, none), then the strip and the rest of the frame join with no gap or doubled line,
  and the reload's progress bar runs under the strip, over its line and above the headings, or along
  the frame's top when there's no strip. Test: `ToolbarRow.browser.test.tsx` "joins the rest of the frame with …"; "runs the reload's bar under the strip, or along the frame's top without one"; "runs the reload's bar under the taller strip on a touch screen"
- AC-13: Given both palettes and both modes, then text and icons in the strip are at least 4.5:1 and
  focus rings at least 3:1 on their real backgrounds, at rest, on hover and when pressed, danger
  actions included, also in a section whose `data-theme` differs from the page's; hover only shows inside `@media (hover: hover)`, never on an off action. Test: `ToolbarRow.browser.test.tsx` "keeps text, icons and rings readable on the page / in a section of its own mode"; "shows no hover or press on an action that's off"; `touch.browser.test.tsx` "hover changes nothing: data table selection", "pressed in …"; `test/hover.test.ts`
- AC-14: Given high-contrast mode, then the strip's edge, its line, the divider, search's edge and
  each button's hover, press and focus show in system colors. Test: `forced-colors.browser.test.tsx` "the wide table's strip keeps its edge, …", "the strip's ⋯, ✕ and View show a hover, a press and a focus ring", "the wide selection bar's actions show a press, danger ones too, but none while paused"
- AC-15: Given a box 600px wide or narrower (the stacked layout), then the row above the list is not in
  the card, search and Select are 44px tall, select mode's bar is 50px, and its elements and classes
  are the ones today's tests pin; no existing stacked-layout test changes. Test: `ToolbarRow.browser.test.tsx` "leaves the phone's row as it was: outside the card, search and Select 44px, select mode's bar 50px"; `StackedLayout.browser.test.tsx`, where only "lines up in a wide table without View, and keeps 8px before View with it" changed: it measures the wide table
- AC-16: Given a field outside the table, then it is still at least 44px tall. Test: `ToolbarRow.browser.test.tsx` "leaves a field outside the table 44px tall with a mouse"
- AC-17: Given the package's exports and props, then there is no new prop for the old look; the only
  API changes are one new word, `selectionText.more` ("More actions"), and `selectionText.clear`
  defaulting to "Clear selection". Test: `ToolbarRow.browser.test.tsx` "names ✕ and ⋯ in English unless the app passes its own words"; `test/docgen.test.ts` and `test/arg-types.test.ts` (no new prop)
- AC-18: Given the example app, then its checks find the strip's parts and pass; `data-table.md` and
  the DataTable stories describe and show the strip; `inputs.md` names the strip's search as the one
  field under 44px with a mouse, and `button.md` no longer describes the 36px-look bar buttons. Test: `test/catalog/example.check.ts`; `test/guidelines.test.ts`; `test/catalog` Storybook checks

## Approach

The toolbar stays where it is in the DOM, before the scrolling box, so it can't scroll sideways. In the
wide layout it takes the frame's top edge and corners, and the scrolling box gives its own top edge up,
the way the pager already carries the frame's bottom (D-330); a `data-strip` attribute on the root
switches this, and the stacked layout never has it. Search is tideline's `Input` restyled only inside
the strip; the actions, ✕ and View are ghost `Button`s; ✕ sits in a `Tooltip`; the ⋯ menu is `Menu`.
To know what fits, the bar measures its buttons' natural widths once (and when the actions or font
change) and compares them with the room left on the line, in a layout effect with a `ResizeObserver`,
replacing today's "has it wrapped" measurement. The alternative, wrapping onto a second line as today,
lost because rows move when a selection starts (owner's choice). A wrapper element around toolbar and
table was the other way to get one frame; it lost because it would change the stacked layout's DOM.

## Out of scope

- The stacked phone layout, select mode's bar, the filter chips and the column filter buttons.
- The table's own columns, rows, footers and states, beyond joining the strip to them.
- A prop for the old look; any change to `Input`, `Button`, `Menu` or `Tooltip` themselves.
- The mockup's switches and its sample table.
- Commonly expected, not picked: none.

## Decisions

- D-515 The wide table's toolbar is a strip inside the table's frame, above the headings, over a
  `--border` line: search on a `--secondary` fill with no edge, then a divider, "N selected", the
  actions as plain buttons, an ✕ named "Clear selection" with a tooltip, and View as a plain button at
  the end. 36px tall with a mouse, which amends D-051 for this one search field. Replaces D-511 and
  D-512. (user)
- D-516 On touch screens and in windows 760px or narrower, the strip's search, buttons and View are 44px
  tall. (user)
- D-517 Actions that don't fit go in a ⋯ "More actions" menu, last first; the strip is always one line.
  Amends D-227, whose bar wrapped. (user)
- D-518 A table with selectable rows, with or without `selectionActions`, always has its strip, the same
  height before and after a row is ticked. Without search, the existing `noneSelected` words ("No rows
  selected") show where the count will be, also beside View. No search, no View and no selectable rows:
  no strip. (user)
- D-519 Search's edge is its fill, 1.1:1 against the card, below D-308's 3:1 for edges: its icon and
  placeholder say what it is, the focus ring is `--ring`, and high-contrast mode gets a real edge. A
  deliberate exception for this one field. (user: the look; agent's call: the reasoning and the
  high-contrast edge)
- D-520 A danger action's press shows as a `--danger` edge on the hover fill, as Button's danger variant
  does: `--pressed` would take its text to 3.7:1 in dark mode. (agent's call)
- D-521 The reload's progress bar runs under the strip, above the headings. Amends D-244. (user)
- D-522 `selectionText.clear` now defaults to "Clear selection", and `selectionText.more` is new. Apps
  that pass their own `clear` keep it. A `feat`, not a breaking change. (agent's call)
- D-523 While the actions are off, ⋯ is off too and opens nothing, as the phone's Actions button does;
  an open ⋯ menu closes when a reload starts. (agent's call)
- D-524 When the line is too full even with every action in the menu, search narrows to 160px, then the
  count ends in "…"; the buttons are never cut off. (agent's call)

## Tasks

- [x] T1: The frame: strip joins the card, `data-strip`, when the strip shows (D-518), states,
      footers and the progress bar's place (D-521) — `DataTable.tsx`, `data-table.css`, `DataTable.browser.test.tsx`
- [x] T2: Search's look and the 36px/44px sizes; View as a plain button — `data-table.css`,
      `ViewMenu.tsx`, `ToolbarRow.browser.test.tsx`
- [x] T3: The selection part: divider, count or hint, plain actions, ✕ with tooltip, danger press,
      off state — `SelectionBar.tsx`, `selection-text.ts`, `data-table.css`, tests
- [x] T4: The ⋯ menu for actions that don't fit; remove the wrap measurement — `SelectionBar.tsx`,
      `DataTable.tsx`, `ToolbarRow.browser.test.tsx`
- [x] T5: Contrast, hover, press, focus, high contrast, touch and right-to-left checks —
      `ToolbarRow.browser.test.tsx`, `src/components/touch.browser.test.tsx`,
      `forced-colors.browser.test.tsx`, `test/hover.test.ts`, `StackedLayout.browser.test.tsx` (only
      if a selector moved)
- [x] T6: Guidelines, stories, example checks, `DECISIONS.md`, `TASKS.md`, `AGENTS.md` Watch for —
      `docs/guidelines/data-table.md`, `stories/components/data-table.stories.tsx`,
      `docs/guidelines/inputs.md`, `docs/guidelines/button.md`, `test/catalog/example.check.ts`,
      `examples/basic` if its wording passes `clear`
