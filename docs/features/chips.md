# Chips

Status: in review

## Goal

Small controls for labeling, filtering and choosing: Badge, MenuChip, ChoiceChip (alone or in a
ChoiceChipGroup) and SegmentedControl. They match the reference design and meet tideline's
touch, keyboard and color rules. Also fixes Field so an empty error counts as no error.

## Acceptance criteria

- AC-1: Given a Field whose `error` (or `hint`) is `""` or only whitespace, then the control is
  not invalid (no `aria-invalid`, no danger border, no description) and no error line renders.
  Test: `Field.browser.test.tsx` › wiring › treats an empty / whitespace-only error and hint as none
- AC-2: Badge is a static pill (no role, not focusable): `--secondary` fill,
  `--muted-foreground` text, 12px, 8px side padding, full radius. Test: `chips.browser.test.tsx` › Badge
- AC-3: MenuChip is a button pill with a ▾ marker at 60% opacity. It is 36px tall on desktop and
  at least 44px on phones and touch screens, with a 1px `--input` border on `--card`, 13px text,
  and 14px/12px side padding. It sets `aria-haspopup` (`"menu"` by default) and takes
  `aria-expanded` from an `expanded` prop. Hover turns the border `--foreground`. It doesn't
  open anything itself. Test: `chips.browser.test.tsx` › MenuChip (both tests); › tap targets
- AC-4: ChoiceChip is a toggle button using `aria-pressed`: at least 44px tall at every width,
  10px corners, a 1px `--input` border on `--card`, 14px text, left-aligned, long labels
  truncated. Pressed inverts it to a `--foreground` fill with `--card` text. ChoiceChipGroup
  renders a fieldset with a visually hidden legend and a 2-column grid; it is single-select
  through `value`/`onChange`, with options of `{ value, label: ReactNode, disabled? }`.
  Test: `chips.browser.test.tsx` › ChoiceChip; › groups › name themselves with a hidden legend…
- AC-5: SegmentedControl is a fieldset with a visually hidden legend, 10px corners, a 1px
  `--input` border and 2px padding. Its options (same shape) are buttons with `aria-pressed`:
  36px tall on desktop and at least 44px on phones and touch screens, with 10px side padding
  and 14px text. The pressed one inverts to ink. Single-select through `value`/`onChange`.
  Test: `chips.browser.test.tsx` › groups › name themselves with a hidden legend…; › tap targets
- AC-6: In ChoiceChipGroup and SegmentedControl, pressing the already-selected option keeps it
  selected (`onChange` isn't called with nothing): a group never ends with nothing selected.
  Test: `chips.browser.test.tsx` › groups › choose a different option, and keep the chosen one when it's pressed again
- AC-7: Keyboard alone: Tab reaches every enabled chip or option, and Enter and Space toggle or
  select it. Disabled options are skipped and show at 50% opacity. Focus shows the 2px
  `--ring` outline, offset 2px. Test: `chips.browser.test.tsx` › keyboard; focus rings in › <palette> in <mode> mode
- AC-8: In every palette and mode, on both `--card` and `--background`: every chip label meets
  4.5:1 at rest, on hover and when pressed; Badge's text on `--secondary` meets 4.5:1; borders
  and the focus ring meet 3:1. Disabled is exempt. If Badge fails, report the ratios to the
  owner before changing any color. Any mode-specific value uses the `data-theme` scope pattern
  (the existing guard test). Test: `chips.browser.test.tsx` › <palette> in <mode> mode › keeps every label at 4.5:1 and every line at 3:1 on --card / --background; `test/theme-scopes.test.ts`
- AC-9: `docs/guidelines/color.md` says "selected" means the ink inversion (`--foreground`
  fill, `--card` text), not `--accent-soft`, which stays for highlighted rows.
  Test: `test/guidelines.test.ts` › says selected means the ink inversion, not the accent
- AC-10: Storybook has stories for each component, variant and state, on card and background,
  and a docs page with props tables and `docs/guidelines/chips.md`. Test: `test/catalog.test.ts` › the Chips docs page; `test/docgen.test.ts` › the chips' props tables
- AC-11: Badge, MenuChip, ChoiceChip, ChoiceChipGroup and SegmentedControl are exported from
  the package entry, with their CSS in `components.css`. Test: `test/package.test.ts`

## Approach

Every chip is a native `<button>` (Badge is a `<span>`), styled in one `chips.css` with tokens
only. The groups render a `<fieldset>` and `<legend>` (visually hidden, as in the reference
design) and map their options to pressed buttons, so screen readers hear the group name and
each option's pressed state. A radio group (`role="radio"`, arrow keys) was the alternative; it
lost because the reference design uses pressed toggle buttons, which work with Tab, Enter and
Space and need no custom key handling.

## Out of scope

- The menu or sheet a MenuChip opens (F5 adds a picker sheet), multi-select groups, removable
  chips.

## Decisions

- D-056 to D-060: see `DECISIONS.md`.

## Tasks

- [x] T1: Doc, decisions, plan (tick F3c; add the picker sheet to F5) — `docs/`, `DECISIONS.md`
- [x] T2: Empty-error fix with a test that fails first — `Field.tsx`, `Field.browser.test.tsx`,
      `docs/guidelines/inputs.md`, `TASKS.md`
- [x] T3: Badge, MenuChip, ChoiceChip, ChoiceChipGroup, SegmentedControl with CSS and browser
      tests — `src/components/chips/`, `src/components.css`, `src/index.ts`,
      `test/package.test.ts`
- [x] T4: Stories, docs page, chips guideline, `color.md` — `stories/components/`,
      `docs/guidelines/`
