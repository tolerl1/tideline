# Menu checkbox and radio items, and the table's icons

Status: in review

## Goal

The data table's View menu (D-229) shows and hides columns and picks a density. Menu today holds
only actions, so it gains checkbox items, radio sets and labeled groups. The icon set gains the few
icons the table uses (D-260). This is F13a, the first of four small F13 PRs.

## Acceptance criteria

- AC-1: The icon set has `filter`, `arrow-up`, `arrow-down`, `sort` and `width`, each drawn like the
  rest (24-unit grid, 1.8 round stroke in the text color, hidden from screen readers). Test:
  `Icon.browser.test.tsx` › has every icon in the set; draws %s as a round 1.8 line.
- AC-2: Given `{ type: "checkbox", label, checked, onCheckedChange }`, the menu shows a
  `menuitemcheckbox` with `aria-checked`. A click or Space calls `onCheckedChange(!checked)` once, and
  the menu stays open with focus on the item. Enter (a keydown on the item, so its click never fires)
  closes the menu, gives focus back to the button, then calls it once; a held Enter (`repeat`)
  changes nothing. Test: `Menu.browser.test.tsx` › checkbox items.
- AC-3: Given `{ type: "radio", label, value, options, onValueChange }`, each option is a
  `menuitemradio` with `aria-checked` true only for `value`. A click, Enter or Space on another option
  closes the menu, gives focus back to the button, then calls `onValueChange(option.value)` once.
  Choosing the current option closes the menu without calling it. Test: `Menu.browser.test.tsx` ›
  radio items.
- AC-4: A `group` entry and a `radio` entry show their `label` as a visible heading and are a `group`
  whose accessible name equals the heading text. A group with no items and a radio entry with no
  options aren't drawn; a menu with nothing to choose has a disabled button, as today; separators
  follow today's rules (only between entries, once). Typed letters match item and option labels, not
  headings. If `value` matches no option, none is checked. Test: `Menu.browser.test.tsx` › groups.
- AC-5: Up, Down, Home, End and typed letters move across every kind of item, disabled ones included,
  in order. A disabled checkbox item or radio option shows its state and does nothing when chosen.
  Test: `Menu.browser.test.tsx` › the keys in the menu; edge cases.
- AC-6: The box and check mark are at least 3:1 against the item at rest, hover, pressed and
  focus-visible, for checked and unchecked, and the heading text at least 4.5:1, in both palettes and
  both modes; disabled items fade as action items do. Items keep 44px rows on tap screens, the
  pressed look and hover rules of action items, and in high-contrast mode a checked box and an
  unchecked box look different and the radio check mark shows. Test: `Menu.browser.test.tsx` › %s in
  %s mode; has rows at least 44px tall; `forced-colors.browser.test.tsx`; `touch.browser.test.tsx`;
  `test/hover.test.ts`.
- AC-7: The Menu guideline explains checkbox items, radio sets and groups, with an example;
  `choosing.md` says when to use them; Menu's Storybook page has a View menu story with made-up trail
  columns; the Icon page shows the new icons. Test: `pnpm test:catalog`; `test/catalog.test.ts`.

## Approach

`items` stays one list (D-264). Shapes: a checkbox is `{ type: "checkbox", label, checked,
onCheckedChange, disabled? }` (no icon: the box takes that place); a group is `{ type: "group", label,
items }` holding action and checkbox items; a radio set is `{ type: "radio", label, value, options,
onValueChange }`, each option `{ value, label, disabled? }`. Action items keep their shape, so no app
breaks. The rows are flattened as today, so arrow keys, typing and separators work across all kinds.
A checkbox item draws a small box like `Checkbox` (`--input` edge, `--accent` fill and an
`--on-accent` check); a chosen radio option draws a check mark at the end in `--accent-text`, as the
mockup does. Alternative considered: child components (`<MenuCheckboxItem>` and so on), which the
owner turned down as a second, bigger way to write menus.

## Out of scope

- Submenus, a mixed (indeterminate) checkbox item, danger tone on checkbox or radio items
- The View menu itself (F14), Sheet's side placement (F13b), the Input end button (F13c), Popover
  (F13d)

## Decisions

- D-264 Menu's new entries are typed entries in `items`. (user)
- D-265 F13 is four PRs. (user)
- D-266 to D-269: checkbox and radio closing, when callbacks run, icon names, the look. (agent's call)
- D-270 An F14 task decides whether EmptyState gets an icon or the table's states drop theirs. (user)

## Tasks

- [x] T1: Icons — `src/components/icon/Icon.tsx`, `Icon.browser.test.tsx`, `docs/guidelines/icon.md`
- [x] T2: Checkbox items, groups and radio sets, with tests — `src/components/menu/Menu.tsx`,
      `menu.css`, `Menu.browser.test.tsx`, `src/index.ts` (types)
- [x] T3: Touch, hover and high-contrast coverage — `src/components/touch.browser.test.tsx`,
      `src/components/forced-colors.browser.test.tsx`, `test/hover.test.ts` if needed
- [x] T4: Docs and stories — `docs/guidelines/menu.md`, `docs/guidelines/choosing.md`,
      `stories/components/menu.stories.tsx`, `test/catalog.test.ts` if it lists stories
- [x] T5: Bookkeeping — `TASKS.md` (tick F13a entries), `docs/PLAN.md` (F13 as F13a to F13d, F13a
      ticked), `docs/features/record-data-table.md` (done)
