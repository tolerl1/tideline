# The capsule pager, clear of the bottom navigation and toasts

Status: in review

## Goal

On phones, the data table's capsule pager floats 12px above the foot of the screen, where `BottomNav` covers
it until people reach the end of the list. A toast covers it too, with or without the bar. People should
always be able to see and press Previous, Next and the toast's action.

## Acceptance criteria

- AC-1.1: Given a table that scrolls with the page and a `BottomNav` on show, when the rows run past the
  screen, then the capsule floats 12px above the bar's top edge, a phone's safe area included, and a press on
  Previous or Next lands on it, from the first paint on. At the end it rests below the last row, as today. Test: `src/components/floating.browser.test.tsx` › the capsule and the navigation bar › floats 12px above the bar, …; › is there from the first paint; › clears a phone's safe area too (Chromium)
- AC-1.2: Given a table inside its own scrolling box that ends above the bar, then the capsule floats 12px
  above that box's foot, with no extra gap. Given a box that runs behind the bar, then it floats 12px above
  the bar. Test: › keeps 12px above its own scrolling box's foot …; › keeps 12px above the bar while its box runs behind it, …
- AC-1.3: Given no `BottomNav`, or one hidden because the screen is wider than 760px, then the capsule floats
  12px above the foot, as today. It follows when the bar comes, goes or changes height. Test: › follows the bar as it comes, grows, hides on a wide screen and goes; `StackedLayout.browser.test.tsx` › the capsule sticks to the foot …
- AC-1.4: Given a capsule on the screen and a toast that shows, with or without an action, on one line or
  several, then they're at least 8px apart, at the top of the list, in the middle and at its end, with and
  without the bar. The capsule doesn't move: a toast that would come closer than 8px in its usual place sits
  8px above it (option A, D-456). Test: › a toast and the capsule › are 8px apart or more wherever the toast shows: … (with and without the bar)
- AC-1.5: Given a toast on show, when people scroll, or a capsule comes back after a reload or appears, then
  the toast moves only up, and only when the capsule would touch it (come closer than 8px); it doesn't come
  back down until it closes. It never moves while a finger or the mouse is on it: if the capsule touches it
  during a press, it moves after the press ends, and the press still does what it was on. It moves at once,
  without animation, and keeps its focus and its countdown. With no capsule near, it's in its usual place, an
  app's own `--tl-toast-offset` included. Test: › only ever moves up while people scroll, …; › moves up when the capsule comes back after a reload, …; › keeps its place when another message replaces its own; › keeps its focus and its countdown …; › stays in its usual place with no capsule near, …; › stays put with no room left above; › a toast under a finger or the mouse
- AC-1.6: AC-1.1 to AC-1.5 hold in Chromium, WebKit and the emulated
  iPhone. Importing the package, or drawing it
  on a server, still touches no `document` or `window` (D-454). Test: `pnpm test`, `pnpm test:webkit`, `pnpm test:iphone` (the mouse, held-finger and safe-area tests need Chromium); `test/package.test.ts` › imports on a server, …; › draws a table's capsule, … on a server
- AC-1.7: The data table, bottom navigation and toast guidelines say what each does. Test: `guidelines.test.ts` › document the toast's offset, countdown and action; the rest in review

## The toast: options

Two floating things can't both keep their usual place, so one gives way.

- **A. The toast sits above the capsule** (chosen): Previous and Next never move under a thumb. Cost: the
  toast sits higher, over one more row, and near the list's end it can move while people scroll, its action
  with it.
- **B. The capsule moves up above the toast**, then back when the toast goes: the toast stays where it always is.
  Cost: Next jumps just as a toast shows or goes, so a press can land on the toast's action or on a row.
- **C. The toast shows at the top of the screen** while a capsule is there: they're rarely near each other. Cost:
  messages show in a different place on that screen, over its heading, and far from the thumb that presses Undo.

A fixed higher place for toasts, as `BottomNav` gives them, can't do it: at the end of a list the capsule rests
120 to 170px up in the example app, right where that toast would be.

## Approach

CSS can't tell which box a sticky element sticks to, so the capsule measures it: the nearest scrolling box's
foot, or the window's, against the bar's top edge. If the bar covers part of it, the capsule's 12px starts from
the bar. It measures before the first paint, then on scroll, on resize and when the bar's size changes. Each capsule
tells the toast when it comes and goes, through a small internal module, and the toast compares places then, when
it shows, and on scroll and resize. Without a capsule none of this runs.
Alternative: a fixed extra gap whenever a `BottomNav` is on the page, as toasts have; it lost because a table
in its own box would get the gap too.

## Out of scope

- An app's own bar at the foot of the screen that isn't `BottomNav`.
- The pager row, endless scroll and the wide pager, which don't float.
- A row that takes keyboard focus under the capsule or the bar: T3 adds it to `TASKS.md`.

## Decisions

- D-455 The capsule floats 12px above `BottomNav` when the bar covers the foot it sticks to, and 12px above
  that foot otherwise, so a table in its own box gets no extra gap. Amends D-390. (user)
- D-456 A toast and a capsule keep clear of each other by the toast sitting 8px above the capsule. (user)
- D-457 The capsule measures the bar rather than using a fixed height, so labels, text size and safe areas
  can change it. (agent's call)
- D-458 Once it shows, a toast only moves up, only when a capsule would touch it, never with a finger or the
  mouse on it, and comes back down only by closing. (user)
- D-459 A new message in an open toast keeps its place, since the toast hasn't closed. With no room left above,
  as when people scroll far past the table, the toast stays put and the capsule passes behind it. (agent's
  call)

## Tasks

- [x] T1: The capsule's place — `src/components/data-table/Pager.tsx`, `data-table.css`,
      `StackedLayout.browser.test.tsx`
- [x] T2: The toast's place — the shared module, `src/components/floating.ts`, `src/components/toast/Toast.tsx`, `keep-clear.ts`, `Toast.browser.test.tsx`
- [x] T3: Guidelines, `TASKS.md`, `table-phone-fixes.md` marked done —
      `docs/guidelines/{data-table,bottom-nav,toast}.md`
