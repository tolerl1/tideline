# Sheet buttons stay in view, and focus rings are whole

Status: in review

## Goal

In a plain sheet, a confirmation or a `PickerSheet` taller than the screen, people must scroll to the end to find
the buttons. In a drawer, a full-width field's focus ring is cut off at both sides. Every sheet now scrolls the same
way: its title and buttons stay in view, the rest scrolls between them, and nothing cuts off a focus ring.

## Acceptance criteria

"Every sheet" is a plain sheet, a confirmation, a `PickerSheet`, a drawer, the table's "Filter and sort" and its row
details. The navigation's More sheet isn't one of them (AC-13).

- AC-1: Given content taller than the screen, at 390 x 664 and 1280 x 800, when the sheet opens and at any scroll
  position, then its title and all its buttons are wholly in view, and only what's between them moves. A drawer's ×
  stays too. The description scrolls with the content. Test: "keeps its title and buttons in view while the rest scrolls" (each kind of sheet); `SheetGap` and `StackedLayout`: the table's two sheets
- AC-2: Given content that fits, then the panel, title, description, content and buttons are where they were before,
  to the pixel, at 390 and 1280px wide, including the 20px above the buttons (D-553) and 8px between stacked ones. Test: "a sheet that fits"; `Sheet.browser.test.tsx`: "the gap above the buttons (D-553)"; before and after pictures compared pixel by pixel
- AC-3: The whole focus ring (2px, 2px away) of a full-width field shows at both sides in every sheet, and under the
  last field at the scroll's end. The fields don't move or change width. Test: "shows a full-width field's whole focus ring at both sides"; `DateFilter`: "the last field's focus ring in the phone's sheet"
- AC-4: Tabbing forward or back through a long form, each focused control in the content ends 8px or more above the
  buttons and starts 8px or more below the title, unless the scroll is at its end. In a text area too tall for that,
  the line being typed on stays in view. Test: "stops 8px or more clear of the title and the buttons"; "shows the line being typed on in a text area taller than the room"
- AC-5: With a phone keyboard that makes the window shorter (imitated at 390 x 330), AC-1 and AC-4 still hold. This
  doesn't prove it for a keyboard that covers the page: see Out of scope. Test: the same at 330px tall; "stays clear when a phone's keyboard shortens the window"
- AC-6: When the title and buttons would leave less than 6rem for the rest, the title row (a drawer's × with it)
  scrolls with the content. If that still leaves less than 6rem, the buttons scroll too. Both stay put again when
  there's room, in a sheet that's already open too. At 320 x 256, 664 x 320 and 320 x 360, at normal and 200% text,
  with wrapped and stacked buttons, some content shows and everything can be reached by scrolling. Test: "a window too short for the title and the buttons"
- AC-7: A sheet with no `actions` keeps its title in view and scrolls to its end, with its usual padding there. Test: "with no buttons keeps its title, and its padding at the end"
- AC-8: A button outside the form (`type="submit"` with `form`) still submits it, and so does Enter in a field. Test: "a pinned Save outside the form submits it, and so does Enter in a field"
- AC-9: On a phone upright and on its side, every sheet's title and buttons, and a drawer's ×, stay clear of the
  safe areas. Nothing shows through beside or under the pinned buttons. Test: `safe-areas.browser.test.tsx`: "scrolled anywhere, its title, × and buttons are clear of them"; "hides what scrolls under its title and buttons, out to its edges"
- AC-10: Every sheet opens at the top, a long confirmation and one opened again included, unless an app's `autofocus`
  field is lower down. Focus moving to the title, the × or a pinned button never scrolls it. Test: "opens at its top, also when it's opened again"; "doesn't scroll when focus moves to its title, its × or a button"
- AC-11: With focus on the title or a button, the arrow and Page keys scroll every sheet, one with only text
  included. Focus starts where it did, Tab order is the same, there's no new Tab stop, and the dialog's name,
  description and roles are the same. Test: "scrolls with the arrow and Page keys from its title and from a button"; "adds no Tab stop, and keeps the order"; `Sheet.browser.test.tsx`: its name, description and where focus starts
- AC-12: In right-to-left text and in high-contrast mode, AC-1 and AC-3 hold, and scrolled content never shows
  through the title or buttons, in both palettes and modes. Test: "keeps its title and buttons in view in right-to-left text"; "hides what scrolls under…"; "in high-contrast mode the title and the buttons keep a solid fill"
- AC-13: The More sheet looks and scrolls as before. Test: "the navigation's More sheet still scrolls as one piece"
- AC-14: `sheet.md`, `picker-sheet.md` and `data-table.md` say what stays in view, what scrolls and what happens in a
  short window. Test: `test/guidelines.test.ts`: "say what stays in view in a long sheet, and what happens in a short window"
- AC-15: `TASKS.md` has no open items. `AGENTS.md` and `test/late-setup.ts` say a problem the late run finds goes in
  `COMPONENT_PROBLEMS`, and in `TASKS.md` only if a person could run into it in normal use. `popup-outline.md` is
  `done`, and T1 in `data-table-date-number.md` is ticked. Test: review
- AC-16: Before and after pictures, sent in chat and not committed: a long form at 390 and 1280px wide, a long
  confirmation, a long `PickerSheet`, and a focused full-width field in a drawer. Test: review
- AC-17 (added in review): Given a title that sticks, when the sheet is scrolled 12px or more, then 12px of its fill
  is between the title and the content under it, in every sheet. At the top of the scroll nothing is moved or covered,
  and the fill grows with the scroll. It counts in the room a focused control stops clear of (AC-4) and in the 6rem
  rule (AC-6). A title that scrolls away has none. Test: "keeps 12px of fill under its title once it's scrolled"; "a title that scrolls away has no fill under it"; "has the fill at once when it opens scrolled"; "leaves the ×'s whole focus ring in view"; "counts the 12px in the room for a focused control"; `SheetGap` and `StackedLayout`: the table's two sheets

Tests without a file are in `SheetScroll.browser.test.tsx`. They run in Chromium, WebKit and the emulated iPhone. Where an engine can't emulate something (safe areas and
high contrast outside Chromium), the test says so.

