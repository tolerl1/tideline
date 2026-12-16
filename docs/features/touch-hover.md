# Hover on touch screens

Status: in review

## Goal

On a phone, tapping a button leaves its hover fill on until you tap somewhere else, so it looks
selected. This shows hover only on devices that can hover, and gives every control a pressed look
that's clearly visible, so people on touch screens see their tap register.

## Acceptance criteria

- AC-1 (no hover on touch): Given a device whose main input can't hover, such as a phone, when a
  control is tapped, then no hover look is left once the finger lifts. This covers
  every part with a hover look today: `Button` (all variants), `MenuChip`, `ChoiceChip`,
  `SegmentedControl`, `Tabs`, `Menu` items, `Sidebar` and More sheet links, `ListRow` title links,
  checkbox, radio and switch rows, and the toast's action.
  Test: `touch.browser.test.tsx` › on a touch screen › hover changes nothing: each scene.
- AC-2 (mouse unchanged): Given a device that can hover, then every hover look is exactly as before.
  Test: the hover tests of each component, such as `Button.browser.test.tsx` › changes its fill on hover.
- AC-3 (guard): Given any component CSS, when a `:hover` rule isn't inside `@media (hover: hover)`,
  one in a high-contrast block included, then a test fails. So does one for a component that has a hover look but no pressed look.
  Test: `test/hover.test.ts` › the hover guard.
- AC-4 (chosen and open): Given a touch screen, then chosen, current, checked and open controls look
  the same as they do with a mouse: the ink fill, the accent fill, the tab's line, and the `--muted`
  fill of an open `outline`, `ghost` or MenuChip button.
  Test: `touch.browser.test.tsx` › on a touch screen › open, chosen and checked controls keep their looks.
- AC-5 (pressed is visible): Given any control in AC-1, plus `BottomNav` tabs, when it's pressed, then
  compared with its resting look either its fill changes by at least 1.25:1, or it gains an edge or
  line of at least 3:1 against the surface. This holds on `--card` and `--background`, in both palettes
  and modes, by touch and by mouse. Parts that only sit on a card or a toast are checked there.
  Exceptions: disabled controls, the chosen tab and the chosen option of a `SegmentedControl` don't
  react, since a press does nothing there. A chosen `ChoiceChip`, a checked control and the current
  page's link do.
  Test: `touch.browser.test.tsx` › on a touch screen › a press shows; pressed in each palette and mode › show it, with text at 4.5:1; disabled controls, the chosen tab and the chosen option don't react; a pressed radio in a group with no choice yet looks off.
- AC-6 (readable while pressed): Given a pressed control, then its text stays at 4.5:1. Where the focus ring
  is drawn inside the control (menu items, tabs and `BottomNav` tabs), it turns `--foreground` while
  pressed, so it stays at 3:1 on the fill. Both hold everywhere AC-5 applies. `danger` buttons keep their cards-only rule (D-048).
  Test: `touch.browser.test.tsx` › pressed in each palette and mode › show it, with text at 4.5:1; a focus ring drawn inside stays at 3:1.
- AC-7 (short taps): Given a quick tap, then the pressed look appears at once instead of fading in over
  150ms, and fades out as before. Controls that fade today are covered: buttons, chips, tabs, checkbox, radio,
  switch and the toast action; the others never fade. Under reduced motion nothing fades.
  Test: `touch.browser.test.tsx` › a press shows at once, then fades out, without any fade under reduced motion.
- AC-8 (high contrast): With `forced-colors: active`, a pressed control still shows it, in system
  colors.
  Test: `forced-colors.browser.test.tsx` › a press shows on every control; a press shows on a bottom bar's tab.
- AC-9 (guidelines): The guidelines for each changed component describe its pressed look, and
  `docs/guidelines/color.md` describes `--pressed` and the hover rule. `AGENTS.md` has the rule for
  future components.
  Test: `test/guidelines.test.ts` › states the hover and pressed rules.
- AC-10 (engines): AC-1, AC-4 and AC-5 are tested in the iPhone run and in Chromium with touch
  emulation, so they also run locally by default. An emulated finger never sets `:active` in Chromium,
  and can't be held on the emulated iPhone, so Chromium forces the pressed state and the iPhone run
  presses with Playwright's mouse (D-146). Desktop WebKit can't emulate touch, so it checks AC-2 and
  AC-5 only. Existing tests that expect a hover look skip the iPhone run and say why.
