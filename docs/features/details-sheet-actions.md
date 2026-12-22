# The details sheet's actions as a list

Status: in review

## Goal

With three or more buttons, the details sheet's foot wraps unevenly. People should see a tidy list of
what they can do with the row, and a Close that's always in reach.

## Acceptance criteria

- AC-2.1: Given a row that opens and has row actions, when its details sheet opens, then the actions are
  full-width rows, one per line, with no lines between them: Open first, then `rowActions` in the app's
  order, each with its icon at the start, then its label. Test: `StackedLayout.browser.test.tsx` › the details sheet's actions › are full-width rows, Open first, …
- AC-2.2: Given only some actions have icons, then every label starts at the same x, Open's included, in
  left-to-right and right-to-left text, with icons of different widths too. With no icons at all, labels
  start where the detail labels do. Test: › the details sheet's actions › line their labels up in …; › start their labels where the fields' do when none has an icon
- AC-2.3: Given `tone: "danger"`, then the row's icon and label are `--danger`, at 4.5:1 at rest, on
  hover and pressed, in both palettes and modes. Test: `StackedLayout.browser.test.tsx` › looks in … › focus rings and contrast
- AC-2.4: The fields have no lines between them. One 1px `--border` line separates the details from the
  actions; with neither Open nor `rowActions` there's no line and no list. Test: › the details sheet's actions › have one line above them, …
- AC-2.5: Close is an `outline` button as wide as the sheet's content, at the bottom. With content taller
  than the screen it stays wholly in view, at the top and the end of the scroll, and a control that
  gets keyboard focus isn't hidden behind it. The keyboard alone can scroll to every field, with no
  actions too. Test: › the details sheet's Close › stays in view at …; › never covers the control that gets keyboard focus; › leaves the fields to the keyboard's scrolling, …
- AC-2.6: Behavior is unchanged: Open is a link with `rowHref` (drawn by `renderLink`), and the sheet
  stays open on a modified click (D-433); an action runs after the sheet closes, with focus on the row
  (D-377); Open and the actions pause during a reload while Close works (D-311). Paused rows are faded,
  with no hover or pressed look. Test: `StackedLayout.browser.test.tsx` › the details sheet › Open is a link with rowHref …; › stays open when Open is clicked with …; › runs a row action after closing …; › pauses an open sheet's buttons during a load …
- AC-2.7: Each action and Close is at least 44px tall at 760px and narrower and on coarse pointers, has a
  hover look only in `@media (hover: hover)`, a pressed look, a visible focus ring, and shows its edge
  and press in high-contrast mode. A long label wraps; nothing spills at 320px. The list and Close also
  hold when the sheet is centred (a narrow table in a wide window). Test: `touch.browser.test.tsx` › data table details sheet; › stacked rows and the details sheet have 44px tap areas; `forced-colors.browser.test.tsx` › a details sheet's actions show an edge and a press, …; `test/hover.test.ts`; `StackedLayout.browser.test.tsx` › the details sheet's actions › wrap a long label, …; › are full-width rows … centred
- AC-2.8: The data table guideline describes the list and Close. Test: `guidelines.test.ts` › explains the phone's filter button, sheet and chips

## Approach

`DetailsSheet.tsx` moves Open and the actions from the sheet's foot into its content, as a list of
full-width ghost `Button`s; the foot keeps only Close. Ghost buttons bring the tap height, hover, press,
ring and high-contrast edge along. When any action has an icon, every row gets the same fixed-width
space for one, Open included. The panel still scrolls as a whole, with Close sticky at its foot.
Alternative: the filter sheet's layout, where only the middle scrolls; it lost because, with focus on the
title and no actions, Safari's arrow keys couldn't scroll the fields.

## Out of scope

- The wide layout's ⋯ menu, other sheets' buttons, and a new "open" icon.

## Decisions

- D-446 The details sheet lists Open and the row actions as full-width rows under one line, with no lines
  between fields or actions, and Close full width and always in view. Amends D-377. (user)
- D-447 Open looks like the other rows, without the accent fill, and has no icon. (agent's call)
- D-448 The title scrolls away with the content, as today; only Close stays. (agent's call)

## Tasks

- [x] T1: The list, the lines, Close — `DetailsSheet.tsx`, `data-table.css`,
      `StackedLayout.browser.test.tsx`
- [x] T2: Touch, high contrast, contrast — `touch.browser.test.tsx`, `forced-colors.browser.test.tsx`,
      `test/hover.test.ts` if needed
- [x] T3: Guideline — `docs/guidelines/data-table.md`
