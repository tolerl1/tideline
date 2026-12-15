# Sheets and toasts

Status: in review

## Goal

Apps need a way to ask for input without leaving the page, and a way to say something just
happened. Sheet (a modal panel: along the foot of the screen on phones, centred on wider
screens), PickerSheet (a grid of choice chips in a sheet, opened by a MenuChip) and Toast (a short
message bar that goes away by itself) match the reference design's look and meet tideline's
keyboard, screen reader, motion and contrast rules.

## Acceptance criteria

- AC-1: Given `open`, Sheet renders a native `<dialog>` opened as a modal (it matches `:modal`),
  named by its required `title` (`aria-labelledby`) and, when `description` is given, described
  by it (`aria-describedby`). The title is 16px semibold `--foreground`; the description 14px
  `--muted-foreground`; `actions` render in a row at the end, 8px apart, 12px below the content.
  Test: `Sheet.browser.test.tsx` › Sheet › is a modal dialog named by its title…; has no description without one; shows a 16px semibold title…
- AC-2: The panel has 14px corners, a 1px `--border`, a `--card` fill, `--shadow-lg` and 16px
  padding. At 600px and narrower it sits 12px from the left, right and bottom edges with a
  maximum height of the viewport minus 24px, and scrolls inside when its content is taller. From
  601px it is centred and 420px wide (never wider than the viewport minus 24px). The backdrop is
  `--overlay`. Test: `Sheet.browser.test.tsx` › Sheet › matches the reference panel and is centred…; sits 12px from the phone's edges…
- AC-3: When Sheet opens, focus moves inside it. Escape or a click on the backdrop calls
  `onClose` once; a click inside the panel, on its padding included, doesn't, and neither does a
  drag that starts inside the panel and ends on the backdrop. When `open` turns false the dialog
  closes and focus returns to the element that had it before. While open, the page behind
  doesn't scroll. Test: `Sheet.browser.test.tsx` › Sheet › moves focus inside when it opens…; calls onClose once on Escape; calls onClose once on a click on the backdrop; stays open on a click on its padding…; stops the page behind from scrolling…
- AC-4: While a Sheet is open, controls behind it are inert: Tab and Shift+Tab never focus them,
  and clicks don't reach them. Test: `Sheet.browser.test.tsx` › Sheet › keeps Tab, Shift+Tab and clicks away from the page behind
- AC-5: PickerSheet is a Sheet (400px wide on wider screens, 20px padding) holding a
  ChoiceChipGroup (`legend`, `options`), then optional `children`, then Cancel (outline, large)
  and Apply (accent, large) buttons whose labels `cancelLabel` and `applyLabel` can change. Each
  time it opens, the chosen chip is `value`. Pressing a chip only marks it; Apply calls only
  `onApply` with the marked value (even when it equals `value`), and the app then sets `open` to
  false; Cancel calls `onClose` and not `onApply`. Apply is disabled while nothing is marked.
  Test: `PickerSheet.browser.test.tsx` › PickerSheet › holds a chip group…; only marks a chip until Apply…; reports an unchanged choice on Apply too; disables Apply while nothing is marked; takes other labels…
- AC-6: A MenuChip with `aria-haspopup="dialog"` opens a PickerSheet; after Apply or Cancel
  closes it, focus is back on the MenuChip. Test: `PickerSheet.browser.test.tsx` › PickerSheet › returns focus to the MenuChip after Apply or Cancel
- AC-7: Toast is an `<output>` (a polite live region, so screen readers announce new messages)
  that is always in the page, empty when `message` is `null`. A message shows its `text` and,
  if given, an `action` button (`{ label, onAction }`); pressing it calls `onAction`, then
  `onDismiss`. The bar is centred horizontally, `var(--tl-toast-offset, 20px)` plus the device's
  bottom safe area (`env(safe-area-inset-bottom)`) from the bottom, with a `--foreground` fill,
  `--card` text, 14px corners, `--shadow-lg`, 8px block and end padding, 16px start padding, a
  12px gap, and at most 440px wide (or the viewport minus 24px). The empty part of the toast's
  strip lets clicks through to what's under it; the bar itself takes clicks. A toast raised
  while a Sheet is open stays behind the sheet (`toast.md` says to show it after the sheet
  closes). Test: `Toast.browser.test.tsx` › Toast › is a live region…; shows the text and an action…; matches the reference bar…; is never wider than the phone minus 24px; lets clicks through its empty strip…; stays behind an open sheet
- AC-8: The action button is 40px tall (at least 44px at 760px and narrower or on touch
  screens), with 10px corners, a 1px border of `--card` at 70%, 14px side padding, semibold
  text that doesn't wrap, and a `--card` 15% tint on hover. Test: `Toast.browser.test.tsx` › Toast › styles the action…; makes the action at least 44px tall on phones
- AC-9: Toast calls `onDismiss` `duration` ms (default 6000) after a message appears; a new
  message starts the count again. The count pauses while the pointer is over the bar or focus is
  inside it, and resumes with the time left when both leave. Test: `Toast.browser.test.tsx` › Toast › dismisses after its duration…; uses 6 seconds unless told otherwise; pauses while hovered…; pauses while focus is inside it
