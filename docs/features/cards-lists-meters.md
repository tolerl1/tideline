# Cards, list rows, meters

Status: in review

## Goal

Apps need a surface that groups content, rows that list items inside it, and a bar that shows an
amount against a limit. Card, List with ListRow, and Meter match the reference design's look and
meet tideline's accessibility and contrast rules. First, two fixes: disabled controls stop
reacting to hover, and the shared class-name helper moves to a shared module.

## Acceptance criteria

- AC-1: Given a disabled MenuChip, ChoiceChip, SegmentedControl option, Button (every variant),
  Input, Textarea or Select, when `:hover` is forced on it, then its background, border and text
  color equal its resting ones. Test: `disabled.browser.test.tsx` › disabled controls › look the same when hovered
- AC-2: `withClass` lives in `src/components/class-name.ts` and every component uses it (Button
  and Field too). `withClass("tl-x", undefined)` and `withClass("tl-x", "")` return `"tl-x"`;
  `withClass("tl-x", "a b")` returns `"tl-x a b"`. Test: `test/class-name.test.ts` › withClass (all three)
- AC-3: Card is a `<section>` with 14px corners, a 1px `--border`, a `--card` fill and 18px
  padding. An optional `title` renders a 16px semibold heading (line-height 1.1), `h2` unless
  `headingLevel` (2–6) says otherwise, and the heading names the region through
  `aria-labelledby`; with no title there is no name unless the caller passes one. With
  `actions`, heading and actions share a wrapping row (space-between, 10px gap, 8px below).
  Test: `Card.browser.test.tsx` › Card (all five)
- AC-4: List is a `<ul>` with no bullets or indent. ListRow is an `<li>`: a top line with
  `title` and optional `meta` at the start and optional `trailing` at the end (12px gap), 10px
  block padding, a 1px `--border` line under every row but the last. `meta` is 14px
  `--muted-foreground`; `trailing` doesn't wrap and uses tabular numbers; `children` render
  below the top line (such as a Meter). Long titles wrap instead of overflowing. A link in the
  title is ink-colored, underlines on hover and shows the focus ring. Test: `List.browser.test.tsx` › List and ListRow › are a list of list items without bullets; match the reference rows…; show meta in 14px muted text…; wrap a long title…; render children below…; show a title link in ink…
- AC-5: `trailingTone` (`positive`, `warning`, `danger`, `info`) colors the trailing text
  `--positive`, `--warning`, `--danger` or `--info-text`; with no tone it's `--foreground`.
  Test: `List.browser.test.tsx` › List and ListRow › color the trailing text by tone
- AC-6: Meter has `role="meter"`, a name from `label` or `aria-labelledby` (the types require
  one), `aria-valuemin="0"`, `aria-valuemax={max}` (default 100), `aria-valuenow` clamped to
  0…max, and `aria-valuetext={valueText}` (required). Test: `Meter.browser.test.tsx` › Meter › is a meter with a name, a range…; can't be written without a name (with `tsc`); keeps aria-valuenow within its range…
- AC-7: Meter draws a 10px `--border` track with 8px corners and a `--foreground` fill at
  `value / max`. When `value > max` the fill is full, turns `--warning` and the meter gets
  `data-over`. A negative value shows an empty bar. Test: `Meter.browser.test.tsx` › Meter › matches the reference bar…; fills completely in --warning when over the limit…
- AC-8: In every palette and mode: card title, body text, meta and links reach 4.5:1 on
  `--card`; ListRow text reaches 4.5:1 on `--card` and `--background`; each `trailingTone`
  reaches 4.5:1 on `--card`; the meter fill reaches 3:1 against the track and `--card` under the
  limit, and against `--card` when over; the focus ring reaches 3:1. Mode-specific values use
  the `data-theme` scope pattern. Test: `Card.browser.test.tsx`, `List.browser.test.tsx`, `Meter.browser.test.tsx` › <palette> in <mode> mode; `src/tokens/tokens.browser.test.ts` (new `--foreground` on `--border` pair); `test/theme-scopes.test.ts`
- AC-9: Guidelines `docs/guidelines/card.md`, `list.md` and `meter.md`, with domain-neutral
  examples. `color.md` says meter fills are ink, over the limit is `--warning`, and rows with a
  status tone sit on cards. Test: `test/guidelines.test.ts` › the color guideline on meters and toned rows; › the card, list and meter guidelines
- AC-10: Storybook has stories for each component and state and docs pages with props tables and
  the guidelines. Test: `test/catalog.test.ts` › the card / list / meter docs page; `test/docgen.test.ts` › the card, list and meter props tables
- AC-11: Card, List, ListRow and Meter are exported from the package entry, with their CSS in
  `components.css`. Test: `test/package.test.ts` › the package entry; packed files

## Approach

One folder each (`src/components/card/`, `list/`, `meter/`), plain CSS with tokens only. Meter is
a `<div role="meter">` with a track and a fill; the native `<meter>` element lost because it
can't be styled the same in every browser. Over-limit is derived from `value > max`, so value and
color can't disagree; the fill clamps to 100% and `valueText` carries the real amount. The
`--warning` fill is under 3:1 against the track in light mode (2.84:1 and 2.94:1), but an
over-limit bar is always full, so it only meets `--card` (4.86:1 or better). Every hover rule
gains `:not(:disabled)`, so one forced-hover test covers every control.

## Out of scope

- Tables, stat tiles, clickable whole rows, segmented or multi-value meters.
- The other `TASKS.md` items.

## Decisions

- D-061 Examples and APIs are domain-neutral. (user)
- D-062 ListRow takes `trailingTone`, tested on `--card` only. (user)
- D-063 A meter is over its limit when `value > max`. (user)
- D-064 A card's heading names its region, with `headingLevel` 2–6. (user)
- D-065 `withClass` moves to `src/components/class-name.ts`. (agent's call)
- D-066 Every hover rule excludes `:disabled`. (agent's call)
- D-067 Meter fill is ink, `--warning` when over, on a `--border` track. (agent's call)

## Tasks

- [x] T0: Doc, decisions, plan; mark the chips doc done — `docs/`, `DECISIONS.md`
- [x] T1: Disabled hover fix with a test — `chips.css`, `button.css`, browser tests, `TASKS.md`
- [x] T2: Move `withClass` with a unit test — `src/components/class-name.ts`,
      `test/class-name.test.ts`, every component, `TASKS.md`
- [x] T3: Card — `src/components/card/`
- [x] T4: List and ListRow — `src/components/list/`
- [x] T5: Meter — `src/components/meter/`
- [x] T6: Guidelines and `color.md` — `docs/guidelines/`, `test/guidelines.test.ts`
- [x] T7: Stories, docs pages, exports — `stories/components/`, `src/index.ts`,
      `src/components.css`, catalog, docgen and package tests
