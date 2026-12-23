# Toolbar and list row layout

Status: in review

## Goal

Two small layout faults, found when agents built apps from the package. A DataTable's View button is shorter than the
search field beside it and sits 4px too high, and a ListRow's detail can break in the middle, such as "Wed," and
"Dec 23". One PR, `fix(components)`, so it releases a patch.

## Acceptance criteria

- AC-1 (same height): Given a table wider than 600px, then the search field, the selection bar and View are each 44px
  tall, and all that share a line have the same top. This holds at both densities, with and without a search field,
  with and without selected rows, with a mouse and on a touch screen. Only a bar whose own buttons wrap is taller;
  View then stays level with its top. Test: `ToolbarRow.browser.test.tsx`: "is 44px tall and level throughout" and "keeps View at the top of a bar whose own buttons wrap".
- AC-2 (a bar on its own line): Given a bar that wraps below the search field, then View stays level with the search
  field, and the bar is 44px tall unless its own buttons wrap. Test: `ToolbarRow.browser.test.tsx`: "keeps View level with search when the bar takes its own line".
- AC-3 (tap areas): Given a touch screen or a window 760px wide or narrower, then each button in the selection bar can
  still be tapped over a height of at least 44px, and no two buttons' areas overlap, also when they wrap. Test: `ToolbarRow.browser.test.tsx`: "gives each button in the bar a 44px tap area".
- AC-4 (phones): Given the stacked layout (a table 600px wide or narrower), then the toolbar's row, Select and select
  mode's bar keep the size and place they have today. Test: `ToolbarRow.browser.test.tsx`: "leaves the phone's row as it was".
- AC-5 (detail whole): Given a ListRow whose title and `meta` don't fit on one line together, then `meta` starts a line
  of its own, whole, at the row's start edge. It wraps only if it's too long for a line by itself, and never runs out
  of the row. The trailing value stays level with the title's first line. Test: `List.browser.test.tsx`: "takes its own line whole when it doesn't fit beside the title" and "wraps inside the row when it's too long for a line by itself".
- AC-6 (rows that fit): Given a ListRow whose title and `meta` fit on one line, then every part has the same place and
  size as today, within 0.1px. One exception: where the text runs the other way from the page, the title now comes
  first from the page's start edge: English on a right-to-left page (chosen by the user), and Hebrew or Arabic on a
  left-to-right page (the same rule, mirrored). Test: `List.browser.test.tsx`: "changes nothing in a row where both fit" and "comes after the title when the words run the other way from the page".
- AC-7 (linked titles): Given a touch screen or a window 760px wide or narrower and a title that's a link, then its tap
  area is at least 44px tall, also with `meta` on the line below, and while the link is pressed, `meta` reads
  at 4.5:1 or more in both palettes and modes, on a card and on the page, and still shows in high-contrast mode.
  Test: `List.browser.test.tsx`: "leaves a linked title above it a 44px tap area", "keeps the detail below a pressed link at 4.5:1" and "shows the detail below a pressed link" (Chromium only).
- AC-8 (everywhere): AC-1 to AC-7 are tested in Chromium, WebKit and the emulated iPhone, in left-to-right and
  right-to-left text. Desktop WebKit can't emulate touch, so the touch cases run in the other two.

## Approach

CSS only. In `data-table.css`, View gets a 44px height, and the bar's padding grows so that it's 44px tall around its
28px buttons. On touch screens and at 760px and narrower, the bar's buttons look 36px tall and an invisible
`::after` makes the tap area 44px, with an 8px gap between wrapped lines. In `list.css`, a title with a `meta` after it
and the `meta` become `inline-block`, so each moves to a new line whole; the title's `vertical-align: top` keeps the
trailing value level with its first line. The link sits above a `meta` on the next line, so taps
reach it; while it's pressed, `meta` shows over its fill in
`--foreground` and lets the touch through. Making the search field 36px lost: fields are 44px at every width (D-051). A
flex row for title and `meta` lost: it drops the space between them, whose width depends on the font. Keeping `meta`
inline with `white-space: nowrap` lost: a long one would run out of the card.

A trial of this passed the measurements in all three engines before the plan was shown.

## Out of scope

- The DataTable date filter and date sort order, also in `TASKS.md`.
- The size of buttons outside the table's toolbar, and the look of the bar's buttons with a mouse.
- The stacked layout's select-mode bar (50px).

## Decisions

- D-511 The table's toolbar is 44px tall throughout: View and the selection bar match the search field, with or without
  one, unless the bar's own buttons wrap. (user; agent's call: 44px, not 36px, because of D-051)
- D-512 On touch screens, and in windows 760px wide or narrower, the selection bar's buttons look 36px tall and keep a 44px tap area, so the bar is 44px too. This
  also changes phones turned sideways, where the table is wider than 600px. Amends D-042 for these buttons. (user; narrow windows with a mouse: agent's call)
- D-513 A ListRow's `meta` takes its own line, whole, when it doesn't fit beside the title, also after a title that wraps.
  Text that runs the other way from the page now shows the title first in every row with a `meta`, whether or not it
  fits. (user for English on a right-to-left page; the mirrored case: agent's call, approved with the plan)
- D-514 On phones and touch screens, a linked title with a `meta` after it draws its focus ring around the title's text, not
  around the whole tap area, which would cross a `meta` on the next line. (agent's call)

## Tasks

- [x] T1: The toolbar — `src/components/data-table/data-table.css`, `ToolbarRow.browser.test.tsx` (new),
      `DataTable.browser.test.tsx`. Two existing tests change on purpose: they measured the bar's buttons as 44px
      boxes, and now their tap areas are measured (`touch.browser.test.tsx` too)
- [x] T2: List rows — `src/components/list/list.css`, `List.browser.test.tsx`, `docs/guidelines/list.md` (rule 4 says
      `meta` breaks in the middle), and the bar's exception to 44px-tall buttons in `docs/guidelines/button.md`
- [x] T3: Tick both in `TASKS.md`; mark `docs/features/agent-guide.md` done; look at Storybook and the example at phone
      and desktop widths, light and dark, and in high-contrast mode