- AC-10: Setting `--tl-toast-offset` on the root element moves the toast to that distance from
  the bottom. Test: `Toast.browser.test.tsx` › Toast › follows --tl-toast-offset
- AC-11: Sheet and Toast fade and rise in over 150ms. When the device asks for reduced motion
  (`prefers-reduced-motion: reduce`), they appear without animation. Test: `Sheet.browser.test.tsx` and `Toast.browser.test.tsx` › fades and rises in over 150ms, and doesn't animate under reduced motion
- AC-12: In every palette and mode: toast text (`--card` on `--foreground`) reaches 4.5:1; the
  action's border and its focus ring (a 2px `--card` outline, offset 2px) reach 3:1 against
  `--foreground`; the action's text on its hover tint reaches 4.5:1; sheet title and description
  pass on `--card`, focus rings inside sheets use the standard `--ring`, and the Apply (accent)
  button's label passes on `--card`. Mode-specific values use the `data-theme` scope pattern.
  Test: `Toast.browser.test.tsx` › <palette> in <mode> mode › keeps text, the action's border, hover and focus ring readable…; `Sheet.browser.test.tsx` › <palette> in <mode> mode › keeps the title and description at 4.5:1…; `test/theme-scopes.test.ts`
- AC-13: A new semantic token `--overlay` (the shadow color at 30%) is listed with the derived
  tokens and mapped in `tailwind.css`. Test: `test/tailwind.test.ts` › maps every color token…; `src/tokens/tokens.browser.test.ts` › resolves every core and derived color token
- AC-14: Guidelines `docs/guidelines/sheet.md` and `toast.md`, with domain-neutral examples;
  `toast.md` documents `--tl-toast-offset`; `color.md` covers `--overlay` and the toast's ink
  inversion. Test: `test/guidelines.test.ts` › the sheet and toast guidelines (all three)
- AC-15: Storybook has stories for each component and state, and docs pages with props tables
  and the guidelines. Test: `test/catalog.test.ts` › the sheet / toast docs page; `test/docgen.test.ts` › the sheet and toast props tables
- AC-16: Sheet, PickerSheet and Toast (and their prop types) are exported from the package entry,
  with their CSS in `components.css`. Test: `test/package.test.ts` › the package entry › exports Sheet / PickerSheet / Toast; bundles every component's stylesheet; packed files

## Approach

One folder each for `sheet/` (Sheet and PickerSheet) and `toast/`, plain CSS with tokens only.
Sheet wraps the native `<dialog>` with `showModal()`: the browser makes the page behind inert,
puts the dialog on top, sends Escape as a `cancel` event and returns focus on close, so no dialog
package is needed. Sheet is controlled: `cancel` and backdrop clicks call `onClose`, and only
`open` closes it. Scroll lock is a CSS rule (`:root:has(.tl-sheet:modal)`). Toast keeps one
message at a time; its timer lives in an effect keyed on the message. The toast offset is a
custom property with a 20px fallback, so F6's bottom nav can raise it only when it's on the page.

## Out of scope

- Stacked toasts, a toast queue, toast types or icons; a close (×) button on sheets; the
  full-width bottom sheet for the nav (F6); non-modal dialogs.
- The `TASKS.md` items.

## Decisions

- D-068 The picker marks a chip, then Apply confirms it (Cancel discards). (user)
- D-069 The toast's bottom offset is `--tl-toast-offset`, default 20px; F6's bottom nav raises it
  when it's on the page. (user)
- D-070 Sheet uses the native `<dialog>` with `showModal()`, no dialog package. (agent's call)
- D-071 `--overlay` is a new semantic token: `--shadow-color` at 30%. (agent's call)
- D-072 Sheets and toasts fade and rise in over 150ms, off under reduced motion. (agent's call)
- D-073 Escape and backdrop clicks close a sheet; no × button. (agent's call)
- D-074 The toast's countdown pauses on hover and focus. (agent's call)
- D-075 The toast's button is a general `action`, not "Undo". (agent's call)
- D-076 Sheet panel: 420px and 16px padding; PickerSheet 400px and 20px, as in the reference.
  (agent's call)
- D-077 The toast action is 44px tall on phones and touch screens, like buttons (D-042).
  (agent's call)
- D-078 The toast offset adds the bottom safe area, so it clears a phone's home indicator.
  (agent's call)

## Tasks

- [x] T0: Doc, decisions, plan (F5 ticked, F6 raises the toast offset); mark the cards doc done;
      `AGENTS.md` Project rules and Watch for — `docs/`, `DECISIONS.md`, `AGENTS.md`
- [x] T1: `--overlay` token — `semantic.css`, `tailwind.css`, `test/token-names.ts`
- [x] T2: Sheet — `src/components/sheet/`
- [x] T3: PickerSheet with MenuChip — `src/components/sheet/`
- [x] T4: Toast — `src/components/toast/`
- [x] T5: Guidelines and `color.md` — `docs/guidelines/`, `test/guidelines.test.ts`
- [x] T6: Stories, docs pages, exports — `stories/components/`, `src/index.ts`,
      `src/components.css`, catalog, docgen and package tests
