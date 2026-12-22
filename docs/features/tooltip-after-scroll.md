# The table's tooltip after a scroll, and two fixes in the example

Status: in review

## Goal

A scroll event that comes just after the mouse settles on cut-off text cancels its tooltip until the mouse
leaves and comes back. In the example app, the capsule pager jumps up 43px at the end of the Tasks page, and a
page's title gets a focus ring after the navigation opens it. One `fix(components):` PR.

## Acceptance criteria

The capsule in the example, and when to use it:

- AC-1.1: Given the example's Tasks page on a phone with "By page", when people scroll from the top to the
  middle and the end, then the capsule stays in the same place, 12px above `BottomNav`, and at the end it's 12px
  below the card and covers no row. This holds with a phone's safe area and with text at 200%. Test: `example.check.ts` › keeps the capsule in one place to the end of the list (safe area in Chromium only)
- AC-1.2: Given Overview, Settings, or a wide screen, then the page keeps its space at the foot. Test: `example.check.ts` › keeps the other pages' space at the foot, …
- AC-1.3: The data table guideline says how much space to leave under the table so the capsule doesn't move, and
  when to use each phone footer: the capsule when the table is the page's main content and the last thing on it,
  the pager row when it shares the page or has something below it. The `footer` prop's description says when to
  use each too. Test: `guidelines.test.ts` › the data table guideline; `docgen.test.ts` › the `footer` prop's description

The page title in the example:

- AC-2.1: Given the example, when a page is opened from the navigation by tap, click or Enter, then focus is on
  its `h1` and it shows no ring, on Overview, Tasks and Settings, narrow and wide. Test: `example.check.ts` › focuses the page's title without a ring after a tap, click or key
- AC-2.2: `docs/guidelines/nav.md`, "Move focus to the new page", says the title needs `tabindex="-1"` and
  shows no ring, why, and gives the CSS. Test: `guidelines.test.ts` › the navigation guideline › explains groups, … and focus

The tooltip:

- AC-3.1: Given the mouse resting on cut-off text, when a scroll or resize event comes before or after the
  tooltip shows, then any open tooltip hides at once, and half a second after the last such event it shows for the
  cut-off text now under the mouse, with no need to move. The one exception stays: a row's own scroll as it
  takes keyboard focus moves its tooltip along. Test: `DataTable.browser.test.tsx` › long text › still shows when a late scroll or resize event comes …; › after a scroll, shows for the text now under a still mouse, …; › shows the first cut-off cell when a row gets keyboard focus, …
- AC-3.2: Given the mouse has left the table, or what's now under it isn't cut-off text (or is covered, as by a
  dialog), then none comes back. Nor does one after a tap, after Escape or once keyboard focus has moved to a
  row, until the mouse moves again. Test: › stays away after a scroll once the mouse has left, …; › stays away after Escape …; › leaves a resting mouse's text alone once a key …; › stays away once a tap has taken over …; › stays away after Escape when the rows scroll away …
- AC-3.3: "hides when the table's box scrolls or the window resizes" is unchanged, off `COMPONENT_PROBLEMS`, and
  passes in the late run. Test: `pnpm test:late`

All:

- AC-4: These pass in Chromium, WebKit and the emulated iPhone (the example's checks: Chromium and WebKit, with a
  phone-sized touch page). Test: `pnpm check`, `pnpm test:webkit`, `pnpm test:iphone`,
  `pnpm test:catalog:webkit`

## Approach

The capsule and the card stay as they are. At rest the capsule is the last thing in the table, so it needn't move
when the space under the table is exactly what it floats above: the bar's height plus 12px, 77px and the safe
area. The example sets that on its Tasks page, on phones, in units that grow with the text, as the bar and the 12px
do. The tooltip's `scroll` and `resize` handler hides, then restarts the half-second wait and looks at what's under
the mouse's last place. Alternative: telling a late event from a real scroll by comparing positions; it lost
because a real scroll should bring the tooltip back too.

## Out of scope

- The capsule inside the card, as in the mockup (D-468).
- A row with keyboard focus under the capsule or the bar (stays in `TASKS.md`).
- WebKit's very late focus scroll, which hides a keyboard tooltip (stays in `TASKS.md`).

## Decisions

- D-468 At the end of the list the capsule rests outside the card, below it, on purpose, unlike the mockup.
  Confirms D-390. (user, after trying it inside)
- D-469 The example's Tasks page leaves the bar's height plus 12px under the table on phones, so the capsule never
  moves. (user)
- D-470 The capsule is for a table that's the page's main content and the last thing on it; the pager row is for
  one that shares the page or has something below it. (user)
- D-471 A page title that takes focus from the navigation shows no ring, after a tap or a key, as a sheet's title.
  (user)
- D-472 After a scroll or resize the tooltip comes back once the mouse has rested its usual half second. (user)
  Escape, a tap and keyboard focus on a row stop that until the mouse moves. (agent's call)

## Tasks

- [x] T1: The tooltip — `src/components/data-table/DataTable.tsx`, `DataTable.browser.test.tsx`,
      `test/late-setup.ts`
- [x] T2: The example's space and titles — `examples/basic/src/App.tsx`, `styles.css`,
      `test/catalog/example.check.ts`
- [x] T3: Guidelines and the prop's description — `docs/guidelines/data-table.md`, `nav.md`, `DataTable.tsx`,
      `test/guidelines.test.ts`
- [x] T4: `TASKS.md`, `steady-waits.md` marked done
