# One quieter outline for every pop-up

Status: in review

## Goal

Filter panels and menus have a strong `--input` outline, and the calendar a soft `--border` one, so they
clash when the calendar opens over a panel. Every pop-up gets one shared, quieter outline, from one new
token: `--popover-border`.

## Acceptance criteria

"Pop-ups" are a `Popover` panel, a `Menu` list, a `Calendar` on a page and a `DateField`'s calendar,
including the table's panels and menus made from them.

- AC-1: In both palettes, a pop-up's outline is 1px of `--popover-border`. That equals `--border` in light
  mode and `color-mix(in oklab, var(--border), var(--input) 45%)` in dark mode. Test: `tokens.browser.test.ts`: "is --border in light mode and the mix in dark: …"; `popup-edge.browser.test.tsx`: "share the outline" (each palette and mode)
- AC-2: With the token set to an odd color, every pop-up shows that color in both modes. This includes a
  table's filter panel with its calendar open, and a row menu. Test: `popup-edge.browser.test.tsx`: "every pop-up takes it"; "a table's filter panel, the calendar over it and a row menu take it"
- AC-3: With that same odd color, these don't change: the table's outer edge, text fields, checkboxes (a
  menu's included), menu separators, cards, sheets, toasts, tooltips and the capsule pager. Test: `popup-edge.browser.test.tsx`: "nothing else takes it"
- AC-4: A pop-up in a dark section of a light page has the section's outline, and the reverse. Test: `popup-edge.browser.test.tsx`: "in a section of its own have the section's outline, not the page's"
- AC-5: If an app sets its own `--border` or `--input` on the root, or on a section with its own palette
  and mode, the outline follows. An app can also set `--popover-border` itself. Test: `tokens.browser.test.ts`: "follows an app's own --border and --input in … mode"; "follows them in a … section of a page in the other mode"; "gives way to an app's own --popover-border in … mode"
- AC-6: In dark mode, the outline is at least 2.2:1 on `--card` and `--background` in every palette. Light
  mode has no minimum. Text, focus rings and controls inside pop-ups keep their own minimums. Test: `tokens.browser.test.ts`: "is at least 2.2:1 on both surfaces in dark mode: …"; the existing contrast tests of `Menu`, `Popover`, `Calendar` and the table's date fields
- AC-7: In high-contrast mode, every pop-up has a solid 1px edge in a system color that shows against the
  background. Test: `popup-edge.browser.test.tsx`: "every pop-up keeps an edge in a system color, in … mode"; `forced-colors.browser.test.tsx`: "a menu keeps its edge, …", "a popover keeps its edge"
- AC-8: Only the outline's color changes. Existing tests of fill, shadow, corners, sizes and hover colors
  pass, with only their edge-color checks changed. Test: "the look" in `Menu.browser.test.tsx` and `Popover.browser.test.tsx`; `Calendar.browser.test.tsx`: "has a soft edge from --popover-border and no lines inside"
- AC-9: The token is on Storybook's Colors page and in the Tailwind theme (`border-popover-border`). Test: `token-pages.browser.test.tsx`: "lists every core and derived color with a resolved value"; `test/tailwind.test.ts`: "maps every color token to a --color-* entry"
- AC-10: `color.md`, `menu.md`, `popover.md`, `calendar.md` and `charts.md` name the token for this edge.
  `color.md` says why it has no 3:1 minimum. Test: `test/guidelines.test.ts`: "the pop-ups' outline (D-599)"

## Approach

`semantic.css` sets the token to `--border`, then to the mix for dark mode. Palette files don't change.
`popover.css`, `menu.css` and `calendar.css` use the token. `DateField` needs no change, because its pop-up
shows `Calendar`'s own edge. Setting a color in each palette file lost, because every new palette would have
to choose one.

Tests changed on purpose: `Popover` and `Menu` stop asking for `--input` at 3:1, and `Calendar` stops asking
for `--border`. The 3:1 rule covers what people need to recognize a control. Here the pop-up's fill, shadow
and content do that.

## Out of scope

- The lines of everything in AC-3, and the fill, shadow, corners, spacing and hover colors of pop-ups.
- The table's cut-off text tip, an ink label with no line, like a tooltip; and select lists and date pickers
  drawn by the browser.
- `--border` changed on a plain wrapper, with no palette and mode of its own: pop-ups in it keep the page's
  outline, as with every derived color.

## Decisions

D-599 to D-602 in `DECISIONS.md`.

## Tasks

- [x] T1: This doc, `DECISIONS.md`, and `data-table-date-fields.md` marked done
- [x] T2: The token — `semantic.css`, `tailwind.css`, `test/token-names.ts`, `tokens.browser.test.ts`
- [x] T3: "Before" pictures first, then the three components and their tests, and the shared
      `src/components/popup-edge.browser.test.tsx`
- [x] T4: The five guidelines and their tests, and one line in `AGENTS.md`
- [x] T5: `pnpm check`, review, "after" pictures (a filter panel with its calendar open, and a row menu, on a
      computer in light and dark; sent to the owner, not committed) and the PR, which says the word check is
      the owner's to run
