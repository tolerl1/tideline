# Select mode's Actions button

Status: in review

## Goal

In select mode's bar, Actions sits cramped beside the count, and shows even when there's nothing to act
on. It should sit at the end, and only while rows are selected.

## Acceptance criteria

- AC-3.1: Given select mode with at least one row selected, then the bar holds, in order: the checkbox,
  "N selected", Actions ▾ as a ghost button (no border, no fill at rest) at the end right before ✕, and
  ✕. In right-to-left text it mirrors. Test: `StackedLayout.browser.test.tsx` › select mode › bar › holds the checkbox, the count, Actions and ✕, …; › with rows selected, puts a borderless Actions at the end, … (ltr, rtl)
- AC-3.2: Given nothing selected, then the bar is the checkbox, "Select all" and ✕ only; Actions isn't in
  the page or the arrow-key order. Ticking a row brings it, unticking the last takes it away, and focus
  stays where it was. Test: › bar › with nothing selected, is only the checkbox, Select all and ✕
- AC-3.3: Given rows selected in No results or during a reload, then Actions is visible, `aria-disabled`,
  faded, with no hover or pressed look, and opens nothing. Test: › actions menu › stays but is off during a reload, …; › is off in No results, …
- AC-3.4: Given a count that leaves no room, then Actions is ⋯, still named "Actions", at the same place,
  and goes back with room. A first tick in a crowded bar shows ⋯ at once, never ▾ first. Test: › crowded bar › turns Actions into ⋯, …; › shows ⋯ from the first tick when crowded, never ▾ first
- AC-3.5: The arrow keys, Home and End go checkbox, Actions (while shown), ✕, and the bar is one Tab stop.
  The checkbox or ✕, when used last, keeps the Tab stop as Actions comes and goes. If Actions was used
  last and goes, the checkbox gets the Tab stop, and focus too if Actions or its menu had it (the menu
  closes). Test: › bar › is one Tab stop, …; › keeps its Tab stop on the control used last …; › gives focus to the checkbox when Actions goes …
- AC-3.6: Actions has a 44px tap area at 760px and narrower and on coarse pointers, hover only in
  `@media (hover: hover)`, pressed and open looks, a 3:1 focus ring on the bar's tint, text at 4.5:1 in
  each state in both palettes and modes, and its edge and press in high-contrast mode. Test: `touch.browser.test.tsx` › Select, the select-mode bar and its rows have 44px tap areas; › data table select mode; `forced-colors.browser.test.tsx` › select mode's Actions shows an edge and a press, …; `test/hover.test.ts`; `StackedLayout.browser.test.tsx` › select mode reads at 4.5:1 …
- AC-3.7: The data table guideline says when Actions shows and when it's off. Test: `guidelines.test.ts` › explains the phone's filter button, sheet and chips

## Approach

`SelectModeBar.tsx` draws Actions only when rows are selected, with Button's ghost variant, pushed to the
end with ✕. The unseen copy that measures the bar's width follows it. The bar remembers its Tab stop by
control, not by number, since the numbers shift when Actions comes and goes. Alternative: keep it drawn
but hidden, so nothing shifts; it lost because an unseen control would still need taking out of the
arrow keys and the screen reader's list.

## Out of scope

- The wide layout's selection bar, and which actions show.

## Decisions

- D-449 Actions is a ghost button at the bar's end, shown only while rows are selected; paused, it stays
  visible but off. Amends D-406. (user)
- D-450 If Actions goes while it has focus, the bar's checkbox takes it. (agent's call)

## Tasks

- [x] T1: The button, when it shows, the Tab stop — `SelectModeBar.tsx`, `DataTable.tsx`,
      `data-table.css`, `StackedLayout.browser.test.tsx`
- [x] T2: Touch and high contrast — `touch.browser.test.tsx`, `forced-colors.browser.test.tsx`
- [x] T3: Guideline — `docs/guidelines/data-table.md`

Tests that change on purpose: the bar's order and arrow keys start with a row selected; "is off with
nothing selected" becomes "isn't there with nothing selected".
