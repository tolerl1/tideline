# Stat tile

Status: in review

## Goal

Pages often open with a few key figures: tasks done, storage used, unread messages. This adds
`StatTile` (a label, a large value, and an optional trend and note) and `StatRow`, which lays tiles
side by side and wraps them on narrow screens, so apps stop building these by hand.

## Acceptance criteria

"Empty" below means missing, or only spaces. `0` isn't empty.

- AC-1 (what it shows): Given a `label`, `value`, `trend` and `note`, a tile shows them in that order,
  top to bottom. A missing trend or empty note leaves no gap. A value of `0` shows as "0". `label` is
  required by the types.
  Test: `stat.browser.test.tsx` › what a tile shows › has the label, value, trend and note…; › leaves no gap…
- AC-2 (no value): Given an empty `value`, the tile shows `emptyText` in its place: "No data yet"
  unless set, in 14px `--muted-foreground`. A `note` still shows; a `trend` doesn't.
  Test: `stat.browser.test.tsx` › what a tile shows › says there's no data…
- AC-3 (meaning): The row is a `<dl>` (HTML's list of name and value pairs). Each tile has one `<dt>`
  (the label), then a `<dd>` each for the value or `emptyText`, the trend, and the note. Tiles add no
  headings or regions.
  Test: `stat.browser.test.tsx` › what a tile shows › has the label, value, trend and note…, as one description list
- AC-4 (look): `--card` fill, 1px `--border`, 14px corners and 18px padding, like `Card`. The label and
  note are 14px `--muted-foreground`. The value is 24px semibold `--foreground`. The trend is 14px
  medium weight. Value and trend digits have equal width.
  Test: `stat.browser.test.tsx` › what a tile shows › has Card's shape…
- AC-5 (trend): Given `trend={{ direction, value, tone }}`, the tile shows an arrow (`up`, `down`, or
  `flat`, which points sideways) and the value as given, such as "12%". `tone` is separate from
  direction, and any pair works: `positive` is `--positive`, `negative` is `--danger`, and `neutral`
  (the default) is `--muted-foreground`. An empty trend value shows no trend.
  Test: `stat.browser.test.tsx` › a trend › that's … and … turns the arrow…; › is neutral unless…; what a tile shows › leaves no gap…
- AC-6 (trend in words): Screen readers get exactly "Up 12%", "Down 12%" or "Flat 0%", and nothing for
  the arrow. `trend.directionLabel` replaces the word, for example in another language; an empty one
  falls back to the default.
  Test: `stat.browser.test.tsx` › a trend › says its direction in words…
- AC-7 (row): Tiles share the row's width equally, 12px apart, and tiles on the same line are equally
  tall. A tile is at least 9.375rem wide (150px at the default text size), unless the row itself is
  narrower. By the row's own width: four tiles show four across at 1000px, two at 358px (a 390px phone
  with margins) and one at 288px (a 320px phone); six show six across at 1000px; a single tile fills
  the row.
  Test: `stat.browser.test.tsx` › the row › lays … tiles out…; › grows the smallest tile…
- AC-8 (long text): In a 288px row, a very long label, value, trend value or note wraps inside its
  tile. Nothing overflows or is cut off, and the arrow stays on the same line as the start of the trend
  value.
  Test: `stat.browser.test.tsx` › the row › wraps long text inside its tile…
- AC-9 (contrast): In every palette and mode, the label, value, note, `emptyText` and the trend in all
  three tones reach 4.5:1 on the tile's own fill, with the row on `--background` and on `--card`. The
  arrow has the same color as its text. A section with its own `data-theme` uses its own colors.
  Test: `stat.browser.test.tsx` › colors (both); a trend › that's … and …
- AC-10 (high contrast): With `forced-colors: active`, every tile keeps its 1px outline, and the arrow
  and trend value stay visible in the system's text color.
  Test: `forced-colors.browser.test.tsx` › stat tiles keep their outline…
- AC-11 (package and catalog): `StatTile`, `StatRow` and their types are exported, and their CSS is in
  `components.css`. They have a catalog page with stories (every direction and tone included), both
  props tables and a guideline, and the README lists them. Examples are domain-neutral. The guideline
  says when to use a stat tile, a `Meter`, a `ListRow` or a `Card`; that direction and tone are
  separate ("Errors" going up is `negative`); that the label or note must make clear whether a change
  is good or bad; and that a trend value has no plus or minus sign, or "-12%" would be read as "Down
  -12%".
  Test: `test/package.test.ts`; `test/catalog.test.ts`; `test/docgen.test.ts`; `test/guidelines.test.ts`

## Approach

`StatRow` is the `<dl>`, and each `StatTile` is a `<div>` inside it, so a tile always goes in a row.
The row is a CSS grid that follows the space it's given, not the screen size. The arrow is a small CSS
shape, like the `Select` arrow, so it looks the same in any font. The trend gets its own line because a
150px tile is too narrow to fit it beside the value. Status colors are allowed as text here because
each tile has its own `--card` fill (D-022). The alternative, a named region per tile, lost because it
adds a landmark for every number.

## Out of scope

- Working out the direction, tone or percentage: the app passes all three.
- Small charts and icons; tiles that are links or buttons.
- A built-in loading state: wrap the row in `Loading`.

## Differences from the reference design

- Tiles can show a trend.
- Long values wrap instead of running out of the tile.
- One description list replaces a region per tile.
- The smallest tile width grows with the reader's text size.
- Wide rows aren't fixed at four columns, so two or three tiles fill the row.
- An empty note leaves no gap, and a note still shows when there's no value.

## Decisions

- D-118 to D-123: see `DECISIONS.md`.

## Tasks

- [x] T0: Doc, decisions and plan line; mark the dropdown menu doc done — `docs/`, `DECISIONS.md`
- [x] T1: StatTile, its trend and StatRow with browser tests, high contrast included —
      `src/components/stat/`, `src/components/forced-colors.browser.test.tsx`, `src/components.css`,
      `src/index.ts`
- [x] T2: Stories, docs page, guideline, README and their tests — `stories/components/`,
      `docs/guidelines/` (`stat.md`, plus pointers in `meter.md`, `card.md` and `color.md`),
      `README.md`, `test/`