- AC-11 (one highlight): Given an iPhone, when a control that has a pressed look is tapped, then Safari's
  own gray tap flash doesn't show as well (`-webkit-tap-highlight-color: transparent`). Anything without
  a pressed look keeps the flash: the chosen tab, the chosen `SegmentedControl` option, a disabled menu
  item, text fields and `Select`.
  Test: `touch.browser.test.tsx` › on a touch screen › turns the phone's own tap flash off only where a press shows.

## Approach

Every `:hover` rule moves into `@media (hover: hover)`, which is true only when the device's main input
can hover. Chromium's touch emulation and the emulated iPhone both report that it can't. Rules shared
by hover and open states are split, so open never depends on hover.

Combined `:hover` and `:active` rules are split too, and the two hover rules in high-contrast blocks
(Menu and Tabs) move as well.

Pressed looks come from a new derived token, `--pressed`: `--foreground` at 16%, see-through. It's set in
`semantic.css`, so palette files don't change, and it joins the token-name list. Today's hover fill,
`--muted`, differs from the surface by only 1.08 to 1.29:1, too faint for a tap. I measured the new looks
in Chromium on `--card` and `--background`, in both palettes and modes; these are the lowest results:

| Pressed look                   | Change from rest | Text      |
| ------------------------------ | ---------------- | --------- |
| `--pressed` fill               | 1.36:1           | 8.4:1     |
| `--pressed` over `--secondary` | 1.37:1           | 7.3:1     |
| ink at 70%                     | 1.86:1           | 5.8:1     |
| accent at 80%                  | 1.28:1           | 4.8:1     |
| `--danger` edge                | 5.1:1            | unchanged |
| toast action, `--card` at 30%  | 1.87:1           | 5.8:1     |

| Part                                                                                                     | Pressed look                                                             |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `outline`, `ghost` and `link` buttons, unchosen chips and options, sidebar links, menu items, list links | `--pressed` fill                                                         |
| `secondary` button                                                                                       | its fill mixed with the same 16%                                         |
| `primary` button, chosen `ChoiceChip`, current nav link                                                  | ink fill at 70% (hover is 80%)                                           |
| `accent` button                                                                                          | accent fill at 80% (hover is 85%)                                        |
| `danger` button and menu item                                                                            | a `--danger` edge, since a stronger fill takes the label below 4.5:1     |
| tabs and `BottomNav` tabs                                                                                | `--pressed` fill with `--foreground` text; tabs keep their line          |
| checkbox, radio, switch                                                                                  | `--foreground` border and a `--pressed` fill; checked ones accent at 80% |
| toast action                                                                                             | `--card` at 30% (hover is 15%)                                           |

Buttons keep their 1px nudge. The alternative, removing hover looks altogether, would take useful
feedback from mouse users.

## Out of scope

- Laptops with both a mouse and a touch screen: their main input hovers, so a tap there can still leave
  a hover fill. CSS can't tell the two apart per tap.
- Testing on a real iPhone. Safari there shows `:active` only when the page listens for touches, which
  React does for every app; emulation can't prove it, so it needs one try on a real phone.
- Pressed looks for text fields and `Select`.

## Differences from the reference design

- Pressed looks are stronger, and hover doesn't show on touch screens.

## Decisions

- D-139 Hover on touch is its own feature, F6j, before F7. (user)
- D-140 Hover looks apply only under `@media (hover: hover)`; hover fills stay as they are, and every
  control has a visible pressed look. (user)
- D-141 `--pressed` is a derived token, `--foreground` at 16%. (agent's call)
- D-142 "Visible" means a 1.25:1 fill change or a 3:1 edge. (agent's call)
- D-143 Pressed danger controls get an edge, not a stronger fill. (agent's call)
- D-144 Pressed looks appear at once, so a quick tap shows. (agent's call)
- D-145 Controls with a pressed look turn off the iPhone's own tap flash; anything else keeps it. (user)
- D-146 Pressed looks are tested with a forced state or a mouse press, not a held finger. (user)

## Tasks

- [x] T0: Doc, decisions, plan entry; mark the tooltip doc done — `docs/`, `DECISIONS.md`
- [x] T1: Tests that fail first: the CSS guard and the touch tests — `test/`,
      `src/components/touch.browser.test.tsx`
- [x] T2: `--pressed` and every component's CSS — `src/tokens/semantic.css`, `src/components/*/*.css`
- [x] T3: Existing hover tests on iPhone, and high contrast — `src/components/**/*.browser.test.tsx`
- [x] T4: Guidelines and agent rules — `docs/guidelines/`, `AGENTS.md`
