# Dropdown menu

Status: in review

## Goal

Some places have more actions than room for buttons, such as Rename, Copy and Delete on one file. This
adds `Menu`: a button that opens a short list of actions, with full keyboard support. It also makes
the outline button, which opens the menu by default, clearly visible in dark mode.

## Acceptance criteria

- AC-1 (outline border): In dark mode an outline button's border is `--muted-foreground`. In both
  palettes, on `--card` and `--background`, it reaches 4.5:1 against the surface at rest, on hover and
  when open, and against its own `--muted` fill on hover and when open. It always has less contrast
  than the `primary` button's fill. Light mode keeps `--input`. A section with its own `data-theme`
  uses its own value, and an invalid button keeps its `--danger` border.
  Test: `Button.browser.test.tsx` › keeps an outline button's border visible, and quieter than primary…; › in a … page, a … section's outline border…
- AC-2 (what it shows): Given a `label` and `items`, an outline button shows the label and a ▾ that
  screen readers skip. Pressing it opens a menu with every item in order; pressing again closes it.
  Screen readers get a menu button, whether it's open, and a menu named by `label`. Two menus never
  share IDs, and opening one closes the other.
  Test: `Menu.browser.test.tsx` › what it shows
- AC-3 (custom button): Given `renderTrigger`, the app's own button opens the menu, such as an
  icon-only "More options". The props it receives are all the wiring it needs.
  Test: `Menu.browser.test.tsx` › opens from the app's own button, by pointer and keyboard
- AC-4 (choosing): When an enabled item is clicked, tapped, or pressed with Enter or Space, the menu
  closes, focus returns to the button, then `onSelect` runs once. If that opens a `Sheet`, closing the
  sheet returns focus to the button. A disabled item does nothing and leaves the menu open.
  Test: `Menu.browser.test.tsx` › choosing
- AC-5 (opening by keyboard): Enter, Space or Down opens the menu on the first item, and Up on the
  last. Opening with the pointer also focuses the first item, without a focus ring.
  Test: `Menu.browser.test.tsx` › opening
- AC-6 (keys in the menu): Up and Down move between items and wrap; Home and End go to the ends.
  Typing letters moves to the next item starting with them, ignoring case; the letters reset after
  500ms. Disabled items can be reached, so screen reader users learn they exist; separators can't.
  Ctrl, Alt and Meta combinations keep their browser behavior.
  Test: `Menu.browser.test.tsx` › the keys in the menu
- AC-7 (closing): Escape closes the menu and returns focus to the button; inside a `Sheet` it closes
  only the menu. Tab and Shift+Tab close it and move to the control after or before the button. A
  click outside closes it without running an item.
  Test: `Menu.browser.test.tsx` › closing
- AC-8 (place): The menu opens 4px below the button, lined up with its start edge (the right edge in
  right-to-left text). Where it doesn't fit, it flips above or lines up with the other edge. A
  scrolling parent or the screen never cuts it off: at 320px it stays inside, long labels wrap, and a
  menu too tall for the space scrolls. Browsers without anchor positioning show it along the foot of
  the screen; a test applies those fallback rules directly.
  Test: `Menu.browser.test.tsx` › where it opens
- AC-9 (look): `--popover` fill, 1px `--input` border, `--radius-lg` corners, `--shadow-lg`. Items are
  14px text and 36px tall, or at least 44px at 760px and narrower and on touch screens. Items can have
  an icon; `tone: "danger"` gives `--danger` text. Enabled items get a `--muted` fill on hover;
  disabled ones show at 50% opacity and don't react. `"separator"` draws a line.
  Test: `Menu.browser.test.tsx` › the look
- AC-10 (contrast): In every palette and mode, enabled items' text reaches 4.5:1 at rest, on hover and
  pressed, danger included. The focus ring is inside the item and reaches 3:1, also on hover. The
  menu's border reaches 3:1 on `--card` and `--background`. A section with its own `data-theme` uses
  its own colors.
  Test: `Menu.browser.test.tsx` › keeps text at 4.5:1 and the ring and border at 3:1; › follows the mode of its own section
- AC-11 (high contrast and motion): With `forced-colors: active`, the menu's border, separators and
  focus ring stay visible, the hovered item uses `Highlight` with `HighlightText`, and disabled items
  use `GrayText`. The menu fades in over 150ms, and not at all under reduced motion.
  Test: `forced-colors.browser.test.tsx` › a menu keeps its edge, lines and ring…; `Menu.browser.test.tsx` › the look › fades in…
- AC-12 (package and catalog): `Menu` and its types are exported, its CSS is in `components.css`, and
  it has a catalog page with stories, a props table and a guideline. The guideline says when to use a
  Menu, a `MenuChip` with a `PickerSheet`, a `Select` or plain buttons. The button guideline describes
  the outline border in both modes.
  Test: `test/package.test.ts`; `test/catalog.test.ts`; `test/docgen.test.ts`; `test/guidelines.test.ts`
- AC-13 (edge cases): `disabled`, or no items, disables the button. Leading, trailing and doubled
  separators aren't drawn. If the focused item goes away while the menu is open, the menu closes and
  focus returns to the button.
  Test: `Menu.browser.test.tsx` › edge cases

## Approach

`Menu` takes `label`, `items` (`{ label: string, onSelect, icon?, tone?, disabled? }` or
`"separator"`), and optional `renderTrigger` and `disabled`. It keeps its own open state. The menu is a
native popover, so the browser puts it above everything and handles Escape and outside clicks. CSS
anchor positioning attaches and flips it, with an `@supports` fallback. Keys follow the W3C menu button
pattern. The alternative, placing the menu with JavaScript, needs scroll and resize listeners and has
more to get wrong. The button fix is one custom property in the existing light and dark blocks.

## Out of scope

- Submenus, checkable items, group headings, links as items, and right-click menus.
- Choosing a value: that stays with `Select`, or `MenuChip` with `PickerSheet`.
- App control of the open state.
- The dark borders of MenuChip, ChoiceChip and fields, which stay `--input`.

## Differences from the reference design

- Dark outline buttons have a stronger border.
- It has no menu of actions, only native selects. This look follows tideline's cards and sheets.

## Decisions

- D-110 to D-117: see `DECISIONS.md`.

## Tasks

- [x] T0: Doc, decisions and plan tick; mark the tabs doc done — `docs/`, `DECISIONS.md`
- [x] T1: Outline border, test first — `src/components/button/`, `docs/guidelines/button.md`
- [x] T2: Menu with browser tests — `src/components/menu/`, `src/components.css`, `src/index.ts`
- [x] T3: High-contrast test — `src/components/forced-colors.browser.test.tsx`
- [x] T4: Stories, docs page, guideline, README — `stories/components/`, `docs/guidelines/`
      (`menu.md`, plus pointers in `button.md`, `chips.md` and `color.md`), `README.md`, `test/`
