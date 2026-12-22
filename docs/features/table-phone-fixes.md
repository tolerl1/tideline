# Table fixes for phones and high contrast

Status: in review

## Goal

Three small faults. After a tap on an iPhone, a table row keeps a focus ring once a sheet closes, which
looks like a selection. The phone toolbar row ends 8px short of the list. And in high-contrast mode, a
pressed danger action in the wide selection bar has its text on the wrong background.

## Acceptance criteria

- AC-1: Given a stacked table used by tap or mouse, when the details sheet closes, or Edit (or another
  sheet) opened from it closes, then focus is on the row, with no focus ring. Test: `src/components/focus-ring.browser.test.tsx` › focus moves to a row, once … closes; › a row's ring itself
- AC-2: Given the same steps with the keyboard (Enter to open, Escape or Enter to close), or a sheet
  opened by a tap and closed with Escape, then focus is on the row, with its ring. Test: the same, after the keyboard; › a row's ring itself › isn't drawn after taps, and is after Escape …
- AC-3: Every other place tideline moves focus after a tap shows no ring, and shows one after the same
  steps with keys:
  - a `Sheet` closes: its opener, by Close or Cancel, the backdrop, or the app
  - a `Menu`: its first item as it opens, and its button after a choice
  - a `Popover` closes: its button
  - a `Toast`'s action: the control focus came from
  - the table: the filter sheet's button, and its row after Back; the bar's checkbox after Select, and
    Select after ✕; Actions after a sheet it opened closes; the next chip after one is removed; a row held
    to select it
  - a confirmation opens: Cancel

  Test: `src/components/focus-ring.browser.test.tsx` › focus moves to …; › a toast's action; › a tap on the backdrop …; › isn't drawn on a row held to select it; › a row's ⋯ menu that closes for a load …

- AC-4: Given a text field that gets focus, then it always has its ring, as browsers do. Given a browser
  without `focusVisible` (Safari before 18.4), then focus still goes to the same place, with the
  browser's own choice of ring. Test: › a text field keeps its ring after a tap; › focus still goes back in a browser that doesn't know focusVisible
- AC-5: AC-1 to AC-3 hold whether or not the browser gives a tapped button focus (Safari doesn't), in
  Chromium, WebKit and the emulated iPhone. Test: each case after a tap, after a tap that doesn't focus the button, and after the keyboard; `pnpm test`, `pnpm test:webkit`, `pnpm test:iphone`
- AC-6: Given a stacked table, then the toolbar row (search and Select; the filter button alone; select
  mode's bar, with and without rows selected) starts and ends exactly where the list does, in
  left-to-right and right-to-left text. A wide table without its View menu lines up too, and one with
  it is laid out as before. The test compares the left and right edges of the row's first and last parts
  with the list's. Test: `StackedLayout.browser.test.tsx` › the toolbar row, ltr and rtl. With the filter button alone the row is as wide as the list, and the button starts it: nothing there fills the row
- AC-7: Given high-contrast mode, when a danger action in the wide selection bar is pressed, then it's
  `HighlightText` on `Highlight`, by the same rule as the details sheet's danger rows. A paused action there,
  and Select while it's off, stay `ButtonText` on `ButtonFace`, by the same rule as its paused rows. Test: `forced-colors.browser.test.tsx` › the wide selection bar's actions show a press, …; › a phone table's Select shows no press while it's off
- AC-8: Given Node without a DOM, when the built package is imported, then it loads and every export is there:
  nothing touches `document` or `window` until a component is used in a browser. Test: `test/package.test.ts` › imports on a server, without touching a page

## Approach

Safari marks focus as "from the keyboard" when the browser gives it back by itself (a dialog closing, a
menu hiding), and, because it doesn't focus tapped buttons, often when a script moves it too. Reproduced in
WebKit with the built example. One small internal helper remembers whether the last input was a pointer or
a key, and every focus tideline moves goes through it: after a pointer it asks the browser for no ring
(`focus({ focusVisible: false })`), after a key it leaves the browser to decide. `Sheet` lets go of its
opener's focus before it opens, so the browser has nothing to give back, and returns it through the helper;
`Menu` and `Popover` move focus before they hide. Alternative: hiding rings with CSS after a tap; it lost
because every component draws its own ring, and one missed rule would hide it from keyboard users.
The toolbar keeps room for the View menu even without one: the room moves to the menu itself.

## Out of scope

- Safari 17 to 18.3, which tideline supports but which doesn't know `focusVisible`: it may still show the ring,
  as today.
- Enter on an on-screen keyboard counts as a key, so a sheet it closes leaves a ring. A page can't tell it from
  a real keyboard, whose users need the ring.
- `Tooltip`, which already tracks taps for itself.
- Focus moved by an app's own code.

## Decisions

- D-451 After a tap or click, focus tideline moves shows no ring; after a key it does. (user)
- D-452 This covers every component's focus moves, not only those that give it back, through one internal
  helper; a test keeps bare `.focus()` calls out of the components. Arrow keys go
  through it too, and keep their ring. (agent's call)
- D-453 The high-contrast fix covers paused bar actions and Select while off, which have the same fault.
  (agent's call)
- D-454 The helper touches `document` and `window` only once a component is used in a browser, never on
  import, so a server can import tideline; a test imports the built package in Node. (user)

## Tasks

- [x] T1: The helper, `Sheet`, `Menu`, `Popover`, `Toast`, `Tabs`, with tests — `src/components/focus.ts`,
      `src/components/{sheet,menu,popover,toast,tabs}/`, `src/components/focus-ring.browser.test.tsx`, `test/focus.test.ts`,
      `test/package.test.ts`
- [x] T2: The table's own focus moves, with tests — `DataTable.tsx`, `StackedRows.tsx`, `SelectModeBar.tsx`,
      `SelectionBar.tsx`, `FilterSheet.tsx`, `FilterChips.tsx`, `Pager.tsx`
- [x] T3: The toolbar's edges — `data-table.css`, `StackedLayout.browser.test.tsx`
- [x] T4: The high-contrast press — `data-table.css`, `src/components/forced-colors.browser.test.tsx`
- [x] T5: Guidelines, `AGENTS.md` "Watch for", `TASKS.md` (its toolbar and high-contrast entries leave the Later
      list, D-432), `docs/features/select-bar-actions.md` marked done —
      `docs/guidelines/{sheet,data-table}.md`
