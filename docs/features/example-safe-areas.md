# Safe areas in the example app

Status: in review

## Goal

Opened from an iPhone's Home Screen, the example's bottom bar puts its labels in the home indicator's space,
because the page doesn't ask for the full screen. It should, and then keep its own content clear of the status
bar and the camera area too. The layout `nav.md` tells apps to copy gets the same fix. One `docs:` PR:
no change under `src/` and no release.

## Acceptance criteria

- AC-1: Given the example's page, in its source and as built, then its viewport tag has
  `viewport-fit=cover`. Removing it fails a test. Test: `test/example.test.ts` › asks for the full screen,
  …; `test/catalog/example.check.ts` › is in examples/basic/dist, …
- AC-2: Given safe areas in portrait (390×844: top 59, bottom 34) and landscape with the bar (693×320: sides
  47, bottom 21), when Overview, Tasks and Settings are at their top, then their content starts below the
  top area and stays between the side areas, and nothing overflows sideways. Test:
  `test/catalog/example.check.ts` › safe areas › keep every section's content clear on …
- AC-3: Given landscape with the sidebar (844×390: sides 59, bottom 21) and a tablet (1024×768: top 32,
  bottom 20), then the sidebar's box at the top of the page and every section's content are clear of the
  safe areas, and at the page's end the content's foot is above the bottom one. Once the page scrolls, the
  sidebar's text is still clear of the status bar (its empty top edge isn't: D-481). Test: the same; › keep
  the sidebar clear on …
- AC-4: Given the two screens with the bar, then BottomNav's labels are inside the safe areas; the capsule
  is 12px above the bar at the top, middle and end of the list; and a toast is inside the safe areas, above
  the capsule. On the two sidebar screens a toast is inside them too. Test: `test/catalog/example.check.ts`
  › safe areas › keep the bar's labels, the capsule and a toast clear on …; › keep the sidebar clear on …
  (toast)
- AC-5: Given the same four screens, then a test opens every sheet the example has (project picker, New
  task, details, Edit, Delete, filters) and finds which ones put a control, title or text outside the safe
  areas. That list must match a known one, so a new fault fails it, and so does a fixed one until it's taken
  off. Each fault, with its amounts, is in `TASKS.md`, with those of the capsule without a bar, Menu,
  Popover, Sidebar and the More sheet. Test: `test/catalog/example.check.ts` › safe areas › are kept by
  every sheet but the ones known to be wrong on …
- AC-6: Given no safe areas, then the example's spacing is as before: 20px on top, 16px at the sides, 120px
  at the foot on phones (77px on Tasks) and 20px on wide screens. Test: `test/catalog/example.check.ts` ›
  leaves the usual space around each page without safe areas, narrow and wide
- AC-7: Given `nav.md`'s page layout, then it leaves the top, side and bottom safe areas, on narrow and wide
  screens, says why and that the page needs `viewport-fit=cover`, and the Sidebar story uses the same
  values. Test: `test/guidelines.test.ts` › has a layout that keeps the page clear of the safe areas, …

## Approach

The viewport tag gains `viewport-fit=cover`. `.example-app` adds `env(safe-area-inset-top)` to its top padding,
takes the larger of its side padding and the side area, and adds the bottom area on wide screens, where it had
none. `nav.md`'s sample and the Sidebar story do the same. The example check sets safe areas through Chromium's
DevTools, as it does for the capsule already; Chromium applies them whatever the viewport tag says, so AC-1 reads
the tag. Alternative: padding on `body`; it lost because the layout's padding already has the bottom area.

## Out of scope

- Any change under `src/`. What components get wrong goes in `TASKS.md` and the PR, with no workaround in the
  example.
- A strip behind the status bar. Where iOS draws the page under it, text that scrolls past shows behind the
  clock; at the top of the page nothing does.
- `apple-mobile-web-app-*` tags, a manifest or icons.
- A check on a real iPhone: only the owner can, once Pages has the change.

## Decisions

- D-476 The example keeps its own content clear of every safe area; component faults are only listed. (user)
- D-477 `nav.md`'s page layout and the Sidebar story get the same safe areas. (user)
- D-478 At the sides the larger of the padding and the safe area counts; at the top and foot they add up.
  (agent's call)
- D-479 Landscape is checked at 844px, with the sidebar, and at 693px, a zoomed iPhone's width, with
  BottomNav, since most iPhones are wider than 760px on their side. (agent's call)
- D-480 The sheets' check keeps a list of the ones known to be wrong, as the late run does (D-467), so this
  PR passes without a component fix and says so once one is fixed. (agent's call)
- D-481 The sidebar's sticking position stays Sidebar's own: once a tablet's page scrolls, up to 12px of its
  empty top edge is under a 32px status bar, and its text is clear. Listed in `TASKS.md`. (agent's call)

## Tasks

- [x] T1: Viewport tag, layout and their checks — `examples/basic/index.html`, `examples/basic/src/styles.css`,
      `test/example.test.ts`, `test/catalog/example.check.ts`
- [x] T2: Guideline and story — `docs/guidelines/nav.md`, `stories/components/sidebar.stories.tsx`,
      `test/guidelines.test.ts`
- [x] T3: Component faults — `TASKS.md`
- [x] T4: `tests-that-check.md` marked done
