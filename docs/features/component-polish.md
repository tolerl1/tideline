# Component polish

Status: in review

## Goal

A last quality pass over all nine component families before v0.1.0, while looks and behavior are
still cheap to change. It fixes the eight accessibility and consistency problems found by checking
every component in both palettes and modes, at phone width and in high-contrast mode.

## Acceptance criteria

- AC-1 (high contrast): Given `forced-colors: active` (a system setting that replaces page colors),
  a chosen ChoiceChip, a chosen SegmentedControl option and the current Sidebar or More sheet link
  are filled with the system `Highlight` color with `HighlightText` text, unlike the others. The
  bottom bar's line is `Highlight`. A Meter has a visible outline, and its fill differs from its
  track. The Select arrow and the Toast's edge are visible.
  Test: `forced-colors.browser.test.tsx` › in high-contrast mode (all five)
- AC-2 (tap area): At 760px and narrower or with `pointer: coarse`, a link in a ListRow title can be
  tapped over at least 44px of height, and the tap areas of two neighboring rows don't overlap. A
  title that wraps at 320px can be tapped on every line and stays clear of the trailing value. On
  wider screens with a mouse, row height doesn't change.
  Test: `List.browser.test.tsx` › title links as tap targets (all)
- AC-3 (chip labels): A ChoiceChip label too long for its chip wraps, a single long word included,
  and is shown in full, alone and in a ChoiceChipGroup or PickerSheet at 320px. Chips stay at least
  44px tall, and a one-line chip looks as before.
  Test: `chips.browser.test.tsx` › long labels (both); ChoiceChip › toggles aria-pressed…
- AC-4 (links): The `link` Button and links in ListRow titles have a 1px underline at rest, offset
  4px, that becomes 2px on hover. A disabled `link` Button doesn't react to hover.
  Test: `Button.browser.test.tsx` › underlines a link button at rest…; `List.browser.test.tsx` › show a title link in ink, underlined at rest…
- AC-5 (outline Button): At rest its fill is transparent, on `--card` and on `--background`. Hover
  and open (`aria-expanded="true"`) keep the `--muted` fill. Its label reaches 4.5:1 and its border
  3:1 on both surfaces, in every palette and mode.
  Test: `Button.browser.test.tsx` › gives an outline button no fill at rest…; keeps every label at 4.5:1…; keeps an outline button's border at 3:1…
- AC-6 (Card): A title has 8px below it with or without `actions`.
  Test: `Card.browser.test.tsx` › leaves 8px under the title with or without actions
- AC-7 (MenuChip): With `expanded`, it has a `--muted` fill, and its label reaches 4.5:1 on it in
  every palette and mode.
  Test: `chips.browser.test.tsx` › shows an open MenuChip with a --muted fill and a readable label
- AC-8 (Toast): Without an action, the bar has 16px of padding at both ends; with one, it keeps
  16px at the start and 8px at the end. It stays 8px above and below in both cases.
  Test: `Toast.browser.test.tsx` › has even side padding without an action; matches the reference bar…
- AC-9 (Meter): With `max` at 0 or below, the bar is empty, not marked as over, and
  reports 0 for both `aria-valuenow` and `aria-valuemax`.
  Test: `Meter.browser.test.tsx` › is empty and not over with a limit of 0 / -5
- AC-10 (Button): A caller's `data-variant`, `data-size` or `data-icon-only` doesn't override the
  `variant`, `size` or `iconOnly` prop.
  Test: `Button.browser.test.tsx` › keeps its variant, size and icon-only state…
- AC-11 (SegmentedControl): An option's corners follow the group's: the group's 10px radius minus
  its 1px border and 2px padding, so 7px.
  Test: `chips.browser.test.tsx` › groups › name themselves with a hidden legend…
- AC-12: The button, card, chips, list, meter and toast guidelines describe the new behavior, and
  `color.md` has a short high-contrast section.
  Test: `test/guidelines.test.ts` › the polish pass in the guidelines

## Approach

CSS changes in each component's own stylesheet, plus two small fixes in `Button.tsx` and
`Meter.tsx`. No new props, tokens or packages; it should stay under
about 1,000 changed lines. High-contrast rules sit in
`@media (forced-colors: active)` blocks and use CSS system colors, which the person's own theme
supplies. The list link grows through vertical padding on the inline link, which widens the tap
area without moving the text; linked rows get a little more padding so neighbors don't overlap.
Making the whole row a link lost: the list guideline keeps the rest of a row selectable.

## Out of scope

- New components or props, a required-field marker, and truncation in the bottom bar (five tabs
  have to fit 320px).
- The other `TASKS.md` items.

## Differences from the reference design

- Links are underlined at rest. Outline buttons have no fill of their own. Chip labels wrap.
- Cards have the same space under every title. MenuChip shows when it's open.
- High-contrast mode shows state, and list links have a 44px tap area.

## Decisions

- D-088 All eight improvements from the pre-release review are approved, as one PR (F6b). (user)
- D-089 In high-contrast mode, selected is `Highlight` with `HighlightText`, the system's own
  selection colors. (agent's call)
- D-090 Links are underlined at rest. (user) They keep ink text rather than `--accent-text`, since
  an underline doesn't rely on color, and the underline thickens on hover. (agent's call)
- D-091 An outline button's fill is transparent, so it matches any surface. (user)
- D-092 ChoiceChip labels wrap instead of being cut short. (user)

## Tasks

- [x] T0: Doc, decisions, plan (add F6b, ticked); mark the navigation doc done; drop the three
      `TASKS.md` items this fixes — `docs/`, `DECISIONS.md`, `TASKS.md`
- [x] T1: Button and list links — `button/`, `list/`
- [x] T2: Chips — `chips/`
- [x] T3: Card, Meter, Toast — `card/`, `meter/`, `toast/`
- [x] T4: High-contrast mode — `chips/`, `nav/`, `meter/`, `field/`, `toast/`
- [x] T5: Guidelines, and a Watch for line on high-contrast mode — `docs/guidelines/`, `AGENTS.md`
