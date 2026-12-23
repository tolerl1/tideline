# Safe areas in the components

Status: in review

## Goal

On a phone or tablet whose page asks for the full screen, six parts put something under the status bar, the
camera area or the home indicator. Each now stays clear. Without safe areas nothing looks different. One
`fix(components):` PR, which asks for a patch release.

## Acceptance criteria

Each with safe areas set in Chromium, in left-to-right and right-to-left text. Those pretend areas work without
`viewport-fit=cover`, so these tests don't show that a page asks for the full screen.

- AC-1: Given a Sheet or PickerSheet at the foot of a phone (390×844: top 59, bottom 34), then its panel
  ends at the safe area or 12px from the screen's foot, whichever is higher, so its last buttons are clear.
  One taller than the screen starts below the status bar and scrolls inside. On wider screens (844×390:
  sides 59, bottom 21; 1024×768: top 32, bottom 20) the centred panel is clear too. Test:
  `src/components/safe-areas.browser.test.tsx` › a sheet and the safe areas › …
- AC-2: Given a Sheet at the end edge, 601px and wider, then its title, ×, fields and buttons are clear of
  the camera area, status bar and home indicator, the ×'s own box included. Its fields keep the width they
  have today, unless the drawer reaches 90% of the screen. Test:
  `src/components/safe-areas.browser.test.tsx` › a sheet at the end edge and the safe areas › …
- AC-3: Given a capsule pager with no `BottomNav`, or a hidden one (761px and wider), then it floats 12px
  above the safe area at the window's foot, and moves to the right place when the screen turns. In a
  scrolling box of its own, it goes up only by as much of the safe area as covers that box's foot. Above a
  visible `BottomNav` it's still 12px, with nothing added. A toast still sits 8px above it (D-455 to D-459).
  Test: `src/components/floating.browser.test.tsx` › floats 12px above the safe area with …; › keeps its
  place as the screen turns …; › in its own box, …; › clears a phone's safe area too
- AC-4: Given a Menu or Popover, wherever its button is, then it opens inside the safe areas, on whichever
  side, and scrolls if it's too tall. That holds for a button partly or wholly in a safe area; the list or
  panel covers a button only where that button is itself in a safe area. In browsers that can't attach it to
  its button, it's clear of them along the foot of the screen. Test:
  `src/components/safe-areas.browser.test.tsx` › a Menu and the safe areas › …; › a Popover and the safe
  areas › …
- AC-5: Given a Sidebar on a scrolled page, then it sticks 20px below the status bar, and a long one ends
  20px above the home indicator's space. Test: `src/components/safe-areas.browser.test.tsx` › the navigation
  and the safe areas › a long Sidebar sticks 20px inside them …
- AC-6: Given BottomNav's More sheet on a zoomed phone's side (693×320: sides 47, bottom 21), then its
  title, Close and links are clear, measured in its own test since the example has no More. Test:
  `src/components/safe-areas.browser.test.tsx` › the navigation and the safe areas › the More sheet's title,
  …
- AC-7: Given no safe areas, then every part is where it is today. The existing tests pass, changed only
  where they recorded the faults (`sheetsOut` and D-481's comment). Each part, opened, looks the same pixel
  for pixel before and after, at phone and desktop widths and in both text directions, and menus and
  popovers open in the same places all over the screen, in Chromium and WebKit (compared once for this PR,
  not kept as a test). Test: the existing suites, and the comparison in the PR
- AC-8: Given the example, then no sheet is outside the safe areas on any of its four screens, and the test
  that reads its viewport tag still passes. The six items in `TASKS.md` are ticked, and the guidelines say
  what each part now does. Test: `test/catalog/example.check.ts` › safe areas › are kept by every sheet on
  …; `test/example.test.ts` › asks for the full screen, …

## Approach

Almost all of it is CSS: the larger of today's inset or padding and `env(safe-area-inset-*)`, or the two added up
where today's gap must stay. `env()` has only left and right, so start and end swap by `:dir(rtl)`. Menu and Popover
place themselves by their button's edges (`anchor()`) instead of by an area beside it, since only that can hold them
at a safe area's edge when the button is past it, and they name each fallback, since a browser's flip would swap the
top and bottom safe areas. A trial of 2,352 places moved none without safe areas, in Chromium and in WebKit, and in
Chromium kept all inside with them. `CapsuleDock` works out how much of the safe area covers the box the capsule
sticks to. Alternative: keep today's areas with bigger margins; it lost because a menu whose button is partly in a
safe area still opened there.

## Out of scope

- Tooltip, and the table's full-text tooltip: they keep 8px from the screen's edge, not from the safe areas. Tooltip
  never shows on touch; the full text also shows on a tap in a wide table whose rows don't open. Added to `TASKS.md`.
- Keeping an open menu out of a safe area while the page scrolls under it: it follows its button, as today.
- New props, tokens or public CSS variables.
- A check on a real iPhone or iPad: only the owner can.

## Decisions

- D-482 The six parts keep clear of the safe areas by themselves; an app only sets `viewport-fit=cover`.
  Without safe areas nothing changes. (user)
- D-483 A sheet at a phone's foot takes the larger of 12px and the safe area, not both, so it doesn't float
  too high. (agent's call)
- D-484 A drawer at the end edge gets wider by the safe area beside it, so its fields don't get narrower.
  (agent's call)
- D-485 The capsule and Sidebar add the safe area to their gap, as asked for the capsule and as the
  example's page does at the top. Replaces D-481. (agent's call)
- D-486 The example's `sheetsOut` list goes once it's empty: every sheet must be clear. Ends D-480. (agent's
  call)

## Tasks

- [x] T1: Sheet, PickerSheet, the end edge and the More sheet — `src/components/sheet/sheet.css`,
      `src/components/nav/nav.css`, `src/components/safe-areas.browser.test.tsx`
- [x] T2: Sidebar — `src/components/nav/nav.css` and the same tests
- [x] T3: Menu and Popover — `menu.css`, `popover.css` and the same tests
- [x] T4: The capsule — `CapsuleDock.tsx`, `data-table.css`, `src/components/floating.browser.test.tsx`
- [x] T5: The example's check, guidelines, `TASKS.md`; `example-safe-areas.md` marked done