## Approach

The dialog itself scrolls, as row details do today. The title row and the buttons are `position: sticky` at its edges,
on the sheet's own fill, and reach across its padding. The side padding scrolls with the content, so rings have room.
`Sheet` draws a strip of the same fill under the title, as tall as the sheet is scrolled, up to 12px (D-611). The buttons' fill goes on into the 20px above them, but for 4px where the last field's ring shows. `Sheet` watches the size of the dialog, its title row and its buttons with a `ResizeObserver`, and lets go of
the title, then the buttons, when room runs out. `scroll-padding` keeps a focused control clear, but only while focus
is in the content: set all the time, it opened a long confirmation 292px down in both engines. WebKit scrolls to a
field's text rather than its box, so the room is 20px, which leaves 8px there. The separate rules for drawers,
"Filter and sort" and row details go.

Alternative: an inner scrolling box, as drawers have. It lost. It cuts off rings unless given room, the arrow keys
don't scroll it from the title, and at 320 x 360 with 200% text a drawer shows no content at all.

Tests changed on purpose: those that read the scroll position from a drawer's or "Filter and sort"'s body now read
the sheet's, and row details' room for focus goes from 8px to 20px.

## Out of scope

- Lifting a sheet above the phone keyboard. Where the keyboard covers the page instead of shrinking it (iPhones, most
  Android phones), it can cover the buttons, as now. The owner checks on a real iPhone that the focused field shows
  above the keyboard.
- A line or shadow above the buttons while content is hidden under them.
- The More sheet's layout.

## Decisions

- D-604 Every sheet's buttons stay in view; only the content scrolls. Replaces D-556. (user)
- D-605 Every sheet scrolls the same way: the dialog scrolls, and the title row and buttons stick to its edges.
  Amends D-276. (user)
- D-606 The title stays in view in every sheet, row details included. Replaces D-448. (user)
- D-607 The description scrolls with the content, in drawers too, so a long confirmation can be read. (user)
- D-608 With less than 6rem left for content, the title scrolls away first, then the buttons. A drawer's × goes
  with its title. (agent's call)
- D-609 A focused control stops 20px from the title and the buttons: at least 8px in WebKit. Amends D-558.
  (agent's call)
- D-610 A problem the late run finds goes in `COMPONENT_PROBLEMS`, and in `TASKS.md` only if a person could run into
  it in normal use. Amends D-466. (user)
- D-611 12px of the sheet's fill stays between a title that sticks and the content, growing with the scroll. (user)

## Tasks

- [x] T1: Branch `sheet-buttons-and-focus-ring`, with the three edited housekeeping files; this doc, `DECISIONS.md`,
      and the housekeeping of AC-15 except the two sheet entries — `AGENTS.md`, `TASKS.md`, `test/late-setup.ts`,
      `docs/features/`
- [x] T2: Stories for a long form, a long confirmation and a long `PickerSheet` — `stories/components/`; then the
      "before" pictures (AC-16)
- [x] T3: Tests that fail first (AC-1 to AC-12) — `src/components/sheet/`,
      `src/components/data-table/SheetGap.browser.test.tsx`, `safe-areas` and `forced-colors` browser tests
- [x] T4: One scrolling layout and its measuring — `Sheet.tsx`, `sheet.css`
- [x] T5: "Filter and sort" and row details use it; their own rules go — `data-table.css`, the table's browser tests
- [x] T6: Guidelines and their tests; the last two entries leave `TASKS.md` (AC-14, AC-15)
- [x] T7: `pnpm check`, then `pnpm test:webkit`, `pnpm test:iphone` and `pnpm test:catalog:webkit`, one at a time;
      review; "after" pictures, sent in chat and not committed
- [x] T8: The PR: `fix(components): keep sheet buttons in view and focus rings whole`. The word check isn't in the
      repo, so the PR says it's the owner's to run. It lists the deliberate
      differences from the reference design (D-082): the title and buttons stay in view, and the description scrolls
